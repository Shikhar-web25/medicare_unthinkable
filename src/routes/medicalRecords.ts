import type express from 'express';
import multer from 'multer';
import jwt from 'jsonwebtoken';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { db, logDbError } from '../db/index.js';
import * as schema from '../db/schema.js';
import {
  createSignedMedicalUrl,
  deleteMedicalFile,
  downloadMedicalFileBuffer,
  MAX_MEDICAL_FILE_SIZE,
  uploadMedicalFile,
  validateMedicalFile,
} from '../lib/storage.js';
import {
  analyzeMedicalReportText,
  extractTextFromMedicalDocument,
} from '../lib/reportAnalyzer.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MEDICAL_FILE_SIZE },
});

const ALLOWED_CATEGORIES = new Set([
  'CBC',
  'Blood Test',
  'Lipid Profile',
  'Thyroid',
  'Diabetes',
  'X-Ray / Scan',
  'Previous Prescription',
  'Other',
]);

async function logAudit(
  actorUserId: number,
  patientId: number,
  medicalRecordId: number | null,
  action: string,
  details?: string
) {
  try {
    await db.insert(schema.medicalAuditLogs).values({
      actorUserId,
      patientId,
      medicalRecordId,
      action,
      details: details || null,
    });
  } catch (err) {
    console.error('[MedicalAudit] Failed to write audit log:', err);
  }
}

async function isDoctorAuthorizedForPatient(doctorUserId: number, patientId: number): Promise<number | null> {
  const [docProfile] = await db
    .select()
    .from(schema.doctorProfiles)
    .where(eq(schema.doctorProfiles.userId, doctorUserId));

  if (!docProfile) return null;

  const [apt] = await db
    .select({ id: schema.appointments.id })
    .from(schema.appointments)
    .where(
      and(
        eq(schema.appointments.doctorId, docProfile.id),
        eq(schema.appointments.patientId, patientId)
      )
    )
    .limit(1);

  if (apt) return docProfile.id;

  const [share] = await db
    .select({ id: schema.medicalRecordShares.id })
    .from(schema.medicalRecordShares)
    .where(
      and(
        eq(schema.medicalRecordShares.doctorId, docProfile.id),
        eq(schema.medicalRecordShares.patientId, patientId),
        isNull(schema.medicalRecordShares.revokedAt)
      )
    )
    .limit(1);

  return share ? docProfile.id : null;
}

async function isDoctorAuthorizedForRecord(
  doctorUserId: number,
  record: typeof schema.medicalRecords.$inferSelect
): Promise<number | null> {
  const docProfileId = await isDoctorAuthorizedForPatient(doctorUserId, record.patientId);
  if (!docProfileId) return null;

  // Also check explicit share OR active patient-doctor appointment relationship
  const [share] = await db
    .select({ id: schema.medicalRecordShares.id })
    .from(schema.medicalRecordShares)
    .where(
      and(
        eq(schema.medicalRecordShares.medicalRecordId, record.id),
        eq(schema.medicalRecordShares.doctorId, docProfileId),
        isNull(schema.medicalRecordShares.revokedAt)
      )
    )
    .limit(1);

  if (share) return docProfileId;

  const [apt] = await db
    .select({ id: schema.appointments.id })
    .from(schema.appointments)
    .where(
      and(
        eq(schema.appointments.doctorId, docProfileId),
        eq(schema.appointments.patientId, record.patientId)
      )
    )
    .limit(1);

  return apt ? docProfileId : null;
}

