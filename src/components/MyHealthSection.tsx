import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  HeartPulse,
  Pill,
  Plus,
  RefreshCw,
  Share2,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { GlassCard } from './ui/GlassCard.js';
import { GlassButton } from './ui/GlassButton.js';
import { GlassInput, GlassSelect, GlassTextarea } from './ui/GlassInput.js';
import { GlassModal } from './ui/GlassModal.js';
import { StatusBadge } from './ui/StatusBadge.js';
import { EmptyState } from './ui/EmptyState.js';
import { LoadingSkeleton } from './ui/LoadingState.js';

type HealthTab =
  | 'overview'
  | 'history'
  | 'reports'
  | 'prescriptions'
  | 'allergies'
  | 'ai-analysis';

const CATEGORIES = [
  'CBC',
  'Blood Test',
  'Lipid Profile',
  'Thyroid',
  'Diabetes',
  'X-Ray / Scan',
  'Previous Prescription',
  'Other',
];

const BLOOD_GROUPS = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function fmtDate(v: any): string {
  if (!v) return '—';
  const d = new Date(v);
  return isNaN(d.getTime()) ? String(v) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function safeJsonParse<T>(raw: any, fallback: T): T {
  if (!raw) return fallback;
  if (typeof raw !== 'string') return raw as T;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function MyHealthSection({
  token,
  doctors,
}: {
  token: string | null;
  doctors: any[];
}) {
  const [tab, setTab] = useState<HealthTab>('overview');
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>({});
  const [allergies, setAllergies] = useState<any[]>([]);
  const [conditions, setConditions] = useState<any[]>([]);
  const [records, setRecords] = useState<any[]>([]);
  const [history, setHistory] = useState<{ consultations: any[]; records: any[]; medications: any[] }>({
    consultations: [],
    records: [],
    medications: [],
  });

  // Profile editor
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');

  // Allergy & condition forms
  const [allergyForm, setAllergyForm] = useState({ allergen: '', reaction: '', severity: 'moderate', notes: '' });
  const [conditionForm, setConditionForm] = useState({ conditionName: '', status: 'active', diagnosedDate: '', notes: '' });

  // Upload modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('CBC');
  const [uploadDate, setUploadDate] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');

  // Analysis & Preview
  const [selectedRecordId, setSelectedRecordId] = useState<number | null>(null);
  const [activeAnalysis, setActiveAnalysis] = useState<any>(null);
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);
  const [analysisError, setAnalysisError] = useState('');
  const [previewData, setPreviewData] = useState<{ url: string; mimeType: string; fileName: string } | null>(null);

  // Share modal
  const [shareRecordId, setShareRecordId] = useState<number | null>(null);
  const [shareDoctorId, setShareDoctorId] = useState('');

  const loadAll = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [profRes, recRes, histRes] = await Promise.all([
        fetch('/api/patient/profile', { headers }),
        fetch('/api/medical-records', { headers }),
        fetch('/api/patient/medical-history', { headers }),
      ]);
      if (profRes.ok) {
        const p = await profRes.json();
        setProfile(p.profile || {});
        setAllergies(p.allergies || []);
        setConditions(p.conditions || []);
      }
      if (recRes.ok) {
        const r = await recRes.json();
        setRecords(Array.isArray(r) ? r : []);
      }
      if (histRes.ok) {
        const h = await histRes.json();
        setHistory(h);
      }
    } catch (e) {
      console.error('Failed to load My Health data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [token]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg('');
    try {
      const res = await fetch('/api/patient/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(profile),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save profile');
      setProfile(data.profile);
      setEditingProfile(false);
      setProfileMsg('Health profile updated.');
    } catch (err: any) {
      setProfileMsg(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAllergy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allergyForm.allergen.trim()) return;
    const res = await fetch('/api/patient/allergies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(allergyForm),
    });
    if (res.ok) {
      setAllergyForm({ allergen: '', reaction: '', severity: 'moderate', notes: '' });
      loadAll();
    }
  };

  const handleDeleteAllergy = async (id: number) => {
    await fetch(`/api/patient/allergies/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    loadAll();
  };

  const handleAddCondition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conditionForm.conditionName.trim()) return;
    const res = await fetch('/api/patient/conditions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(conditionForm),
    });
    if (res.ok) {
      setConditionForm({ conditionName: '', status: 'active', diagnosedDate: '', notes: '' });
      loadAll();
    }
  };

  const handleDeleteCondition = async (id: number) => {
    await fetch(`/api/patient/conditions/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    loadAll();
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setUploadError('Please select a PDF, JPG, JPEG, or PNG file.');
      return;
    }
    setUploading(true);
    setUploadProgress(25);
    setUploadError('');

    try {
      const formData = new FormData();
      formData.append('file', uploadFile);
      formData.append('title', uploadTitle.trim() || uploadFile.name);
      formData.append('category', uploadCategory);
      if (uploadDate) formData.append('documentDate', uploadDate);

      setUploadProgress(60);
      const res = await fetch('/api/medical-records/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setUploadProgress(100);
      setUploadOpen(false);
      setUploadFile(null);
      setUploadTitle('');
      setUploadDate('');
      await loadAll();
    } catch (err: any) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDownloadOrPreview = async (recordId: number, mode: 'preview' | 'download') => {
    try {
      const res = await fetch(`/api/medical-records/${recordId}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to get signed URL');
      if (mode === 'preview') {
        setPreviewData({ url: data.signedUrl, mimeType: data.mimeType, fileName: data.fileName });
      } else {
        window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteRecord = async (recordId: number) => {
    if (!confirm('Delete this medical document permanently?')) return;
    const res = await fetch(`/api/medical-records/${recordId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      if (selectedRecordId === recordId) {
        setSelectedRecordId(null);
        setActiveAnalysis(null);
      }
      loadAll();
    }
  };

  const handleAnalyze = async (recordId: number, force = false) => {
    setAnalyzingId(recordId);
    setSelectedRecordId(recordId);
    setAnalysisError('');
    setTab('ai-analysis');
    try {
      const res = await fetch(`/api/medical-records/${recordId}/analyze${force ? '?force=true' : ''}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.analysis) setActiveAnalysis(data.analysis);
      if (!res.ok) {
        throw new Error(data.error || 'AI analysis failed');
      }
      await loadAll();
    } catch (err: any) {
      setAnalysisError(err.message);
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleOpenAnalysis = async (recordId: number) => {
    setSelectedRecordId(recordId);
    setAnalysisError('');
    setTab('ai-analysis');
    try {
      const res = await fetch(`/api/medical-records/${recordId}/analysis`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setActiveAnalysis(data.analysis || null);
    } catch (err: any) {
      setAnalysisError(err.message);
    }
  };

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareRecordId || !shareDoctorId) return;
    const res = await fetch(`/api/medical-records/${shareRecordId}/share-with-doctor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ doctorId: Number(shareDoctorId) }),
    });
    if (res.ok) {
      alert('Report shared securely with selected doctor.');
      setShareRecordId(null);
      setShareDoctorId('');
      loadAll();
    } else {
      const d = await res.json().catch(() => ({}));
      alert(d.error || 'Failed to share');
    }
  };

  const subTabs: { id: HealthTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'history', label: 'Medical History' },
    { id: 'reports', label: 'Lab Reports' },
    { id: 'prescriptions', label: 'Prescriptions' },
    { id: 'allergies', label: 'Allergies & Conditions' },
    { id: 'ai-analysis', label: 'AI Report Analysis' },
  ];

  const summaryObj = safeJsonParse<any>(activeAnalysis?.summary, null);
  const extractedResults = safeJsonParse<any[]>(activeAnalysis?.structuredResults, []);
  const doctorQuestions = safeJsonParse<string[]>(activeAnalysis?.doctorQuestions, []);

  return (
    <div className="space-y-6">
      {/* Header + Upload CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            My Health & Medical Records
          </h1>
          <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Manage your health profile, private medical documents, and AI-powered report explanations
          </p>
        </div>
        <GlassButton id="open-upload-record-btn" onClick={() => setUploadOpen(true)}>
          <Upload className="w-4 h-4" /> Upload Report
        </GlassButton>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {subTabs.map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className="px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer"
            style={
              tab === t.id
                ? { background: 'var(--primary)', borderColor: 'var(--primary)', color: '#FFFFFF' }
                : { background: 'var(--glass-bg)', borderColor: 'var(--glass-border)', color: 'var(--text-secondary)' }
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : (
        <>
          {/* 1. OVERVIEW TAB */}
          {tab === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <GlassCard padding="md">
                  <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Blood Group</div>
                  <div className="text-2xl font-bold mt-1" style={{ color: 'var(--primary)' }}>
                    {profile.bloodGroup || 'Not set'}
                  </div>
                </GlassCard>
                <GlassCard padding="md">
                  <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Uploaded Reports</div>
                  <div className="text-2xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>
                    {records.length}
                  </div>
                </GlassCard>
                <GlassCard padding="md">
                  <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Known Allergies</div>
                  <div className="text-2xl font-bold mt-1" style={{ color: 'var(--status-warning)' }}>
                    {allergies.length}
                  </div>
                </GlassCard>
                <GlassCard padding="md">
                  <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Medical Conditions</div>
                  <div className="text-2xl font-bold mt-1" style={{ color: 'var(--status-info)' }}>
                    {conditions.length}
                  </div>
                </GlassCard>
              </div>

              {/* Health Profile Card */}
              <GlassCard variant="solid" padding="lg" className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <HeartPulse className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                    <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>Health Profile</h2>
                  </div>
                  <GlassButton size="sm" variant="secondary" onClick={() => setEditingProfile(!editingProfile)}>
                    {editingProfile ? 'Cancel' : 'Edit Profile'}
                  </GlassButton>
                </div>

                {profileMsg && (
                  <p className="text-xs font-semibold" style={{ color: 'var(--primary)' }}>{profileMsg}</p>
                )}

                {editingProfile ? (
                  <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <GlassInput
                      label="Full Name"
                      value={profile.fullName || ''}
                      onChange={e => setProfile({ ...profile, fullName: e.target.value })}
                    />
                    <GlassInput
                      label="Date of Birth"
                      type="date"
                      value={profile.dateOfBirth || ''}
                      onChange={e => setProfile({ ...profile, dateOfBirth: e.target.value })}
                    />
                    <GlassSelect
                      label="Blood Group"
                      value={profile.bloodGroup || ''}
                      onChange={e => setProfile({ ...profile, bloodGroup: e.target.value })}
                    >
                      {BLOOD_GROUPS.map(bg => (
                        <option key={bg} value={bg}>{bg || 'Select blood group'}</option>
                      ))}
                    </GlassSelect>
                    <GlassInput
                      label="Emergency Contact"
                      placeholder="Name & phone number"
                      value={profile.emergencyContact || ''}
                      onChange={e => setProfile({ ...profile, emergencyContact: e.target.value })}
                    />
                    <GlassTextarea
                      label="Current Medications"
                      value={profile.currentMedications || ''}
                      onChange={e => setProfile({ ...profile, currentMedications: e.target.value })}
                    />
                    <GlassTextarea
                      label="Previous Surgeries"
                      value={profile.previousSurgeries || ''}
                      onChange={e => setProfile({ ...profile, previousSurgeries: e.target.value })}
                    />
                    <GlassTextarea
                      label="Family Medical History"
                      value={profile.familyMedicalHistory || ''}
                      onChange={e => setProfile({ ...profile, familyMedicalHistory: e.target.value })}
                    />
                    <GlassTextarea
                      label="Additional Medical History"
                      value={profile.medicalHistory || ''}
                      onChange={e => setProfile({ ...profile, medicalHistory: e.target.value })}
                    />
                    <div className="sm:col-span-2 flex justify-end">
                      <GlassButton type="submit" loading={savingProfile}>Save Health Profile</GlassButton>
                    </div>
                  </form>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    {[
                      { label: 'Full Name', value: profile.fullName },
                      { label: 'Date of Birth', value: profile.dateOfBirth },
                      { label: 'Blood Group', value: profile.bloodGroup },
                      { label: 'Emergency Contact', value: profile.emergencyContact },
                      { label: 'Current Medications', value: profile.currentMedications },
                      { label: 'Previous Surgeries', value: profile.previousSurgeries },
                      { label: 'Family Medical History', value: profile.familyMedicalHistory },
                      { label: 'General History', value: profile.medicalHistory },
                    ].map(f => (
                      <div key={f.label}>
                        <div className="font-bold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          {f.label}
                        </div>
                        <div className="mt-0.5 text-sm" style={{ color: 'var(--text-primary)' }}>
                          {f.value || '—'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>
            </div>
          )}

          {/* 2. MEDICAL HISTORY TIMELINE */}
          {tab === 'history' && (
            <div className="space-y-4">
              {history.consultations.length === 0 && history.records.length === 0 ? (
                <EmptyState icon={<FileText className="w-6 h-6" />} title="No medical history yet" />
              ) : (
                <div className="space-y-3">
                  {history.consultations.map((c: any) => (
                    <GlassCard key={`apt-${c.appointmentId}`} variant="solid" padding="md" className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border"
                            style={{ background: 'var(--status-info-bg)', borderColor: 'var(--status-info-border)', color: 'var(--status-info)' }}
                          >
                            Doctor Consultation
                          </span>
                          <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                            {fmtDate(c.slotStart)}
                          </span>
                        </div>
                        <StatusBadge status={c.status} />
                      </div>
                      <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                        {c.doctorName} ({c.specialisation})
                      </div>
                      {c.clinicalNotes && (
                        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          <strong>Diagnosis / Notes:</strong> {c.clinicalNotes}
                        </p>
                      )}
                      {c.prescriptionRaw && (
                        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          <strong>Prescription:</strong> {c.prescriptionRaw}
                        </p>
                      )}
                      {c.followUpInstructions && (
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          <strong>Follow-up:</strong> {c.followUpInstructions}
                        </p>
                      )}
                    </GlassCard>
                  ))}

                  {history.records.map((r: any) => (
                    <GlassCard key={`rec-${r.id}`} variant="solid" padding="md" className="flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border"
                            style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--primary)' }}
                          >
                            Patient Uploaded · {r.category}
                          </span>
                          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                            {fmtDate(r.documentDate || r.createdAt)}
                          </span>
                        </div>
                        <div className="text-sm font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{r.title}</div>
                      </div>
                      <GlassButton size="sm" variant="secondary" onClick={() => handleOpenAnalysis(r.id)}>
                        View Analysis
                      </GlassButton>
                    </GlassCard>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. LAB REPORTS & DOCUMENTS */}
          {tab === 'reports' && (
            <div className="space-y-4">
              {records.length === 0 ? (
                <EmptyState
                  icon={<FileText className="w-6 h-6" />}
                  title="No medical documents uploaded"
                  description="Upload CBC, blood tests, lipid profiles, scans, or prescriptions (PDF, JPG, PNG)."
                  action={<GlassButton onClick={() => setUploadOpen(true)}>Upload Document</GlassButton>}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {records.map(rec => (
                    <GlassCard key={rec.id} padding="md" className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span
                            className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border"
                            style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--primary)' }}
                          >
                            {rec.category}
                          </span>
                          <div className="text-sm font-bold mt-1.5 truncate" style={{ color: 'var(--text-primary)' }}>
                            {rec.title}
                          </div>
                          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {rec.originalFileName} · {(rec.fileSize / 1024).toFixed(1)} KB · {fmtDate(rec.documentDate || rec.createdAt)}
                          </div>
                        </div>
                        {rec.analysisStatus && <StatusBadge status={rec.analysisStatus} />}
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <GlassButton size="sm" variant="secondary" onClick={() => handleDownloadOrPreview(rec.id, 'preview')}>
                          <Eye className="w-3.5 h-3.5" /> Preview
                        </GlassButton>
                        <GlassButton size="sm" variant="secondary" onClick={() => handleDownloadOrPreview(rec.id, 'download')}>
                          <Download className="w-3.5 h-3.5" /> Download
                        </GlassButton>
                        <GlassButton
                          size="sm"
                          onClick={() => (rec.analysisStatus === 'COMPLETED' ? handleOpenAnalysis(rec.id) : handleAnalyze(rec.id))}
                          loading={analyzingId === rec.id}
                        >
                          <Brain className="w-3.5 h-3.5" />
                          {rec.analysisStatus === 'COMPLETED' ? 'View AI Analysis' : 'Analyze with AI'}
                        </GlassButton>
                        <GlassButton size="sm" variant="secondary" onClick={() => setShareRecordId(rec.id)}>
                          <Share2 className="w-3.5 h-3.5" /> Share
                        </GlassButton>
                        <GlassButton size="sm" variant="destructive" onClick={() => handleDeleteRecord(rec.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </GlassButton>
                      </div>
                    </GlassCard>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. PRESCRIPTIONS */}
          {tab === 'prescriptions' && (
            <div className="space-y-3">
              {history.medications.length === 0 ? (
                <EmptyState icon={<Pill className="w-6 h-6" />} title="No prescriptions recorded" />
              ) : (
                history.medications.map((m: any) => (
                  <GlassCard key={m.id} variant="solid" padding="md" className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                        {m.medicationName} {m.dosage ? `· ${m.dosage}` : ''}
                      </div>
                      <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {m.frequency} {m.instructions ? `· ${m.instructions}` : ''}
                      </div>
                    </div>
                    <StatusBadge status={m.status} />
                  </GlassCard>
                ))
              )}
            </div>
          )}

          {/* 5. ALLERGIES & CONDITIONS */}
          {tab === 'allergies' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <GlassCard variant="solid" padding="lg" className="space-y-4">
                <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>Known Allergies</h2>
                <form onSubmit={handleAddAllergy} className="space-y-3">
                  <GlassInput
                    required
                    placeholder="Allergen (e.g. Penicillin, Peanuts)"
                    value={allergyForm.allergen}
                    onChange={e => setAllergyForm({ ...allergyForm, allergen: e.target.value })}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <GlassInput
                      placeholder="Reaction (e.g. Rash)"
                      value={allergyForm.reaction}
                      onChange={e => setAllergyForm({ ...allergyForm, reaction: e.target.value })}
                    />
                    <GlassSelect
                      value={allergyForm.severity}
                      onChange={e => setAllergyForm({ ...allergyForm, severity: e.target.value })}
                    >
                      <option value="mild">Mild</option>
                      <option value="moderate">Moderate</option>
                      <option value="severe">Severe</option>
                    </GlassSelect>
                  </div>
                  <GlassButton type="submit" size="sm">
                    <Plus className="w-3.5 h-3.5" /> Add Allergy
                  </GlassButton>
                </form>

                <div className="space-y-2 pt-2">
                  {allergies.map(a => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between p-3 rounded-[12px] border text-xs"
                      style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
                    >
                      <div>
                        <span className="font-bold" style={{ color: 'var(--text-primary)' }}>{a.allergen}</span>
                        <span style={{ color: 'var(--text-secondary)' }}> · {a.severity}</span>
                        {a.reaction && <div style={{ color: 'var(--text-muted)' }}>Reaction: {a.reaction}</div>}
                      </div>
                      <button type="button" onClick={() => handleDeleteAllergy(a.id)} className="cursor-pointer" style={{ color: 'var(--status-error)' }}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </GlassCard>

              <GlassCard variant="solid" padding="lg" className="space-y-4">
                <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>Existing Conditions</h2>
                <form onSubmit={handleAddCondition} className="space-y-3">
                  <GlassInput
                    required
                    placeholder="Condition (e.g. Hypertension, Asthma)"
                    value={conditionForm.conditionName}
                    onChange={e => setConditionForm({ ...conditionForm, conditionName: e.target.value })}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <GlassInput
                      type="date"
                      value={conditionForm.diagnosedDate}
                      onChange={e => setConditionForm({ ...conditionForm, diagnosedDate: e.target.value })}
                    />
                    <GlassSelect
                      value={conditionForm.status}
                      onChange={e => setConditionForm({ ...conditionForm, status: e.target.value })}
                    >
                      <option value="active">Active</option>
                      <option value="managed">Managed</option>
                      <option value="resolved">Resolved</option>
                    </GlassSelect>
                  </div>
                  <GlassButton type="submit" size="sm">
                    <Plus className="w-3.5 h-3.5" /> Add Condition
                  </GlassButton>
                </form>

                <div className="space-y-2 pt-2">
                  {conditions.map(c => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between p-3 rounded-[12px] border text-xs"
                      style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
                    >
                      <div>
                        <span className="font-bold" style={{ color: 'var(--text-primary)' }}>{c.conditionName}</span>
                        <span style={{ color: 'var(--primary)' }}> · {c.status}</span>
                        <div style={{ color: 'var(--text-muted)' }}>
                          Source: {c.source} {c.diagnosedDate ? `· ${c.diagnosedDate}` : ''}
                        </div>
                      </div>
                      <button type="button" onClick={() => handleDeleteCondition(c.id)} className="cursor-pointer" style={{ color: 'var(--status-error)' }}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </div>
          )}

          {/* 6. AI REPORT ANALYSIS TAB */}
          {tab === 'ai-analysis' && (
            <div className="space-y-5">
              {records.length > 0 && (
                <div className="flex flex-wrap items-center gap-3">
                  <GlassSelect
                    value={selectedRecordId || ''}
                    onChange={e => {
                      const id = Number(e.target.value);
                      if (id) handleOpenAnalysis(id);
                    }}
                    className="sm:w-80"
                  >
                    <option value="">Select a medical report…</option>
                    {records.map(r => (
                      <option key={r.id} value={r.id}>
                        {r.title} ({r.category})
                      </option>
                    ))}
                  </GlassSelect>
                  {selectedRecordId && (
                    <GlassButton
                      size="sm"
                      variant="secondary"
                      loading={analyzingId === selectedRecordId}
                      onClick={() => handleAnalyze(selectedRecordId, true)}
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Re-run / Retry Analysis
                    </GlassButton>
                  )}
                </div>
              )}

              {analyzingId ? (
                <LoadingSkeleton rows={3} />
              ) : analysisError ? (
                <GlassCard variant="solid" padding="lg" className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--status-error)' }}>
                    <AlertTriangle className="w-4 h-4" /> Analysis Failed
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{analysisError}</p>
                  {selectedRecordId && (
                    <GlassButton size="sm" onClick={() => handleAnalyze(selectedRecordId, true)}>
                      Retry Analysis
                    </GlassButton>
                  )}
                </GlassCard>
              ) : !activeAnalysis ? (
                <EmptyState
                  icon={<Brain className="w-6 h-6" />}
                  title="Select or analyze a report"
                  description="Choose an uploaded lab report above or click 'Analyze with AI' in the Lab Reports tab."
                />
              ) : (
                <div className="space-y-5">
                  {activeAnalysis.criticalAlert && (
                    <div
                      className="rounded-[16px] p-4 border flex items-start gap-3"
                      style={{
                        background: 'var(--status-error-bg)',
                        borderColor: 'var(--status-error-border)',
                        color: 'var(--status-error)',
                      }}
                    >
                      <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                      <div className="text-xs leading-relaxed">
                        <strong>Prompt Clinical Review Recommended:</strong> One or more values in this report may fall outside expected ranges and warrant timely review by a qualified healthcare professional.
                      </div>
                    </div>
                  )}

                  {/* Summary */}
                  {summaryObj && (
                    <GlassCard variant="solid" padding="lg" className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>
                            {summaryObj.reportType} {summaryObj.testDate ? `· ${summaryObj.testDate}` : ''}
                          </span>
                          <h3 className="text-lg font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                            Report Summary
                          </h3>
                        </div>
                        {activeAnalysis.reviewedAt && (
                          <span
                            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border"
                            style={{
                              background: 'var(--status-success-bg)',
                              borderColor: 'var(--status-success-border)',
                              color: 'var(--status-success)',
                            }}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Reviewed by Clinician
                          </span>
                        )}
                      </div>
                      <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {summaryObj.generalExplanation}
                      </p>
                      {summaryObj.importantFindings?.length > 0 && (
                        <ul className="space-y-1 text-xs" style={{ color: 'var(--text-primary)' }}>
                          {summaryObj.importantFindings.map((f: string, i: number) => (
                            <li key={i}>• {f}</li>
                          ))}
                        </ul>
                      )}
                    </GlassCard>
                  )}

                  {/* Extracted Results Table */}
                  <GlassCard variant="solid" padding="none" className="overflow-x-auto">
                    <div className="px-5 py-3.5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                      <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                        Extracted Test Results ({extractedResults.length})
                      </h3>
                    </div>
                    {extractedResults.length === 0 ? (
                      <p className="p-5 text-xs" style={{ color: 'var(--text-muted)' }}>
                        No structured test rows were detected in this document.
                      </p>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b text-[10px] font-bold uppercase tracking-wider" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                            <th className="px-4 py-3">Test Name</th>
                            <th className="px-4 py-3">Value</th>
                            <th className="px-4 py-3">Reference Range</th>
                            <th className="px-4 py-3">Flag</th>
                            <th className="px-4 py-3">Confidence</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                          {extractedResults.map((row, idx) => (
                            <tr key={idx}>
                              <td className="px-4 py-3 font-semibold" style={{ color: 'var(--text-primary)' }}>{row.testName}</td>
                              <td className="px-4 py-3 font-bold" style={{ color: 'var(--text-primary)' }}>
                                {row.extractedValue} {row.unit || ''}
                              </td>
                              <td className="px-4 py-3" style={{ color: 'var(--text-secondary)' }}>{row.referenceRange || 'Unavailable'}</td>
                              <td className="px-4 py-3">
                                <StatusBadge
                                  status={row.flag}
                                  type="urgency"
                                  className={row.flag === 'high' || row.flag === 'low' ? '' : ''}
                                />
                              </td>
                              <td className="px-4 py-3 capitalize" style={{ color: 'var(--text-muted)' }}>{row.confidence}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </GlassCard>

                  {/* Simple Explanation & Doctor Questions */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <GlassCard variant="solid" padding="lg" className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                        <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Simple Explanation</h3>
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {activeAnalysis.simpleExplanation}
                      </p>
                    </GlassCard>

                    <GlassCard variant="solid" padding="lg" className="space-y-2">
                      <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Questions for Your Doctor</h3>
                      <ul className="space-y-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {doctorQuestions.map((q, i) => (
                          <li key={i}>{i + 1}. {q}</li>
                        ))}
                      </ul>
                    </GlassCard>
                  </div>

                  {activeAnalysis.doctorNotes && (
                    <GlassCard variant="solid" padding="lg" className="space-y-1.5">
                      <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--status-success)' }}>
                        Clinician Interpretation
                      </div>
                      <p className="text-sm" style={{ color: 'var(--text-primary)' }}>{activeAnalysis.doctorNotes}</p>
                    </GlassCard>
                  )}

                  {/* Limitations */}
                  <div
                    className="rounded-[14px] p-4 border text-xs leading-relaxed"
                    style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                  >
                    <strong>Limitations & Safety Notice:</strong> {activeAnalysis.limitations}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Upload Modal */}
      <GlassModal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload Medical Document" subtitle="PDF, JPG, JPEG, or PNG (max 10 MB)">
        <form onSubmit={handleUpload} className="space-y-4">
          {uploadError && (
            <div
              className="text-xs p-3 rounded-[10px] border"
              style={{ background: 'var(--status-error-bg)', borderColor: 'var(--status-error-border)', color: 'var(--status-error)' }}
            >
              {uploadError}
            </div>
          )}
          <GlassInput
            required
            label="Document Title"
            placeholder="E.g. Annual CBC Blood Panel"
            value={uploadTitle}
            onChange={e => setUploadTitle(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <GlassSelect label="Category" value={uploadCategory} onChange={e => setUploadCategory(e.target.value)}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </GlassSelect>
            <GlassInput label="Report Date" type="date" value={uploadDate} onChange={e => setUploadDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              File (PDF, JPG, PNG)
            </label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              onChange={e => setUploadFile(e.target.files?.[0] || null)}
              className="w-full text-xs"
            />
          </div>
          {uploading && (
            <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-subtle)' }}>
              <div className="h-full transition-all" style={{ width: `${uploadProgress}%`, background: 'var(--primary)' }} />
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <GlassButton type="button" variant="secondary" onClick={() => setUploadOpen(false)}>Cancel</GlassButton>
            <GlassButton type="submit" loading={uploading}>Upload Securely</GlassButton>
          </div>
        </form>
      </GlassModal>

      {/* Preview Modal */}
      <GlassModal open={Boolean(previewData)} onClose={() => setPreviewData(null)} title={previewData?.fileName || 'Document Preview'} maxWidth="2xl">
        {previewData && (
          previewData.mimeType === 'application/pdf' ? (
            <iframe src={previewData.url} title={previewData.fileName} className="w-full h-[65vh] rounded-[12px] border" />
          ) : (
            <img src={previewData.url} alt={previewData.fileName} className="max-w-full max-h-[65vh] mx-auto rounded-[12px]" />
          )
        )}
      </GlassModal>

      {/* Share Modal */}
      <GlassModal open={Boolean(shareRecordId)} onClose={() => setShareRecordId(null)} title="Share Report with Doctor">
        <form onSubmit={handleShare} className="space-y-4">
          <GlassSelect required label="Select Authorized Doctor" value={shareDoctorId} onChange={e => setShareDoctorId(e.target.value)}>
            <option value="">Choose a doctor…</option>
            {doctors.map(d => (
              <option key={d.profile?.id} value={d.profile?.id}>
                {d.name} ({d.profile?.specialisation})
              </option>
            ))}
          </GlassSelect>
          <div className="flex justify-end gap-2">
            <GlassButton type="button" variant="secondary" onClick={() => setShareRecordId(null)}>Cancel</GlassButton>
            <GlassButton type="submit">Share Report</GlassButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
