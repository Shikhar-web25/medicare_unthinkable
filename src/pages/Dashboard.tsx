import React, { useEffect, useMemo, useState } from 'react';
import {
  Brain,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clipboard,
  Clock,
  FileHeart,
  FileText,
  Pill,
  Search,
  Sparkles,
  Stethoscope,
  User,
  Users,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { useTheme } from '../context/ThemeContext.js';
import { AppShell } from '../components/AppShell.js';
import { MiniCalendar } from '../components/ui/MiniCalendar.js';
import { StatusBadge } from '../components/ui/StatusBadge.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { StatCard } from '../components/ui/StatCard.js';
import { GlassCard } from '../components/ui/GlassCard.js';
import { GlassButton } from '../components/ui/GlassButton.js';
import { GlassModal } from '../components/ui/GlassModal.js';
import { GlassInput, GlassTextarea } from '../components/ui/GlassInput.js';
import { AppointmentCard } from '../components/ui/AppointmentCard.js';
import { DoctorCard } from '../components/ui/DoctorCard.js';
import { LoadingSkeleton } from '../components/ui/LoadingState.js';
import { ThemeToggle } from '../components/ui/ThemeToggle.js';
import type { NotificationItem } from '../components/ui/NotificationPanel.js';
import { MyHealthSection } from '../components/MyHealthSection.js';
import { DoctorPatientRecordsPanel } from '../components/DoctorPatientRecordsPanel.js';

// ─── Safe Date Helpers ────────────────────────────────────────────────────────
function getSlotStart(apt: any): string | undefined {
  return apt?.slot_start ?? apt?.slotStart;
}

function normaliseDate(v: any): Date | null {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  let s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s)) {
    s = s.replace(' ', 'T').replace(/(\.\d+)?$/, '') + 'Z';
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

function fmtDate(v: any): string {
  const d = normaliseDate(v);
  return d ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
}

function fmtTime(v: any): string {
  const d = normaliseDate(v);
  return d ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }) : '—';
}