export function registerMedicalRecordRoutes(
  app: express.Express,
  authenticateToken: express.RequestHandler,
  jwtSecret: string
) {
  // ── 1. PATIENT HEALTH PROFILE ─────────────────────────────────────────────
  app.get('/api/patient/profile', authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      if (user.role !== 'patient') {
        return res.status(403).json({ error: 'Only patients can access their health profile here' });
      }
      const [userRow] = await db.select({ name: schema.users.name, email: schema.users.email }).from(schema.users).where(eq(schema.users.id, user.id));
      const [profile] = await db.select().from(schema.patientProfiles).where(eq(schema.patientProfiles.userId, user.id));
      const allergies = await db.select().from(schema.patientAllergies).where(eq(schema.patientAllergies.patientId, user.id)).orderBy(desc(schema.patientAllergies.createdAt));
      const conditions = await db.select().from(schema.patientConditions).where(eq(schema.patientConditions.patientId, user.id)).orderBy(desc(schema.patientConditions.createdAt));
      const consents = await db.select().from(schema.patientConsents).where(eq(schema.patientConsents.patientId, user.id));

      res.json({
        profile: profile || {
          userId: user.id,
          fullName: userRow?.name || '',
          dateOfBirth: '',
          bloodGroup: '',
          emergencyContact: '',
          previousSurgeries: '',
          currentMedications: '',
          familyMedicalHistory: '',
          medicalHistory: '',
        },
        user: userRow,
        allergies,
        conditions,
        consents,
      });
    } catch (err: any) {
      logDbError('GET /api/patient/profile error', err);
      res.status(500).json({ error: 'Failed to load health profile' });
    }
  });

  app.put('/api/patient/profile', authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      if (user.role !== 'patient') {
        return res.status(403).json({ error: 'Only patients can update their health profile' });
      }

      const {
        fullName,
        dateOfBirth,
        bloodGroup,
        emergencyContact,
        previousSurgeries,
        currentMedications,
        familyMedicalHistory,
        medicalHistory,
      } = req.body ?? {};

      if (dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(String(dateOfBirth))) {
        return res.status(400).json({ error: 'dateOfBirth must be in YYYY-MM-DD format' });
      }
      const validBloodGroups = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
      if (bloodGroup && !validBloodGroups.includes(String(bloodGroup).toUpperCase())) {
        return res.status(400).json({ error: 'Invalid bloodGroup value' });
      }

      const existing = await db.select().from(schema.patientProfiles).where(eq(schema.patientProfiles.userId, user.id));
      const values = {
        fullName: fullName ? String(fullName).trim() : null,
        dateOfBirth: dateOfBirth ? String(dateOfBirth).trim() : null,
        bloodGroup: bloodGroup ? String(bloodGroup).toUpperCase() : null,
        emergencyContact: emergencyContact ? String(emergencyContact).trim() : null,
        previousSurgeries: previousSurgeries ? String(previousSurgeries).trim() : null,
        currentMedications: currentMedications ? String(currentMedications).trim() : null,
        familyMedicalHistory: familyMedicalHistory ? String(familyMedicalHistory).trim() : null,
        medicalHistory: medicalHistory ? String(medicalHistory).trim() : null,
        updatedAt: new Date(),
      };

      let saved;
      if (existing.length > 0) {
        [saved] = await db.update(schema.patientProfiles).set(values).where(eq(schema.patientProfiles.userId, user.id)).returning();
      } else {
        [saved] = await db.insert(schema.patientProfiles).values({ userId: user.id, ...values }).returning();
      }

      if (values.fullName) {
        await db.update(schema.users).set({ name: values.fullName }).where(eq(schema.users.id, user.id));
      }

      res.json({ profile: saved });
    } catch (err: any) {
      logDbError('PUT /api/patient/profile error', err);
      res.status(500).json({ error: 'Failed to update health profile' });
    }
  });

  // Allergies & Conditions
  app.post('/api/patient/allergies', authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      if (user.role !== 'patient') return res.status(403).json({ error: 'Forbidden' });
      const { allergen, reaction, severity, notes } = req.body ?? {};
      if (!allergen || !String(allergen).trim()) {
        return res.status(400).json({ error: 'Allergen name is required' });
      }
      const sev = ['mild', 'moderate', 'severe'].includes(String(severity).toLowerCase())
        ? String(severity).toLowerCase()
        : 'moderate';
      const [created] = await db.insert(schema.patientAllergies).values({
        patientId: user.id,
        allergen: String(allergen).trim(),
        reaction: reaction ? String(reaction).trim() : null,
        severity: sev,
        notes: notes ? String(notes).trim() : null,
      }).returning();
      res.json({ allergy: created });
    } catch (err: any) {
      logDbError('POST /api/patient/allergies error', err);
      res.status(500).json({ error: 'Failed to add allergy' });
    }
  });

  app.delete('/api/patient/allergies/:id', authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      const id = parseInt(req.params.id, 10);
      if (user.role !== 'patient' || isNaN(id)) return res.status(403).json({ error: 'Forbidden' });
      await db.delete(schema.patientAllergies).where(and(eq(schema.patientAllergies.id, id), eq(schema.patientAllergies.patientId, user.id)));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to delete allergy' });
    }
  });

  app.post('/api/patient/conditions', authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      if (user.role !== 'patient') return res.status(403).json({ error: 'Forbidden' });
      const { conditionName, status, diagnosedDate, notes } = req.body ?? {};
      if (!conditionName || !String(conditionName).trim()) {
        return res.status(400).json({ error: 'Condition name is required' });
      }
      const [created] = await db.insert(schema.patientConditions).values({
        patientId: user.id,
        conditionName: String(conditionName).trim(),
        status: status ? String(status).trim() : 'active',
        diagnosedDate: diagnosedDate ? String(diagnosedDate).trim() : null,
        notes: notes ? String(notes).trim() : null,
        source: 'patient',
      }).returning();
      res.json({ condition: created });
    } catch (err: any) {
      logDbError('POST /api/patient/conditions error', err);
      res.status(500).json({ error: 'Failed to add condition' });
    }
  });

  app.delete('/api/patient/conditions/:id', authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      const id = parseInt(req.params.id, 10);
      if (user.role !== 'patient' || isNaN(id)) return res.status(403).json({ error: 'Forbidden' });
      await db.delete(schema.patientConditions).where(and(eq(schema.patientConditions.id, id), eq(schema.patientConditions.patientId, user.id)));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to delete condition' });
    }
  });

  // ── 2. CHRONOLOGICAL MEDICAL HISTORY TIMELINE ─────────────────────────────
  app.get('/api/patient/medical-history', authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      if (user.role !== 'patient') return res.status(403).json({ error: 'Forbidden' });

      const consultations = await db.execute(sql`
        SELECT a.id AS "appointmentId", a.slot_start AS "slotStart", a.status,
               d.name AS "doctorName", dp.specialisation,
               sf.raw_symptoms AS "rawSymptoms", sf.chief_complaint AS "chiefComplaint", sf.urgency,
               vn.clinical_notes AS "clinicalNotes", vn.prescription_raw AS "prescriptionRaw",
               vn.follow_up_instructions AS "followUpInstructions", vn.patient_summary AS "patientSummary"
        FROM appointments a
        JOIN doctor_profiles dp ON a.doctor_id = dp.id
        JOIN users d ON dp.user_id = d.id
        LEFT JOIN symptom_forms sf ON sf.appointment_id = a.id
        LEFT JOIN visit_notes vn ON vn.appointment_id = a.id
        WHERE a.patient_id = ${user.id}
        ORDER BY a.slot_start DESC
      `);

      const records = await db
        .select()
        .from(schema.medicalRecords)
        .where(eq(schema.medicalRecords.patientId, user.id))
        .orderBy(desc(schema.medicalRecords.createdAt));

      const medications = await db
        .select()
        .from(schema.medicationReminders)
        .where(eq(schema.medicationReminders.patientId, user.id))
        .orderBy(desc(schema.medicationReminders.createdAt));

      res.json({
        consultations: consultations.rows,
        records,
        medications,
      });
    } catch (err: any) {
      logDbError('GET /api/patient/medical-history error', err);
      res.status(500).json({ error: 'Failed to load medical history' });
    }
  });

  // ── 3. MEDICAL RECORDS UPLOAD, LIST, SIGNED DOWNLOAD, DELETE ──────────────
  app.get('/api/medical-records/signed-file', async (req, res) => {
    try {
      const token = req.query.token as string;
      if (!token) return res.status(400).json({ error: 'Missing signed token' });
      const decoded = jwt.verify(token, jwtSecret) as {
        recordId: number;
        storagePath: string;
        mimeType: string;
        originalFileName: string;
        purpose: string;
      };
      if (decoded.purpose !== 'medical_file_download') {
        return res.status(403).json({ error: 'Invalid token purpose' });
      }
      const buffer = await downloadMedicalFileBuffer(decoded.storagePath);
      res.setHeader('Content-Type', decoded.mimeType);
      res.setHeader('Content-Disposition', `inline; filename="${decoded.originalFileName.replace(/"/g, '')}"`);
      res.send(buffer);
    } catch {
      res.status(403).json({ error: 'Signed link is invalid or expired' });
    }
  });

  app.get('/api/medical-records', authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      if (user.role !== 'patient') {
        return res.status(403).json({ error: 'Only patients can list their own medical records here' });
      }

      const records = await db
        .select()
        .from(schema.medicalRecords)
        .where(eq(schema.medicalRecords.patientId, user.id))
        .orderBy(desc(schema.medicalRecords.createdAt));

      const analyses = await db
        .select({
          medicalRecordId: schema.medicalReportAnalyses.medicalRecordId,
          status: schema.medicalReportAnalyses.status,
          criticalAlert: schema.medicalReportAnalyses.criticalAlert,
          reviewedAt: schema.medicalReportAnalyses.reviewedAt,
          errorMessage: schema.medicalReportAnalyses.errorMessage,
        })
        .from(schema.medicalReportAnalyses)
        .where(eq(schema.medicalReportAnalyses.patientId, user.id));

      const shares = await db
        .select()
        .from(schema.medicalRecordShares)
        .where(and(eq(schema.medicalRecordShares.patientId, user.id), isNull(schema.medicalRecordShares.revokedAt)));

      const analysisMap = new Map(analyses.map(a => [a.medicalRecordId, a]));
      const shareMap = new Map<number, number[]>();
      for (const s of shares) {
        const arr = shareMap.get(s.medicalRecordId) || [];
        arr.push(s.doctorId);
        shareMap.set(s.medicalRecordId, arr);
      }

      res.json(
        records.map(r => ({
          ...r,
          analysisStatus: analysisMap.get(r.id)?.status || null,
          criticalAlert: analysisMap.get(r.id)?.criticalAlert || false,
          reviewedAt: analysisMap.get(r.id)?.reviewedAt || null,
          analysisError: analysisMap.get(r.id)?.errorMessage || null,
          sharedDoctorIds: shareMap.get(r.id) || [],
        }))
      );
    } catch (err: any) {
      logDbError('GET /api/medical-records error', err);
      res.status(500).json({ error: 'Failed to load medical records' });
    }
  });

  app.post('/api/medical-records/upload', authenticateToken, (req, res) => {
    upload.single('file')(req, res, async (multerErr: any) => {
      if (multerErr) {
        if (multerErr.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ error: `File exceeds maximum size of ${MAX_MEDICAL_FILE_SIZE / (1024 * 1024)} MB` });
        }
        return res.status(400).json({ error: multerErr.message || 'File upload failed' });
      }

      const user = (req as any).user;
      if (user.role !== 'patient') {
        return res.status(403).json({ error: 'Only patients can upload medical documents' });
      }

      const file = req.file;
      if (!file) {
        return res.status(400).json({ error: 'No file provided' });
      }

      const validationErr = validateMedicalFile(file);
      if (validationErr) {
        return res.status(400).json({ error: validationErr });
      }

      const title = String(req.body?.title || file.originalname).trim();
      const category = ALLOWED_CATEGORIES.has(req.body?.category) ? req.body.category : 'Other';
      const documentDate = req.body?.documentDate && /^\d{4}-\d{2}-\d{2}$/.test(req.body.documentDate)
        ? req.body.documentDate
        : null;

      let uploadedPath: string | null = null;
      try {
        const stored = await uploadMedicalFile(user.id, file);
        uploadedPath = stored.storagePath;

        const [record] = await db.insert(schema.medicalRecords).values({
          patientId: user.id,
          uploadedBy: user.id,
          title,
          category,
          storagePath: stored.storagePath,
          originalFileName: file.originalname,
          mimeType: file.mimetype,
          fileSize: file.size,
          documentDate,
        }).returning();

        await logAudit(user.id, user.id, record.id, 'UPLOAD', `category=${category}, backend=${stored.backend}`);
        res.status(201).json({ record, storageBackend: stored.backend });
      } catch (err: any) {
        if (uploadedPath) {
          await deleteMedicalFile(uploadedPath).catch(() => {});
        }
        logDbError('POST /api/medical-records/upload error', err);
        res.status(500).json({ error: err.message || 'Failed to save medical record' });
      }
    });
  });

  app.get('/api/medical-records/:id', authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      const recordId = parseInt(req.params.id, 10);
      if (isNaN(recordId)) return res.status(400).json({ error: 'Invalid record ID' });

      if (user.role === 'admin') {
        return res.status(403).json({ error: 'Admins cannot access private medical documents' });
      }

      const [record] = await db.select().from(schema.medicalRecords).where(eq(schema.medicalRecords.id, recordId));
      if (!record) return res.status(404).json({ error: 'Medical record not found' });

      if (user.role === 'patient' && record.patientId !== user.id) {
        return res.status(403).json({ error: 'Access denied' });
      }
      if (user.role === 'doctor') {
        const authDocId = await isDoctorAuthorizedForRecord(user.id, record);
        if (!authDocId) return res.status(403).json({ error: 'Doctor is not authorized to view this record' });
      }

      const [analysis] = await db
        .select()
        .from(schema.medicalReportAnalyses)
        .where(eq(schema.medicalReportAnalyses.medicalRecordId, recordId));

      await logAudit(user.id, record.patientId, record.id, 'VIEW');
      res.json({ record, analysis: analysis || null });
    } catch (err: any) {
      logDbError('GET /api/medical-records/:id error', err);
      res.status(500).json({ error: 'Failed to retrieve medical record' });
    }
  });

  app.get('/api/medical-records/:id/download', authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      const recordId = parseInt(req.params.id, 10);
      if (isNaN(recordId)) return res.status(400).json({ error: 'Invalid record ID' });

      if (user.role === 'admin') {
        return res.status(403).json({ error: 'Admins cannot download private medical documents' });
      }

      const [record] = await db.select().from(schema.medicalRecords).where(eq(schema.medicalRecords.id, recordId));
      if (!record) return res.status(404).json({ error: 'Medical record not found' });

      if (user.role === 'patient' && record.patientId !== user.id) {
        return res.status(403).json({ error: 'Access denied' });
      }
      if (user.role === 'doctor') {
        const authDocId = await isDoctorAuthorizedForRecord(user.id, record);
        if (!authDocId) return res.status(403).json({ error: 'Doctor is not authorized to download this record' });
      }

      const signed = await createSignedMedicalUrl(
        record.storagePath,
        record.id,
        record.mimeType,
        record.originalFileName,
        jwtSecret,
        300
      );

      await logAudit(user.id, record.patientId, record.id, 'DOWNLOAD');
      res.json({
        signedUrl: signed.url,
        expiresInSeconds: signed.expiresInSeconds,
        fileName: record.originalFileName,
        mimeType: record.mimeType,
      });
    } catch (err: any) {
      logDbError('GET /api/medical-records/:id/download error', err);
      res.status(500).json({ error: 'Failed to generate signed download link' });
    }
  });

  app.delete('/api/medical-records/:id', authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      const recordId = parseInt(req.params.id, 10);
      if (isNaN(recordId)) return res.status(400).json({ error: 'Invalid record ID' });

      if (user.role !== 'patient') {
        return res.status(403).json({ error: 'Only the owning patient can delete medical records' });
      }

      const [record] = await db.select().from(schema.medicalRecords).where(eq(schema.medicalRecords.id, recordId));
      if (!record) return res.status(404).json({ error: 'Medical record not found' });
      if (record.patientId !== user.id) return res.status(403).json({ error: 'Access denied' });

      await deleteMedicalFile(record.storagePath);
      await db.delete(schema.medicalRecords).where(eq(schema.medicalRecords.id, recordId));
      await logAudit(user.id, record.patientId, recordId, 'DELETE');

      res.json({ success: true });
    } catch (err: any) {
      logDbError('DELETE /api/medical-records/:id error', err);
      res.status(500).json({ error: 'Failed to delete medical record' });
    }
  });

  // ── 4. AI REPORT ANALYZER & SHARING ───────────────────────────────────────
  app.post('/api/medical-records/:id/analyze', authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      const recordId = parseInt(req.params.id, 10);
      if (isNaN(recordId)) return res.status(400).json({ error: 'Invalid record ID' });
      if (user.role !== 'patient') return res.status(403).json({ error: 'Only the patient can trigger report analysis' });

      const [record] = await db.select().from(schema.medicalRecords).where(eq(schema.medicalRecords.id, recordId));
      if (!record) return res.status(404).json({ error: 'Medical record not found' });
      if (record.patientId !== user.id) return res.status(403).json({ error: 'Access denied' });

      const forceRetry = req.query.force === 'true' || req.body?.force === true;
      const [existing] = await db
        .select()
        .from(schema.medicalReportAnalyses)
        .where(eq(schema.medicalReportAnalyses.medicalRecordId, recordId));

      if (existing) {
        if (existing.status === 'PROCESSING') {
          return res.status(409).json({ error: 'Analysis is already in progress', analysis: existing });
        }
        if (existing.status === 'COMPLETED' && !forceRetry) {
          return res.json({ analysis: existing, deduplicated: true });
        }
      }

      // Upsert PROCESSING state
      let analysisRow;
      if (existing) {
        [analysisRow] = await db
          .update(schema.medicalReportAnalyses)
          .set({ status: 'PROCESSING', errorMessage: null, updatedAt: new Date() })
          .where(eq(schema.medicalReportAnalyses.id, existing.id))
          .returning();
      } else {
        [analysisRow] = await db
          .insert(schema.medicalReportAnalyses)
          .values({
            medicalRecordId: recordId,
            patientId: user.id,
            status: 'PROCESSING',
          })
          .returning();
      }

      try {
        const buffer = await downloadMedicalFileBuffer(record.storagePath);
        const extractedText = await extractTextFromMedicalDocument(buffer, record.mimeType);
        const { analysis, model, aiProvider } = await analyzeMedicalReportText(extractedText, {
          category: record.category,
          title: record.title,
        });

        const [completed] = await db
          .update(schema.medicalReportAnalyses)
          .set({
            status: 'COMPLETED',
            extractedText,
            structuredResults: JSON.stringify(analysis.extractedResults),
            summary: JSON.stringify(analysis.summary),
            simpleExplanation: analysis.simpleExplanation,
            doctorQuestions: JSON.stringify(analysis.questionsForDoctor),
            limitations: analysis.limitations,
            criticalAlert: analysis.criticalAlert,
            aiProvider,
            model,
            errorMessage: null,
            updatedAt: new Date(),
          })
          .where(eq(schema.medicalReportAnalyses.id, analysisRow.id))
          .returning();

        await logAudit(user.id, user.id, recordId, 'ANALYZE', `status=COMPLETED, model=${model}`);
        res.json({ analysis: completed });
      } catch (procErr: any) {
        const [failed] = await db
          .update(schema.medicalReportAnalyses)
          .set({
            status: 'FAILED',
            errorMessage: procErr?.message || 'Report analysis failed',
            updatedAt: new Date(),
          })
          .where(eq(schema.medicalReportAnalyses.id, analysisRow.id))
          .returning();

        await logAudit(user.id, user.id, recordId, 'ANALYZE', 'status=FAILED');
        res.status(502).json({ error: failed.errorMessage, analysis: failed });
      }
    } catch (err: any) {
      logDbError('POST /api/medical-records/:id/analyze error', err);
      res.status(500).json({ error: 'Failed to analyze medical report' });
    }
  });

  app.get('/api/medical-records/:id/analysis', authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      const recordId = parseInt(req.params.id, 10);
      if (isNaN(recordId)) return res.status(400).json({ error: 'Invalid record ID' });
      if (user.role === 'admin') return res.status(403).json({ error: 'Admins cannot access medical report analyses' });

      const [record] = await db.select().from(schema.medicalRecords).where(eq(schema.medicalRecords.id, recordId));
      if (!record) return res.status(404).json({ error: 'Medical record not found' });

      if (user.role === 'patient' && record.patientId !== user.id) {
        return res.status(403).json({ error: 'Access denied' });
      }
      if (user.role === 'doctor') {
        const authDocId = await isDoctorAuthorizedForRecord(user.id, record);
        if (!authDocId) return res.status(403).json({ error: 'Access denied' });
      }

      const [analysis] = await db
        .select()
        .from(schema.medicalReportAnalyses)
        .where(eq(schema.medicalReportAnalyses.medicalRecordId, recordId));

      res.json({ analysis: analysis || null });
    } catch (err: any) {
      logDbError('GET /api/medical-records/:id/analysis error', err);
      res.status(500).json({ error: 'Failed to fetch report analysis' });
    }
  });

  app.post('/api/medical-records/:id/share-with-doctor', authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      const recordId = parseInt(req.params.id, 10);
      if (isNaN(recordId)) return res.status(400).json({ error: 'Invalid record ID' });
      if (user.role !== 'patient') return res.status(403).json({ error: 'Only patients can share their records' });

      const [record] = await db.select().from(schema.medicalRecords).where(eq(schema.medicalRecords.id, recordId));
      if (!record) return res.status(404).json({ error: 'Medical record not found' });
      if (record.patientId !== user.id) return res.status(403).json({ error: 'Access denied' });

      const doctorId = Number(req.body?.doctorId);
      if (!Number.isInteger(doctorId) || doctorId <= 0) {
        return res.status(400).json({ error: 'Valid doctorId is required' });
      }

      const [doctor] = await db.select().from(schema.doctorProfiles).where(eq(schema.doctorProfiles.id, doctorId));
      if (!doctor) return res.status(404).json({ error: 'Doctor profile not found' });

      const [existing] = await db
        .select()
        .from(schema.medicalRecordShares)
        .where(
          and(
            eq(schema.medicalRecordShares.medicalRecordId, recordId),
            eq(schema.medicalRecordShares.doctorId, doctorId)
          )
        );

      if (existing) {
        await db
          .update(schema.medicalRecordShares)
          .set({ revokedAt: null, sharedAt: new Date() })
          .where(eq(schema.medicalRecordShares.id, existing.id));
      } else {
        await db.insert(schema.medicalRecordShares).values({
          medicalRecordId: recordId,
          patientId: user.id,
          doctorId,
        });
      }

      await logAudit(user.id, user.id, recordId, 'SHARE', `doctorId=${doctorId}`);
      res.json({ success: true, doctorId });
    } catch (err: any) {
      logDbError('POST /api/medical-records/:id/share-with-doctor error', err);
      res.status(500).json({ error: 'Failed to share medical record' });
    }
  });

  // ── 5. DOCTOR ACCESS TO PATIENT MEDICAL RECORDS & REVIEW ──────────────────
  app.get('/api/doctor/patients/:patientId/medical-records', authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      const patientId = parseInt(req.params.patientId, 10);
      if (user.role !== 'doctor' || isNaN(patientId)) {
        return res.status(403).json({ error: 'Only authorized doctors can access patient medical records' });
      }

      const authDocId = await isDoctorAuthorizedForPatient(user.id, patientId);
      if (!authDocId) {
        return res.status(403).json({ error: 'Doctor is not authorized for this patient' });
      }

      const records = await db
        .select()
        .from(schema.medicalRecords)
        .where(eq(schema.medicalRecords.patientId, patientId))
        .orderBy(desc(schema.medicalRecords.createdAt));

      const analyses = await db
        .select()
        .from(schema.medicalReportAnalyses)
        .where(eq(schema.medicalReportAnalyses.patientId, patientId));

      const analysisMap = new Map(analyses.map(a => [a.medicalRecordId, a]));

      res.json({
        records: records.map(r => ({
          ...r,
          analysis: analysisMap.get(r.id) || null,
        })),
      });
    } catch (err: any) {
      logDbError('GET /api/doctor/patients/:patientId/medical-records error', err);
      res.status(500).json({ error: 'Failed to load patient medical records' });
    }
  });

  app.get('/api/doctor/patients/:patientId/medical-history', authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      const patientId = parseInt(req.params.patientId, 10);
      if (user.role !== 'doctor' || isNaN(patientId)) {
        return res.status(403).json({ error: 'Only authorized doctors can access patient medical history' });
      }

      const authDocId = await isDoctorAuthorizedForPatient(user.id, patientId);
      if (!authDocId) {
        return res.status(403).json({ error: 'Doctor is not authorized for this patient' });
      }

      const [profile] = await db.select().from(schema.patientProfiles).where(eq(schema.patientProfiles.userId, patientId));
      const allergies = await db.select().from(schema.patientAllergies).where(eq(schema.patientAllergies.patientId, patientId));
      const conditions = await db.select().from(schema.patientConditions).where(eq(schema.patientConditions.patientId, patientId));
      const medications = await db.select().from(schema.medicationReminders).where(eq(schema.medicationReminders.patientId, patientId)).orderBy(desc(schema.medicationReminders.createdAt));
      const consultations = await db.execute(sql`
        SELECT a.id AS "appointmentId", a.slot_start AS "slotStart", a.status,
               d.name AS "doctorName", dp.specialisation,
               vn.clinical_notes AS "clinicalNotes", vn.prescription_raw AS "prescriptionRaw",
               vn.follow_up_instructions AS "followUpInstructions", vn.patient_summary AS "patientSummary"
        FROM appointments a
        JOIN doctor_profiles dp ON a.doctor_id = dp.id
        JOIN users d ON dp.user_id = d.id
        LEFT JOIN visit_notes vn ON vn.appointment_id = a.id
        WHERE a.patient_id = ${patientId}
        ORDER BY a.slot_start DESC
      `);

      const records = await db
        .select()
        .from(schema.medicalRecords)
        .where(eq(schema.medicalRecords.patientId, patientId))
        .orderBy(desc(schema.medicalRecords.createdAt));

      const analyses = await db
        .select()
        .from(schema.medicalReportAnalyses)
        .where(eq(schema.medicalReportAnalyses.patientId, patientId));

      const analysisMap = new Map(analyses.map(a => [a.medicalRecordId, a]));

      res.json({
        profile: profile || null,
        allergies,
        conditions,
        medications,
        consultations: consultations.rows,
        records: records.map(r => ({
          ...r,
          analysis: analysisMap.get(r.id) || null,
        })),
      });
    } catch (err: any) {
      logDbError('GET /api/doctor/patients/:patientId/medical-history error', err);
      res.status(500).json({ error: 'Failed to load patient medical history' });
    }
  });

  app.post('/api/doctor/medical-records/:id/review', authenticateToken, async (req, res) => {
    try {
      const user = (req as any).user;
      const recordId = parseInt(req.params.id, 10);
      if (user.role !== 'doctor' || isNaN(recordId)) {
        return res.status(403).json({ error: 'Only authorized doctors can review report analyses' });
      }

      const [record] = await db.select().from(schema.medicalRecords).where(eq(schema.medicalRecords.id, recordId));
      if (!record) return res.status(404).json({ error: 'Medical record not found' });

      const authDocId = await isDoctorAuthorizedForRecord(user.id, record);
      if (!authDocId) return res.status(403).json({ error: 'Doctor is not authorized to review this record' });

      const doctorNotes = typeof req.body?.doctorNotes === 'string' ? req.body.doctorNotes.trim() : null;

      const [existingAnalysis] = await db
        .select()
        .from(schema.medicalReportAnalyses)
        .where(eq(schema.medicalReportAnalyses.medicalRecordId, recordId));

      if (!existingAnalysis) {
        return res.status(404).json({ error: 'No AI analysis exists for this report yet' });
      }

      // Only updates doctorNotes, reviewedBy, reviewedAt — never overwrites AI output or extracted results
      const [updated] = await db
        .update(schema.medicalReportAnalyses)
        .set({
          doctorNotes,
          reviewedBy: user.id,
          reviewedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(schema.medicalReportAnalyses.id, existingAnalysis.id))
        .returning();

      await logAudit(user.id, record.patientId, recordId, 'REVIEW');
      res.json({ analysis: updated });
    } catch (err: any) {
      logDbError('POST /api/doctor/medical-records/:id/review error', err);
      res.status(500).json({ error: 'Failed to save clinical review' });
    }
  });
}
