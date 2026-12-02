import React, { useEffect, useState } from 'react';
import { Brain, CheckCircle2, FileText, Pill, ShieldAlert } from 'lucide-react';
import { GlassButton } from './ui/GlassButton.js';
import { GlassTextarea } from './ui/GlassInput.js';
import { StatusBadge } from './ui/StatusBadge.js';

export function DoctorPatientRecordsPanel({
  patientId,
  token,
}: {
  patientId: number;
  token: string | null;
}) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notesByRecord, setNotesByRecord] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const loadHistory = async () => {
    if (!patientId || !token) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/doctor/patients/${patientId}/medical-history`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load patient records');
      setData(json);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [patientId, token]);

  const handleReview = async (recordId: number) => {
    setSavingId(recordId);
    try {
      const res = await fetch(`/api/doctor/medical-records/${recordId}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ doctorNotes: notesByRecord[recordId] || '' }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Review failed');
      await loadHistory();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Loading patient medical records…</p>;
  }
  if (error) {
    return <p className="text-xs" style={{ color: 'var(--status-error)' }}>{error}</p>;
  }
  if (!data) return null;

  return (
    <div
      className="rounded-[16px] border p-4 space-y-4"
      style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
    >
      <div className="flex items-center gap-2">
        <FileText className="w-4 h-4" style={{ color: 'var(--primary)' }} />
        <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
          Patient Medical Records & History
        </h3>
      </div>

      {/* Health Profile + Allergies + Conditions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-3 rounded-[12px] border" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
          <div className="font-bold uppercase text-[10px]" style={{ color: 'var(--text-muted)' }}>Profile</div>
          <div className="mt-1" style={{ color: 'var(--text-primary)' }}>
            Blood: {data.profile?.bloodGroup || '—'} · DOB: {data.profile?.dateOfBirth || '—'}
          </div>
          {data.profile?.currentMedications && (
            <div className="mt-1" style={{ color: 'var(--text-secondary)' }}>
              Meds: {data.profile.currentMedications}
            </div>
          )}
        </div>

        <div className="p-3 rounded-[12px] border" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
          <div className="font-bold uppercase text-[10px]" style={{ color: 'var(--text-muted)' }}>
            Allergies ({data.allergies?.length || 0})
          </div>
          <div className="mt-1 space-y-0.5" style={{ color: 'var(--text-primary)' }}>
            {data.allergies?.length ? data.allergies.map((a: any) => (
              <div key={a.id}>• {a.allergen} ({a.severity})</div>
            )) : 'None reported'}
          </div>
        </div>

        <div className="p-3 rounded-[12px] border" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
          <div className="font-bold uppercase text-[10px]" style={{ color: 'var(--text-muted)' }}>
            Conditions ({data.conditions?.length || 0})
          </div>
          <div className="mt-1 space-y-0.5" style={{ color: 'var(--text-primary)' }}>
            {data.conditions?.length ? data.conditions.map((c: any) => (
              <div key={c.id}>• {c.conditionName} ({c.status})</div>
            )) : 'None reported'}
          </div>
        </div>
      </div>

      {/* Uploaded Lab Reports & AI Analyses */}
      {data.records?.length > 0 && (
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Uploaded Lab Reports ({data.records.length})
          </div>
          {data.records.map((rec: any) => (
            <div
              key={rec.id}
              className="p-3.5 rounded-[12px] border space-y-2.5 text-xs"
              style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold" style={{ color: 'var(--text-primary)' }}>{rec.title}</span>
                  <span style={{ color: 'var(--text-muted)' }}> · {rec.category}</span>
                </div>
                {rec.analysis && <StatusBadge status={rec.analysis.status} />}
              </div>

              {rec.analysis?.status === 'COMPLETED' && (
                <div className="space-y-2 pt-1">
                  {rec.analysis.criticalAlert && (
                    <div className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--status-error)' }}>
                      <ShieldAlert className="w-3.5 h-3.5" /> Critical flag raised in report
                    </div>
                  )}
                  <div className="flex items-start gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                    <Brain className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--primary)' }} />
                    <span>{rec.analysis.simpleExplanation}</span>
                  </div>

                  {rec.analysis.reviewedAt ? (
                    <div className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--status-success)' }}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Reviewed {rec.analysis.doctorNotes ? `· Note: ${rec.analysis.doctorNotes}` : ''}
                    </div>
                  ) : (
                    <div className="space-y-2 pt-1">
                      <GlassTextarea
                        rows={2}
                        placeholder="Add separate clinician interpretation (does not overwrite AI output)…"
                        value={notesByRecord[rec.id] || ''}
                        onChange={e => setNotesByRecord({ ...notesByRecord, [rec.id]: e.target.value })}
                      />
                      <GlassButton size="sm" loading={savingId === rec.id} onClick={() => handleReview(rec.id)}>
                        Mark AI Report Reviewed
                      </GlassButton>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Active Medications */}
      {data.medications?.length > 0 && (
        <div className="text-xs space-y-1">
          <div className="font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
            <Pill className="w-3.5 h-3.5" /> Active & Past Prescriptions ({data.medications.length})
          </div>
          {data.medications.slice(0, 4).map((m: any) => (
            <div key={m.id} style={{ color: 'var(--text-secondary)' }}>
              • {m.medicationName} {m.dosage || ''} ({m.frequency}) — {m.status}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