function fmtDateOnly(v: any): string {
  if (!v) return '—';
  const s = String(v).trim().substring(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return fmtDate(v);
  const [year, month, day] = s.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function getGreeting(): string {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function cleanMedName(name: string, dosage?: string): string {
  if (!name) return '';
  if (!dosage) return name;
  const esc = dosage.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return name.replace(new RegExp(`\\s*${esc}\\s*$`, 'i'), '').trim() || name;
}

// ─── Booking Modal ────────────────────────────────────────────────────────────
function BookingModal({
  bookingModal,
  symptoms,
  setSymptoms,
  submitting,
  onConfirm,
  onCancel,
}: {
  bookingModal: { holdId: number; doctorName?: string; specialisation?: string; slotStart?: string } | null;
  symptoms: string;
  setSymptoms: (v: string) => void;
  submitting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <GlassModal
      open={Boolean(bookingModal)}
      onClose={onCancel}
      title="Confirm Your Appointment"
      subtitle="Your slot is reserved for 5 minutes while you complete intake"
      maxWidth="md"
    >
      <div className="space-y-4">
        {bookingModal?.doctorName && (
          <div
            className="rounded-[14px] p-4 border space-y-1"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              {bookingModal.doctorName}
            </div>
            <div className="text-xs" style={{ color: 'var(--primary)' }}>
              {bookingModal.specialisation}
            </div>
            {bookingModal.slotStart && (
              <div className="text-xs pt-1 flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                <Calendar className="w-3.5 h-3.5" style={{ color: 'var(--primary)' }} />
                <span>{fmtDate(bookingModal.slotStart)} at {fmtTime(bookingModal.slotStart)}</span>
              </div>
            )}
          </div>
        )}

        <div
          className="flex items-start gap-2.5 rounded-[14px] p-3.5 border"
          style={{
            background: 'var(--status-info-bg)',
            borderColor: 'var(--status-info-border)',
            color: 'var(--status-info)',
          }}
        >
          <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="text-xs leading-relaxed">
            An AI pre-visit summary will be generated for your doctor based on your symptoms.
          </p>
        </div>

        <GlassTextarea
          id="symptoms-input"
          label="Describe Your Symptoms"
          value={symptoms}
          onChange={e => setSymptoms(e.target.value)}
          placeholder="E.g. Persistent cough and sore throat for 3 days with mild fever…"
          rows={4}
        />

        <div className="flex gap-3 justify-end pt-2">
          <GlassButton id="cancel-booking-btn" variant="secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </GlassButton>
          <GlassButton id="confirm-booking-btn" onClick={onConfirm} loading={submitting}>
            {submitting ? 'Confirming…' : 'Confirm Booking'}
          </GlassButton>
        </div>
      </div>
    </GlassModal>
  );
}

// ─── Appointment Detail & Consultation Modal ──────────────────────────────────
function AppointmentModal({
  apt,
  userRole,
  token,
  consultationForm,
  setConsultationForm,
  onComplete,
  onCancelAppointment,
  onRescheduleAppointment,
  onClose,
}: {
  apt: any;
  userRole: string;
  token: string | null;
  consultationForm: { clinicalNotes: string; prescriptionRaw: string; followUpInstructions: string };
  setConsultationForm: (f: any) => void;
  onComplete: () => Promise<void>;
  onCancelAppointment: (id: number) => Promise<void>;
  onRescheduleAppointment: (id: number, newSlotStart: string) => Promise<void>;
  onClose: () => void;
}) {
  const slotVal = getSlotStart(apt);
  const aiStatus = apt?.symptomForm?.aiStatus;
  const [submitting, setSubmitting] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [rescheduleSlots, setRescheduleSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [rescheduleError, setRescheduleError] = useState('');

  const loadRescheduleSlots = async (dateStr: string) => {
    if (!apt?.doctorId || !token || !dateStr) return;
    setLoadingSlots(true);
    setRescheduleError('');
    try {
      const res = await fetch(`/api/doctors/${apt.doctorId}/available?date=${dateStr}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load slots');
      setRescheduleSlots(Array.isArray(data) ? data : (data.slots || []));
    } catch (e: any) {
      setRescheduleError(e.message || 'Unable to load available slots');
      setRescheduleSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  if (!apt) return null;

  return (
    <GlassModal
      open={Boolean(apt)}
      onClose={onClose}
      title={userRole === 'doctor' ? 'Consultation Workspace' : 'Appointment Details'}
      subtitle={`${fmtDate(slotVal)} · ${fmtTime(slotVal)}`}
      maxWidth="2xl"
    >
      <div className="space-y-5">
        {/* ── DOCTOR VIEW ── */}
        {userRole === 'doctor' && (
          <>
            <div
              className="rounded-[14px] p-4 border flex items-start gap-3"
              style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            >
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0"
                style={{ background: 'var(--primary)' }}
              >
                {apt.patient_name?.charAt(0) ?? 'P'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                    {apt.patient_name ?? 'Patient'}
                  </div>
                  <StatusBadge status={apt.status} />
                </div>
                {apt.symptomForm?.rawSymptoms && (
                  <p className="text-xs mt-1 italic" style={{ color: 'var(--text-secondary)' }}>
                    Reported symptoms: "{apt.symptomForm.rawSymptoms}"
                  </p>
                )}
              </div>
            </div>

            {/* Patient Medical Records & AI Reports Panel */}
            {apt.patientId && (
              <DoctorPatientRecordsPanel patientId={apt.patientId} token={token} />
            )}

            {/* AI Pre-Visit Summary */}
            {aiStatus === 'COMPLETED' ? (
              <div
                className="rounded-[16px] border overflow-hidden"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <div
                  className="flex items-center justify-between px-4 py-2.5 border-b"
                  style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
                >
                  <div className="flex items-center gap-2">
                    <Brain className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>
                      AI Pre-Visit Summary
                    </span>
                  </div>
                  {apt.symptomForm?.urgency && <StatusBadge status={apt.symptomForm.urgency} type="urgency" />}
                </div>
                <div className="p-4 space-y-3">
                  {apt.symptomForm?.chiefComplaint && (
                    <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {apt.symptomForm.chiefComplaint}
                    </p>
                  )}
                  {apt.symptomForm?.suggestedQuestions && (() => {
                    try {
                      const qs = JSON.parse(apt.symptomForm.suggestedQuestions);
                      return (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                            Suggested Clinical Questions
                          </p>
                          <ol className="space-y-1.5">
                            {qs.map((q: string, i: number) => (
                              <li key={i} className="flex items-start gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                                <span
                                  className="w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5"
                                  style={{ background: 'var(--bg-subtle)', color: 'var(--primary)' }}
                                >
                                  {i + 1}
                                </span>
                                <span>{q}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      );
                    } catch {
                      return null;
                    }
                  })()}
                  <p className="text-[11px] italic" style={{ color: 'var(--text-muted)' }}>
                    AI-generated for clinician review. Not a diagnosis.
                  </p>
                </div>
              </div>
            ) : aiStatus === 'UNAVAILABLE' ? (
              <div
                className="flex items-center gap-2 rounded-[12px] p-3.5 border text-xs font-medium"
                style={{
                  background: 'var(--status-error-bg)',
                  borderColor: 'var(--status-error-border)',
                  color: 'var(--status-error)',
                }}
              >
                <XCircle className="w-4 h-4 shrink-0" /> AI pre-visit summary unavailable for this appointment.
              </div>
            ) : (
              <div
                className="flex items-center gap-2 rounded-[12px] p-3.5 border text-xs font-medium"
                style={{
                  background: 'var(--status-warning-bg)',
                  borderColor: 'var(--status-warning-border)',
                  color: 'var(--status-warning)',
                }}
              >
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0" />
                Generating AI pre-visit summary…
              </div>
            )}

            {/* Consultation Form or Completed View */}
            {apt.status === 'scheduled' ? (
              <div
                className="rounded-[16px] border p-4 space-y-4"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center gap-2">
                  <Clipboard className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                  <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                    Clinical Notes & Prescription
                  </span>
                </div>

                <GlassTextarea
                  id="clinical-notes"
                  label="Clinical Notes & Diagnosis *"
                  rows={3}
                  placeholder="Record clinical observations, assessment, and diagnosis…"
                  value={consultationForm.clinicalNotes}
                  onChange={e => setConsultationForm({ ...consultationForm, clinicalNotes: e.target.value })}
                />

                <GlassTextarea
                  id="prescription"
                  label="Prescription (Auto-parses into Medication Reminders)"
                  rows={2}
                  placeholder="E.g. Paracetamol 500mg - Twice daily for 5 days - After food"
                  value={consultationForm.prescriptionRaw}
                  onChange={e => setConsultationForm({ ...consultationForm, prescriptionRaw: e.target.value })}
                />

                <GlassTextarea
                  id="followup-instructions"
                  label="Treatment Plan & Follow-up Instructions"
                  rows={2}
                  placeholder="Rest, hydration, warning signs, next visit…"
                  value={consultationForm.followUpInstructions}
                  onChange={e => setConsultationForm({ ...consultationForm, followUpInstructions: e.target.value })}
                />

                <GlassButton
                  id="complete-consultation-btn"
                  loading={submitting}
                  className="w-full"
                  onClick={async () => {
                    setSubmitting(true);
                    try {
                      await onComplete();
                    } finally {
                      setSubmitting(false);
                    }
                  }}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {submitting ? 'Completing Consultation…' : 'Complete Consultation'}
                </GlassButton>
              </div>
            ) : (
              <div className="space-y-3">
                <div
                  className="flex items-center gap-2 rounded-[12px] p-3.5 border text-sm font-semibold"
                  style={{
                    background: 'var(--status-success-bg)',
                    borderColor: 'var(--status-success-border)',
                    color: 'var(--status-success)',
                  }}
                >
                  <CheckCircle2 className="w-4 h-4" /> Consultation {apt.status}.
                </div>

                {apt.visitNote && (
                  <div
                    className="rounded-[14px] p-4 border space-y-2 text-xs"
                    style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                  >
                    <div>
                      <span className="font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Clinical Notes: </span>
                      <span style={{ color: 'var(--text-primary)' }}>{apt.visitNote.clinicalNotes}</span>
                    </div>
                    {apt.visitNote.prescriptionRaw && (
                      <div>
                        <span className="font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Prescription: </span>
                        <span style={{ color: 'var(--text-primary)' }}>{apt.visitNote.prescriptionRaw}</span>
                      </div>
                    )}
                    {apt.visitNote.followUpInstructions && (
                      <div>
                        <span className="font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Follow-up: </span>
                        <span style={{ color: 'var(--text-primary)' }}>{apt.visitNote.followUpInstructions}</span>
                      </div>
                    )}
                  </div>
                )}

                {apt.medicationReminders && apt.medicationReminders.length > 0 && (
                  <div
                    className="rounded-[14px] p-4 border space-y-2.5"
                    style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="flex items-center gap-2">
                      <Pill className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                      <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>
                        Scheduled Medication Reminders ({apt.medicationReminders.length})
                      </span>
                    </div>
                    <div className="space-y-2">
                      {apt.medicationReminders.map((mr: any) => (
                        <div
                          key={mr.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] border text-xs"
                          style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
                        >
                          <div className="min-w-0">
                            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                              {cleanMedName(mr.medicationName, mr.dosage)}
                            </span>
                            {mr.dosage && <span style={{ color: 'var(--text-secondary)' }}> · {mr.dosage}</span>}
                            <span style={{ color: 'var(--primary)' }}> · {mr.frequency}</span>
                          </div>
                          <StatusBadge status={mr.status} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ── PATIENT VIEW ── */}
        {userRole === 'patient' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                className="rounded-[14px] p-3.5 border"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                  Clinician
                </div>
                <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  {apt.doctor_name ?? '—'}
                </div>
                <div className="text-xs" style={{ color: 'var(--primary)' }}>
                  {apt.specialisation ?? ''}
                </div>
              </div>
              <div
                className="rounded-[14px] p-3.5 border flex items-center justify-between"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                    Status
                  </div>
                  <StatusBadge status={apt.status} />
                </div>
                <Stethoscope className="w-5 h-5" style={{ color: 'var(--text-muted)' }} />
              </div>
            </div>

            {apt.symptomForm?.rawSymptoms && (
              <div
                className="rounded-[14px] p-3.5 border"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                  Submitted Symptoms
                </div>
                <p className="text-sm italic" style={{ color: 'var(--text-secondary)' }}>
                  "{apt.symptomForm.rawSymptoms}"
                </p>
              </div>
            )}

            {apt.status === 'completed' && (
              <div className="space-y-4">
                {apt.visitNote?.aiStatus === 'COMPLETED' && apt.visitNote?.patientSummary ? (
                  <div
                    className="rounded-[16px] p-4 border space-y-2"
                    style={{
                      background: 'var(--status-success-bg)',
                      borderColor: 'var(--status-success-border)',
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4" style={{ color: 'var(--status-success)' }} />
                      <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--status-success)' }}>
                        Your AI Care Summary
                      </span>
                    </div>
                    <div
                      className="text-sm leading-relaxed whitespace-pre-line"
                      style={{ color: 'var(--text-primary)' }}
                      dangerouslySetInnerHTML={{ __html: apt.visitNote.patientSummary }}
                    />
                  </div>
                ) : apt.visitNote?.aiStatus === 'UNAVAILABLE' ? (
                  <div
                    className="flex items-center gap-2 rounded-[12px] p-3.5 border text-sm"
                    style={{
                      background: 'var(--status-error-bg)',
                      borderColor: 'var(--status-error-border)',
                      color: 'var(--status-error)',
                    }}
                  >
                    <XCircle className="w-4 h-4 shrink-0" /> Care summary unavailable. Please contact your doctor.
                  </div>
                ) : (
                  <div
                    className="flex items-center gap-2 rounded-[12px] p-3.5 border text-sm"
                    style={{
                      background: 'var(--status-warning-bg)',
                      borderColor: 'var(--status-warning-border)',
                      color: 'var(--status-warning)',
                    }}
                  >
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0" />
                    Generating your care summary…
                  </div>
                )}

                {apt.medicationReminders && apt.medicationReminders.length > 0 && (
                  <div
                    className="rounded-[16px] p-4 border space-y-2.5"
                    style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="flex items-center gap-2">
                      <Pill className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                      <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>
                        Prescribed Medication Reminders
                      </span>
                    </div>
                    <div className="space-y-2">
                      {apt.medicationReminders.map((mr: any) => (
                        <div
                          key={mr.id}
                          className="p-3 rounded-[12px] border flex items-start justify-between gap-3"
                          style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
                        >
                          <div>
                            <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                              {cleanMedName(mr.medicationName, mr.dosage)}
                            </div>
                            <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                              {mr.dosage && <span>{mr.dosage} · </span>}
                              <span className="font-semibold" style={{ color: 'var(--primary)' }}>{mr.frequency}</span>
                            </div>
                            {mr.instructions && (
                              <div className="text-xs italic mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                {mr.instructions}
                              </div>
                            )}
                          </div>
                          <StatusBadge status={mr.status} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {apt.status === 'scheduled' && (
              <div className="space-y-3">
                <div
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] p-4 border"
                  style={{
                    background: 'var(--status-info-bg)',
                    borderColor: 'var(--status-info-border)',
                  }}
                >
                  <div className="flex items-center gap-2 text-sm font-medium" style={{ color: 'var(--status-info)' }}>
                    <CalendarDays className="w-4 h-4 shrink-0" />
                    <span>Your appointment is scheduled.</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <GlassButton
                      id="reschedule-appointment-btn"
                      variant="secondary"
                      size="sm"
                      disabled={submitting}
                      onClick={() => {
                        const next = !rescheduleOpen;
                        setRescheduleOpen(next);
                        if (next) loadRescheduleSlots(rescheduleDate);
                      }}
                    >
                      {rescheduleOpen ? 'Close' : 'Reschedule'}
                    </GlassButton>
                    <GlassButton
                      id="cancel-appointment-btn"
                      variant="destructive"
                      size="sm"
                      disabled={submitting}
                      onClick={async () => {
                        setSubmitting(true);
                        try {
                          await onCancelAppointment(apt.id);
                        } finally {
                          setSubmitting(false);
                        }
                      }}
                    >
                      Cancel
                    </GlassButton>
                  </div>
                </div>

                {rescheduleOpen && (
                  <div
                    className="rounded-[14px] p-4 border space-y-3"
                    style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <label htmlFor="reschedule-date" className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                        Select New Date
                      </label>
                      <input
                        id="reschedule-date"
                        type="date"
                        min={new Date().toISOString().split('T')[0]}
                        value={rescheduleDate}
                        onChange={e => {
                          setRescheduleDate(e.target.value);
                          loadRescheduleSlots(e.target.value);
                        }}
                        className="rounded-[10px] border px-3 py-1.5 text-xs"
                        style={{
                          background: 'var(--bg-secondary)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>
                    {loadingSlots ? (
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Loading available slots…</p>
                    ) : rescheduleError ? (
                      <p className="text-xs" style={{ color: 'var(--status-error)' }}>{rescheduleError}</p>
                    ) : rescheduleSlots.length === 0 ? (
                      <p className="text-xs italic" style={{ color: 'var(--text-muted)' }}>No available slots for this date.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {rescheduleSlots.map(slot => {
                          const t = new Date(slot);
                          const label = isNaN(t.getTime())
                            ? slot
                            : t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
                          return (
                            <button
                              key={slot}
                              type="button"
                              disabled={submitting}
                              onClick={async () => {
                                setSubmitting(true);
                                try {
                                  await onRescheduleAppointment(apt.id, slot);
                                } finally {
                                  setSubmitting(false);
                                }
                              }}
                              className="px-3 py-1.5 text-xs font-semibold rounded-[10px] border cursor-pointer transition-colors"
                              style={{
                                background: 'var(--bg-subtle)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--primary)',
                              }}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </GlassModal>
  );
}

// ─── Main Dashboard Component ─────────────────────────────────────────────────
export default function Dashboard() {
  const { user, token } = useAuth();
  const { theme } = useTheme();

  const [doctors, setDoctors] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loadingAppts, setLoadingAppts] = useState(true);
  const [loadingDocs, setLoadingDocs] = useState(true);

  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [slotsByDoctor, setSlotsByDoctor] = useState<{
    [docId: number]: { slots: string[]; onLeave: boolean; loading: boolean; error: string | null };
  }>({});
  const [docSearch, setDocSearch] = useState('');
  const [specFilter, setSpecFilter] = useState('All');
  const [aptStatusFilter, setAptStatusFilter] = useState('');

  const [bookingModal, setBookingModal] = useState<{
    holdId: number;
    doctorName?: string;
    specialisation?: string;
    slotStart?: string;
  } | null>(null);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [symptoms, setSymptoms] = useState('');
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const [consultationForm, setConsultationForm] = useState({
    clinicalNotes: '',
    prescriptionRaw: '',
    followUpInstructions: '',
  });
  const [medicationReminders, setMedicationReminders] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('dashboard');

  const [calendarConnected, setCalendarConnected] = useState(false);
  const [loadingCalendar, setLoadingCalendar] = useState(false);

  // ── API Fetchers ────────────────────────────────────────────────────────────
  const fetchCalendarStatus = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/calendar/status', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setCalendarConnected(Boolean(data.connected));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleConnectCalendar = async () => {
    try {
      setLoadingCalendar(true);
      const res = await fetch('/api/calendar/connect', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert(data.error || 'Google Calendar is not configured on the server');
      }
    } catch (e: any) {
      alert(e.message || 'Error connecting to Google Calendar');
    } finally {
      setLoadingCalendar(false);
    }
  };

  const handleDisconnectCalendar = async () => {
    if (!confirm('Are you sure you want to disconnect your Google Calendar?')) return;
    try {
      setLoadingCalendar(true);
      const res = await fetch('/api/calendar/disconnect', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setCalendarConnected(false);
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoadingCalendar(false);
    }
  };

  const fetchAppointments = async () => {
    if (!token) return;
    setLoadingAppts(true);
    try {
      const res = await fetch('/api/appointments', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setAppointments(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingAppts(false);
    }
  };

  const fetchMedicationReminders = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/medications/reminders', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setMedicationReminders(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error('Error fetching medication reminders:', e);
    }
  };

  const fetchAvailability = async (date: string, docList: any[] = doctors) => {
    if (!date || !token || !docList || docList.length === 0) return;
    setSlotsByDoctor(prev => {
      const next = { ...prev };
      docList.forEach(d => {
        const id = d.profile?.id;
        if (id) next[id] = { slots: next[id]?.slots || [], onLeave: false, loading: true, error: null };
      });
      return next;
    });
    await Promise.all(docList.map(async doc => {
      const docId = doc.profile?.id;
      if (!docId) return;
      try {
        const res = await fetch(`/api/doctors/${docId}/available?date=${date}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          setSlotsByDoctor(prev => ({
            ...prev,
            [docId]: { slots: [], onLeave: false, loading: false, error: 'Unable to load slots. Please try again.' },
          }));
          return;
        }
        const isOnLeave = res.headers.get('x-doctor-on-leave') === 'true';
        const data = await res.json();
        const slots = Array.isArray(data) ? data : (data.slots || []);
        const onLeave = isOnLeave || Boolean(data.onLeave);
        setSlotsByDoctor(prev => ({
          ...prev,
          [docId]: { slots, onLeave, loading: false, error: null },
        }));
      } catch {
        setSlotsByDoctor(prev => ({
          ...prev,
          [docId]: { slots: [], onLeave: false, loading: false, error: 'Unable to load slots. Please try again.' },
        }));
      }
    }));
  };

  const openAppointment = async (aptRow: any) => {
    try {
      const res = await fetch(`/api/appointments/${aptRow.id}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setSelectedAppointment({
        ...data,
        doctor_name: aptRow.doctor_name ?? data.doctor_name,
        specialisation: aptRow.specialisation ?? data.specialisation,
        patient_name: aptRow.patient_name ?? data.patient_name,
      });
      if (data.status !== 'completed') {
        setConsultationForm({ clinicalNotes: '', prescriptionRaw: '', followUpInstructions: '' });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const completeConsultation = async () => {
    const res = await fetch(`/api/appointments/${selectedAppointment.id}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(consultationForm),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      alert(errData?.error || 'Failed to complete consultation');
      return;
    }
    alert('Consultation completed successfully!');
    setSelectedAppointment(null);
    fetchAppointments();
    fetchMedicationReminders();
  };

  const cancelAppointment = async (appointmentId: number) => {
    const res = await fetch(`/api/appointments/${appointmentId}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(data.error || 'Failed to cancel appointment');
      return;
    }
    alert('Appointment cancelled successfully.');
    setSelectedAppointment(null);
    fetchAppointments();
    fetchAvailability(selectedDate, doctors);
  };

  const rescheduleAppointment = async (appointmentId: number, newSlotStart: string) => {
    const res = await fetch(`/api/appointments/${appointmentId}/reschedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ newSlotStart }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(data.error || 'Failed to reschedule appointment');
      return;
    }
    alert('Appointment rescheduled successfully!');
    setSelectedAppointment(null);
    fetchAppointments();
    fetchAvailability(selectedDate, doctors);
  };

  const startBooking = async (doctorId: number, slotStart: string) => {
    try {
      const res = await fetch('/api/appointments/hold', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ doctorId, slotStart }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409) {
          alert('This slot was just taken. Please choose another.');
          fetchAvailability(selectedDate, doctors);
          return;
        }
        throw new Error(data.error);
      }
      const docObj = doctors.find(d => d.profile?.id === doctorId);
      setSymptoms('');
      setBookingModal({
        holdId: data.hold.id,
        doctorName: docObj?.name,
        specialisation: docObj?.profile?.specialisation,
        slotStart,
      });
    } catch (e: any) {
      alert(e.message);
    }
  };

  const confirmBooking = async () => {
    if (!bookingModal) return;
    setBookingSubmitting(true);
    try {
      const res = await fetch('/api/appointments/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ holdId: bookingModal.holdId, rawSymptoms: symptoms || 'None provided' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      alert('Appointment booked successfully!');
      setBookingModal(null);
      fetchAppointments();
      fetchAvailability(selectedDate, doctors);
    } catch (e: any) {
      alert(e.message);
      setBookingModal(null);
      fetchAvailability(selectedDate, doctors);
    } finally {
      setBookingSubmitting(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('calendar') === 'connected') {
      window.history.replaceState({}, document.title, window.location.pathname);
      fetchCalendarStatus();
    } else if (params.get('calendar_error')) {
      alert(`Google Calendar connection error: ${params.get('calendar_error')}`);
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    if (user?.role === 'patient') {
      setLoadingDocs(true);
      fetch('/api/doctors', { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json())
        .then(data => {
          const activeDocs = Array.isArray(data) ? data.filter((d: any) => d.profile?.isActive) : [];
          setDoctors(activeDocs);
          if (activeDocs.length > 0) fetchAvailability(selectedDate, activeDocs);
        })
        .catch(console.error)
        .finally(() => setLoadingDocs(false));
      fetchAppointments();
      fetchMedicationReminders();
      fetchCalendarStatus();
    } else if (user?.role === 'doctor') {
      fetchAppointments();
      fetchMedicationReminders();
      fetchCalendarStatus();
    }
  }, [user, token]);

  // ── Derived Metrics ─────────────────────────────────────────────────────────
  const upcomingApts = useMemo(() => appointments.filter(a => a.status === 'scheduled'), [appointments]);
  const completedApts = useMemo(() => appointments.filter(a => a.status === 'completed'), [appointments]);
  const activeMeds = useMemo(() => medicationReminders.filter(r => r.status === 'ACTIVE'), [medicationReminders]);

  const todayAptsCount = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return appointments.filter(a => {
      const d = normaliseDate(getSlotStart(a));
      return d && d.toISOString().split('T')[0] === today;
    }).length;
  }, [appointments]);

  const uniquePatients = useMemo(() => {
    const map = new Map<number, { id: number; name: string; visits: number; lastVisit: any }>();
    for (const apt of appointments) {
      const pid = apt.patient_id ?? apt.patientId;
      if (!pid) continue;
      const existing = map.get(pid);
      if (!existing) {
        map.set(pid, { id: pid, name: apt.patient_name ?? `Patient #${pid}`, visits: 1, lastVisit: getSlotStart(apt) });
      } else {
        existing.visits += 1;
      }
    }
    return Array.from(map.values());
  }, [appointments]);

  const specialisations = useMemo(() => {
    const set = new Set<string>(['All']);
    doctors.forEach(d => {
      if (d.profile?.specialisation) set.add(d.profile.specialisation);
    });
    return Array.from(set);
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    return doctors.filter(d => {
      const matchesSpec = specFilter === 'All' || d.profile?.specialisation === specFilter;
      const q = docSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        d.name?.toLowerCase().includes(q) ||
        d.profile?.specialisation?.toLowerCase().includes(q);
      return matchesSpec && matchesSearch;
    });
  }, [doctors, specFilter, docSearch]);

  const filteredAppointments = useMemo(() => {
    if (!aptStatusFilter) return appointments;
    return appointments.filter(a => a.status === aptStatusFilter);
  }, [appointments, aptStatusFilter]);

  const notifications = useMemo<NotificationItem[]>(() => {
    const list: NotificationItem[] = [];
    upcomingApts.slice(0, 5).forEach(a => {
      const slot = getSlotStart(a);
      list.push({
        id: `apt-${a.id}-${slot}`,
        title: user?.role === 'doctor' ? `Upcoming: ${a.patient_name ?? 'Patient'}` : `Upcoming: ${a.doctor_name ?? 'Doctor'}`,
        message: `${fmtDate(slot)} at ${fmtTime(slot)}`,
        time: 'Scheduled',
        category: 'appointment',
      });
    });
    activeMeds.slice(0, 5).forEach(m => {
      list.push({
        id: `med-${m.id}`,
        title: `Medication: ${cleanMedName(m.medicationName, m.dosage)}`,
        message: `${m.frequency}${m.instructions ? ` · ${m.instructions}` : ''}`,
        time: m.reminderTime || 'Active',
        category: 'medication',
      });
    });
    return list;
  }, [upcomingApts, activeMeds, user?.role]);

  const todayDisplay = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const nextUpcoming = useMemo(() => {
    return [...upcomingApts].sort(
      (a, b) => new Date(getSlotStart(a) ?? 0).getTime() - new Date(getSlotStart(b) ?? 0).getTime()
    )[0];
  }, [upcomingApts]);

  const pageTitleMap: Record<string, string> = {
    dashboard: user?.role === 'doctor' ? 'Clinician Dashboard' : 'Patient Dashboard',
    appointments: user?.role === 'doctor' ? 'Patient Schedule' : 'My Appointments',
    book: 'Book an Appointment',
    medications: 'Medications & Prescriptions',
    records: 'Health Records & AI Summaries',
    patients: 'Patient Directory',
    profile: 'Profile & Calendar Sync',
  };

  return (
    <>
      <BookingModal
        bookingModal={bookingModal}
        symptoms={symptoms}
        setSymptoms={setSymptoms}
        submitting={bookingSubmitting}
        onConfirm={confirmBooking}
        onCancel={() => {
          setBookingModal(null);
          alert('Booking cancelled.');
        }}
      />

      <AppointmentModal
        apt={selectedAppointment}
        userRole={user?.role ?? ''}
        token={token}
        consultationForm={consultationForm}
        setConsultationForm={setConsultationForm}
        onComplete={completeConsultation}
        onCancelAppointment={cancelAppointment}
        onRescheduleAppointment={rescheduleAppointment}
        onClose={() => setSelectedAppointment(null)}
      />

      <AppShell
        activeTab={activeTab}
        onTabChange={setActiveTab}
        pageTitle={pageTitleMap[activeTab] || 'MediFlow Workspace'}
        notifications={notifications}
        rightPanel={
          user?.role === 'patient' ? (
            <div className="space-y-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>
                  Select Date
                </p>
                <GlassCard variant="solid" padding="sm">
                  <MiniCalendar
                    value={selectedDate}
                    onChange={date => {
                      setSelectedDate(date);
                      fetchAvailability(date, doctors);
                    }}
                    minDate={new Date().toISOString().split('T')[0]}
                  />
                </GlassCard>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
                  Google Calendar
                </p>
                <GlassCard variant="solid" padding="sm" className="space-y-2.5">
                  {calendarConnected ? (
                    <>
                      <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--status-success)' }}>
                        <span className="w-2 h-2 rounded-full" style={{ background: 'var(--status-success)' }} />
                        Calendar Connected
                      </div>
                      <GlassButton
                        variant="destructive"
                        size="sm"
                        className="w-full"
                        onClick={handleDisconnectCalendar}
                        loading={loadingCalendar}
                      >
                        Disconnect Calendar
                      </GlassButton>
                    </>
                  ) : (
                    <>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        Sync appointments directly with Google Calendar.
                      </p>
                      <GlassButton
                        size="sm"
                        className="w-full"
                        onClick={handleConnectCalendar}
                        loading={loadingCalendar}
                      >
                        <Calendar className="w-3.5 h-3.5" /> Connect Google Calendar
                      </GlassButton>
                    </>
                  )}
                </GlassCard>
              </div>

              {nextUpcoming && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
                    Next Appointment
                  </p>
                  <GlassCard variant="solid" padding="sm" className="space-y-1.5">
                    <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                      {nextUpcoming.doctor_name ?? '—'}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--primary)' }}>
                      {nextUpcoming.specialisation ?? ''}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs pt-1" style={{ color: 'var(--text-secondary)' }}>
                      <Calendar className="w-3.5 h-3.5" style={{ color: 'var(--primary)' }} />
                      {fmtDate(getSlotStart(nextUpcoming))}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      <Clock className="w-3.5 h-3.5" style={{ color: 'var(--primary)' }} />
                      {fmtTime(getSlotStart(nextUpcoming))}
                    </div>
                  </GlassCard>
                </div>
              )}
            </div>
          ) : user?.role === 'doctor' ? (
            <div className="space-y-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
                  Google Calendar
                </p>
                <GlassCard variant="solid" padding="sm" className="space-y-2.5">
                  {calendarConnected ? (
                    <>
                      <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--status-success)' }}>
                        <span className="w-2 h-2 rounded-full" style={{ background: 'var(--status-success)' }} />
                        Calendar Connected
                      </div>
                      <GlassButton
                        variant="destructive"
                        size="sm"
                        className="w-full"
                        onClick={handleDisconnectCalendar}
                        loading={loadingCalendar}
                      >
                        Disconnect Calendar
                      </GlassButton>
                    </>
                  ) : (
                    <>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        Sync consultations to your Google Calendar.
                      </p>
                      <GlassButton
                        size="sm"
                        className="w-full"
                        onClick={handleConnectCalendar}
                        loading={loadingCalendar}
                      >
                        <Calendar className="w-3.5 h-3.5" /> Connect Google Calendar
                      </GlassButton>
                    </>
                  )}
                </GlassCard>
              </div>
            </div>
          ) : undefined
        }
      >
        <div className="max-w-5xl space-y-6">
          {/* ── PATIENT WORKSPACE ─────────────────────────────────────────── */}
          {user?.role === 'patient' && (
            <>
              {activeTab === 'dashboard' && (
                <>
                  {/* Welcome Banner */}
                  <GlassCard padding="lg" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                        {getGreeting()}, {user.name.split(' ')[0]}
                      </h1>
                      <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                        {todayDisplay}
                      </p>
                    </div>
                    <GlassButton onClick={() => setActiveTab('book')}>
                      <CalendarDays className="w-4 h-4" /> Book Appointment
                    </GlassButton>
                  </GlassCard>

                  {/* Stats */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard label="Upcoming Visits" value={upcomingApts.length} icon={<CalendarDays className="w-5 h-5" />} accent="blue" />
                    <StatCard label="Completed Visits" value={completedApts.length} icon={<CheckCircle2 className="w-5 h-5" />} accent="mint" />
                    <StatCard label="Active Medications" value={activeMeds.length} icon={<Pill className="w-5 h-5" />} accent="teal" />
                    <StatCard label="Total Appointments" value={appointments.length} icon={<FileHeart className="w-5 h-5" />} accent="amber" />
                  </div>

                  {/* Active Medication Reminders Preview */}
                  {medicationReminders.length > 0 && (
                    <section className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                          Medication Reminders
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab('medications')}
                          className="text-xs font-semibold cursor-pointer"
                          style={{ color: 'var(--primary)' }}
                        >
                          View all →
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {medicationReminders.slice(0, 4).map(rem => (
                          <GlassCard key={rem.id} padding="sm" className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                                {cleanMedName(rem.medicationName, rem.dosage)}
                              </div>
                              <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                                {rem.dosage && <span>{rem.dosage} · </span>}
                                <span className="font-semibold" style={{ color: 'var(--primary)' }}>{rem.frequency}</span>
                              </div>
                              <div className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                                {fmtDateOnly(rem.startDate)} – {fmtDateOnly(rem.endDate)}
                              </div>
                            </div>
                            <StatusBadge status={rem.status} />
                          </GlassCard>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* My Appointments */}
                  <section className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                        Recent Appointments
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('appointments')}
                        className="text-xs font-semibold cursor-pointer"
                        style={{ color: 'var(--primary)' }}
                      >
                        View all →
                      </button>
                    </div>
                    {loadingAppts ? (
                      <LoadingSkeleton rows={2} />
                    ) : appointments.length === 0 ? (
                      <EmptyState
                        icon={<CalendarDays className="w-6 h-6" />}
                        title="No appointments yet"
                        description="Book your first consultation with an available specialist."
                        action={<GlassButton onClick={() => setActiveTab('book')}>Find a Doctor</GlassButton>}
                      />
                    ) : (
                      <div className="space-y-2.5">
                        {appointments.slice(0, 5).map(apt => (
                          <AppointmentCard
                            key={apt.id}
                            apt={apt}
                            role="patient"
                            timeLabel={fmtTime(getSlotStart(apt))}
                            dateLabel={fmtDate(getSlotStart(apt))}
                            onClick={() => openAppointment(apt)}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                </>
              )}

              {activeTab === 'appointments' && (
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>My Appointments</h1>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        Click any appointment to view summaries, reschedule, or cancel
                      </p>
                    </div>
                    <select
                      value={aptStatusFilter}
                      onChange={e => setAptStatusFilter(e.target.value)}
                      className="rounded-[12px] border px-3 py-2 text-xs font-semibold"
                      style={{
                        background: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <option value="">All Statuses</option>
                      <option value="scheduled">Scheduled</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>

                  {loadingAppts ? (
                    <LoadingSkeleton rows={3} />
                  ) : filteredAppointments.length === 0 ? (
                    <EmptyState
                      icon={<CalendarDays className="w-6 h-6" />}
                      title="No appointments found"
                      description="Try clearing your filter or book a new appointment."
                      action={<GlassButton onClick={() => setActiveTab('book')}>Book Appointment</GlassButton>}
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {filteredAppointments.map(apt => (
                        <AppointmentCard
                          key={apt.id}
                          apt={apt}
                          role="patient"
                          timeLabel={fmtTime(getSlotStart(apt))}
                          dateLabel={fmtDate(getSlotStart(apt))}
                          onClick={() => openAppointment(apt)}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}

              {activeTab === 'book' && (
                <section className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                      <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Find a Doctor</h1>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        Showing available slots for {selectedDate}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="date"
                        min={new Date().toISOString().split('T')[0]}
                        value={selectedDate}
                        onChange={e => {
                          setSelectedDate(e.target.value);
                          fetchAvailability(e.target.value, doctors);
                        }}
                        className="rounded-[12px] border px-3 py-2 text-xs font-semibold"
                        style={{
                          background: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Search & Specialty Filter */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="sm:w-72">
                      <GlassInput
                        placeholder="Search doctor or specialty…"
                        value={docSearch}
                        onChange={e => setDocSearch(e.target.value)}
                        icon={<Search className="w-4 h-4" />}
                      />
                    </div>
                    <div className="flex flex-wrap gap-2 items-center">
                      {specialisations.map(spec => (
                        <button
                          key={spec}
                          type="button"
                          onClick={() => setSpecFilter(spec)}
                          className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer"
                          style={
                            specFilter === spec
                              ? { background: 'var(--primary)', borderColor: 'var(--primary)', color: '#FFFFFF' }
                              : { background: 'var(--glass-bg)', borderColor: 'var(--glass-border)', color: 'var(--text-secondary)' }
                          }
                        >
                          {spec}
                        </button>
                      ))}
                    </div>
                  </div>

                  {loadingDocs ? (
                    <LoadingSkeleton rows={3} />
                  ) : filteredDoctors.length === 0 ? (
                    <EmptyState
                      icon={<Stethoscope className="w-6 h-6" />}
                      title="No matching doctors"
                      description="Try adjusting your search or specialty filter."
                    />
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredDoctors.map(doc => (
                        <DoctorCard
                          key={doc.id}
                          doc={doc}
                          availability={slotsByDoctor[doc.profile.id]}
                          onBook={startBooking}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}

              {activeTab === 'medications' && (
                <section className="space-y-4">
                  <div>
                    <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                      Medications & Reminders
                    </h1>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      Prescriptions parsed from completed consultations
                    </p>
                  </div>
                  {medicationReminders.length === 0 ? (
                    <EmptyState
                      icon={<Pill className="w-6 h-6" />}
                      title="No medication reminders"
                      description="Medication schedules will appear here after a doctor prescribes treatment."
                    />
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {medicationReminders.map(rem => (
                        <GlassCard key={rem.id} padding="md" className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                                {cleanMedName(rem.medicationName, rem.dosage)}
                              </div>
                              <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                                {rem.dosage && <span>{rem.dosage} · </span>}
                                <span className="font-semibold" style={{ color: 'var(--primary)' }}>{rem.frequency}</span>
                              </div>
                            </div>
                            <StatusBadge status={rem.status} />
                          </div>
                          {rem.instructions && (
                            <p className="text-xs italic" style={{ color: 'var(--text-secondary)' }}>
                              {rem.instructions}
                            </p>
                          )}
                          <div className="text-[11px] pt-1 flex items-center justify-between" style={{ color: 'var(--text-muted)' }}>
                            <span>{fmtDateOnly(rem.startDate)} – {fmtDateOnly(rem.endDate)}</span>
                            {rem.reminderTime && <span>Times: {rem.reminderTime}</span>}
                          </div>
                        </GlassCard>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {activeTab === 'records' && (
                <MyHealthSection token={token} doctors={doctors} />
              )}
            </>
          )}

          {/* ── DOCTOR WORKSPACE ──────────────────────────────────────────── */}
          {user?.role === 'doctor' && (
            <>
              {activeTab === 'dashboard' && (
                <>
                  <GlassCard padding="lg" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                        {getGreeting()}, {user.name}
                      </h1>
                      <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                        {todayDisplay}
                      </p>
                    </div>
                    <GlassButton onClick={() => setActiveTab('appointments')}>
                      <CalendarDays className="w-4 h-4" /> View Full Schedule
                    </GlassButton>
                  </GlassCard>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard label="Today's Appointments" value={todayAptsCount} icon={<Clock className="w-5 h-5" />} accent="teal" />
                    <StatCard label="Upcoming Visits" value={upcomingApts.length} icon={<CalendarDays className="w-5 h-5" />} accent="blue" />
                    <StatCard label="Completed" value={completedApts.length} icon={<CheckCircle2 className="w-5 h-5" />} accent="mint" />
                    <StatCard label="Total Patients" value={uniquePatients.length} icon={<Users className="w-5 h-5" />} accent="amber" />
                  </div>

                  <section className="space-y-3">
                    <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                      Patient Schedule
                    </h2>
                    {loadingAppts ? (
                      <LoadingSkeleton rows={3} />
                    ) : appointments.length === 0 ? (
                      <EmptyState
                        icon={<CalendarDays className="w-6 h-6" />}
                        title="No appointments scheduled"
                        description="Booked patient consultations will appear here."
                      />
                    ) : (
                      <div className="space-y-2.5">
                        {appointments.map(apt => (
                          <AppointmentCard
                            key={apt.id}
                            apt={apt}
                            role="doctor"
                            timeLabel={fmtTime(getSlotStart(apt))}
                            dateLabel={fmtDate(getSlotStart(apt))}
                            onClick={() => openAppointment(apt)}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                </>
              )}

              {activeTab === 'appointments' && (
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>All Consultations</h1>
                    <select
                      value={aptStatusFilter}
                      onChange={e => setAptStatusFilter(e.target.value)}
                      className="rounded-[12px] border px-3 py-2 text-xs font-semibold"
                      style={{
                        background: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <option value="">All Statuses</option>
                      <option value="scheduled">Scheduled</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                  {filteredAppointments.length === 0 ? (
                    <EmptyState icon={<CalendarDays className="w-6 h-6" />} title="No appointments found" />
                  ) : (
                    <div className="space-y-2.5">
                      {filteredAppointments.map(apt => (
                        <AppointmentCard
                          key={apt.id}
                          apt={apt}
                          role="doctor"
                          timeLabel={fmtTime(getSlotStart(apt))}
                          dateLabel={fmtDate(getSlotStart(apt))}
                          onClick={() => openAppointment(apt)}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}

              {activeTab === 'patients' && (
                <section className="space-y-4">
                  <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Patient Directory</h1>
                  {uniquePatients.length === 0 ? (
                    <EmptyState icon={<Users className="w-6 h-6" />} title="No patients yet" />
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {uniquePatients.map(p => (
                        <GlassCard key={p.id} padding="md" className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white"
                              style={{ background: 'var(--primary)' }}
                            >
                              {p.name.charAt(0)}
                            </div>
                            <div>
                              <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{p.name}</div>
                              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                {p.visits} visit{p.visits !== 1 ? 's' : ''} · Last: {fmtDate(p.lastVisit)}
                              </div>
                            </div>
                          </div>
                        </GlassCard>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </>
          )}

          {/* ── PROFILE & PREFERENCES TAB (SHARED) ────────────────────────── */}
          {activeTab === 'profile' && (
            <section className="space-y-5 max-w-2xl">
              <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Profile & Preferences</h1>

              <GlassCard padding="lg" className="space-y-4">
                <div className="flex items-center gap-4">
                  <div
                    className="w-14 h-14 rounded-[16px] flex items-center justify-center text-xl font-bold text-white"
                    style={{ background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)' }}
                  >
                    {user?.name?.charAt(0)?.toUpperCase() ?? 'U'}
                  </div>
                  <div>
                    <div className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{user?.name}</div>
                    <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>{user?.email}</div>
                    <span
                      className="inline-block mt-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border"
                      style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--primary)' }}
                    >
                      {user?.role}
                    </span>
                  </div>
                </div>
              </GlassCard>

              <GlassCard padding="lg" className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Appearance Theme</div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Currently using {theme === 'dark' ? 'Dark' : 'Light'} mode (saved automatically)
                  </div>
                </div>
                <ThemeToggle />
              </GlassCard>

              <GlassCard padding="lg" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Google Calendar Integration</div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {calendarConnected
                      ? 'Your Google Calendar is connected and syncing appointments.'
                      : 'Connect your Google account to sync appointments automatically.'}
                  </div>
                </div>
                {calendarConnected ? (
                  <GlassButton variant="destructive" size="sm" onClick={handleDisconnectCalendar} loading={loadingCalendar}>
                    Disconnect
                  </GlassButton>
                ) : (
                  <GlassButton size="sm" onClick={handleConnectCalendar} loading={loadingCalendar}>
                    <Calendar className="w-3.5 h-3.5" /> Connect Calendar
                  </GlassButton>
                )}
              </GlassCard>
            </section>
          )}
        </div>
      </AppShell>
    </>
  );
}
