import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CalendarOff,
  CheckCircle2,
  ClipboardList,
  Clock,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { useTheme } from '../context/ThemeContext.js';
import { AppShell } from '../components/AppShell.js';
import { StatusBadge } from '../components/ui/StatusBadge.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { StatCard } from '../components/ui/StatCard.js';
import { GlassCard } from '../components/ui/GlassCard.js';
import { GlassButton } from '../components/ui/GlassButton.js';
import { GlassInput, GlassSelect } from '../components/ui/GlassInput.js';
import { ThemeToggle } from '../components/ui/ThemeToggle.js';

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

export default function AdminDashboard() {
  const { user, token } = useAuth();
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState<'doctors' | 'leaves' | 'appointments' | 'profile'>('doctors');

  const [doctors, setDoctors] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);

  const [showDocForm, setShowDocForm] = useState(false);
  const [docForm, setDocForm] = useState({
    name: '',
    email: '',
    password: '',
    specialisation: '',
    workingHoursStart: '09:00',
    workingHoursEnd: '17:00',
    slotDurationMinutes: 30,
  });
  const [docSearch, setDocSearch] = useState('');
  const [error, setError] = useState('');

  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ doctorId: '', date: '', reason: '' });
  const [leaveConflict, setLeaveConflict] = useState<any>(null);

  const [statusFilter, setStatusFilter] = useState('');
  const [aptSearch, setAptSearch] = useState('');

  useEffect(() => {
    loadDoctors();
    loadLeaves();
    loadAppointments();
  }, []);

  const loadDoctors = async () => {
    try {
      const res = await fetch('/api/admin/doctors', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setDoctors(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    }
  };

  const loadLeaves = async () => {
    try {
      const res = await fetch('/api/admin/leaves', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setLeaves(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    }
  };

  const loadAppointments = async () => {
    try {
      const res = await fetch('/api/admin/appointments', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setAppointments(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/admin/doctors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(docForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setShowDocForm(false);
      setDocForm({
        name: '',
        email: '',
        password: '',
        specialisation: '',
        workingHoursStart: '09:00',
        workingHoursEnd: '17:00',
        slotDurationMinutes: 30,
      });
      loadDoctors();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const toggleDoctorActive = async (doc: any) => {
    try {
      const res = await fetch(`/api/admin/doctors/${doc.profile.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...doc.profile, isActive: !doc.profile.isActive }),
      });
      if (res.ok) loadDoctors();
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateLeave = async (e: React.FormEvent, confirm = false) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/admin/leaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...leaveForm, doctorId: Number(leaveForm.doctorId), confirm }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409) {
          setLeaveConflict(data);
          return;
        }
        throw new Error(data.error);
      }
      setShowLeaveForm(false);
      setLeaveConflict(null);
      setLeaveForm({ doctorId: '', date: '', reason: '' });
      loadLeaves();
      loadAppointments();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const filteredDoctors = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    if (!q) return doctors;
    return doctors.filter(
      d =>
        d.name?.toLowerCase().includes(q) ||
        d.email?.toLowerCase().includes(q) ||
        d.profile?.specialisation?.toLowerCase().includes(q)
    );
  }, [doctors, docSearch]);

  const filteredAppointments = useMemo(() => {
    const q = aptSearch.trim().toLowerCase();
    return appointments.filter(a => {
      if (statusFilter && a.status !== statusFilter) return false;
      if (q) {
        return (
          a.patientName?.toLowerCase().includes(q) ||
          a.doctorName?.toLowerCase().includes(q) ||
          a.doctorSpecialisation?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [appointments, statusFilter, aptSearch]);

  const activeDoctors = doctors.filter(d => d.profile?.isActive).length;
  const scheduledApts = appointments.filter(a => a.status === 'scheduled').length;
  const completedApts = appointments.filter(a => a.status === 'completed').length;
  const cancelledApts = appointments.filter(a => a.status === 'cancelled').length;
  const totalApts = Math.max(appointments.length, 1);

  const uniquePatientCount = useMemo(() => {
    return new Set(appointments.map(a => a.patientName).filter(Boolean)).size;
  }, [appointments]);

  const titleMap: Record<string, string> = {
    doctors: 'Doctor Directory & Management',
    leaves: 'Physician Leave Management',
    appointments: 'System Appointments & Analytics',
    profile: 'Admin Settings',
  };

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={t => setActiveTab(t as any)}
      pageTitle={titleMap[activeTab]}
      rightPanel={
        <div className="space-y-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>
              System Overview
            </p>
            <GlassCard variant="solid" padding="sm" className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {[
                { label: 'Total Doctors', val: doctors.length, color: 'var(--text-primary)' },
                { label: 'Active Doctors', val: activeDoctors, color: 'var(--status-success)' },
                { label: 'Leave Records', val: leaves.length, color: 'var(--status-warning)' },
                { label: 'Total Appointments', val: appointments.length, color: 'var(--primary)' },
              ].map(row => (
                <div key={row.label} className="flex items-center justify-between py-2 first:pt-0 last:pb-0">
                  <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{row.label}</span>
                  <span className="text-sm font-bold" style={{ color: row.color }}>{row.val}</span>
                </div>
              ))}
            </GlassCard>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
              Status Distribution
            </p>
            <GlassCard variant="solid" padding="sm" className="space-y-3">
              {[
                { label: 'Scheduled', count: scheduledApts, color: 'var(--status-info)' },
                { label: 'Completed', count: completedApts, color: 'var(--status-success)' },
                { label: 'Cancelled', count: cancelledApts, color: 'var(--status-error)' },
              ].map(item => (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
                    <span style={{ color: item.color }}>{item.count}</span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-subtle)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.round((item.count / totalApts) * 100)}%`,
                        background: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </GlassCard>
          </div>
        </div>
      }
    >
      <div className="max-w-5xl space-y-6">
        {/* Top Enterprise KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Doctors" value={doctors.length} sublabel={`${activeDoctors} active`} icon={<Users className="w-5 h-5" />} accent="teal" />
          <StatCard label="Patients Served" value={uniquePatientCount} icon={<Users className="w-5 h-5" />} accent="blue" />
          <StatCard label="Appointments" value={appointments.length} sublabel={`${scheduledApts} scheduled`} icon={<CalendarDays className="w-5 h-5" />} accent="mint" />
          <StatCard label="Leave Requests" value={leaves.length} icon={<CalendarOff className="w-5 h-5" />} accent="amber" />
        </div>

        {/* ── DOCTORS TAB ─────────────────────────────────────────────────── */}
        {activeTab === 'doctors' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="sm:w-72">
                <GlassInput
                  placeholder="Search doctors or specialties…"
                  value={docSearch}
                  onChange={e => setDocSearch(e.target.value)}
                  icon={<Search className="w-4 h-4" />}
                />
              </div>
              <GlassButton id="add-doctor-btn" onClick={() => setShowDocForm(!showDocForm)}>
                {showDocForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {showDocForm ? 'Cancel' : 'Add Doctor'}
              </GlassButton>
            </div>

            {showDocForm && (
              <GlassCard variant="elevated" padding="lg">
                <h2 className="text-base font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
                  Register New Doctor
                </h2>
                {error && (
                  <div
                    className="text-xs px-3.5 py-2.5 rounded-[12px] border mb-4"
                    style={{
                      background: 'var(--status-error-bg)',
                      borderColor: 'var(--status-error-border)',
                      color: 'var(--status-error)',
                    }}
                  >
                    {error}
                  </div>
                )}
                <form id="create-doctor-form" onSubmit={handleCreateDoctor} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <GlassInput
                    required
                    label="Full Name"
                    value={docForm.name}
                    onChange={e => setDocForm({ ...docForm, name: e.target.value })}
                    placeholder="Dr. Jane Smith"
                  />
                  <GlassInput
                    required
                    type="email"
                    label="Email"
                    value={docForm.email}
                    onChange={e => setDocForm({ ...docForm, email: e.target.value })}
                    placeholder="doctor@mediflow.com"
                  />
                  <GlassInput
                    required
                    type="password"
                    label="Temporary Password"
                    value={docForm.password}
                    onChange={e => setDocForm({ ...docForm, password: e.target.value })}
                    placeholder="••••••••"
                  />
                  <GlassInput
                    required
                    label="Specialisation"
                    value={docForm.specialisation}
                    onChange={e => setDocForm({ ...docForm, specialisation: e.target.value })}
                    placeholder="Cardiology, Dermatology..."
                  />
                  <GlassInput
                    required
                    type="time"
                    label="Working Hours Start"
                    value={docForm.workingHoursStart}
                    onChange={e => setDocForm({ ...docForm, workingHoursStart: e.target.value })}
                  />
                  <GlassInput
                    required
                    type="time"
                    label="Working Hours End"
                    value={docForm.workingHoursEnd}
                    onChange={e => setDocForm({ ...docForm, workingHoursEnd: e.target.value })}
                  />
                  <GlassInput
                    required
                    type="number"
                    label="Slot Duration (minutes)"
                    value={docForm.slotDurationMinutes}
                    onChange={e => setDocForm({ ...docForm, slotDurationMinutes: parseInt(e.target.value, 10) || 30 })}
                  />
                  <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                    <GlassButton type="button" variant="secondary" onClick={() => setShowDocForm(false)}>
                      Cancel
                    </GlassButton>
                    <GlassButton id="submit-doctor-btn" type="submit">
                      <CheckCircle2 className="w-4 h-4" /> Save Doctor
                    </GlassButton>
                  </div>
                </form>
              </GlassCard>
            )}

            {filteredDoctors.length === 0 ? (
              <EmptyState
                icon={<Users className="w-6 h-6" />}
                title="No doctors found"
                description="Register physician accounts using the Add Doctor button."
              />
            ) : (
              <GlassCard variant="solid" padding="none" className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b text-[10px] font-bold uppercase tracking-wider" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                      <th className="px-4 py-3.5">Doctor</th>
                      <th className="px-4 py-3.5">Specialisation</th>
                      <th className="px-4 py-3.5">Hours & Slots</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                    {filteredDoctors.map(doc => (
                      <tr key={doc.id} style={{ borderColor: 'var(--border-subtle)' }}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div
                              className="w-8 h-8 rounded-[10px] font-bold flex items-center justify-center text-xs text-white shrink-0"
                              style={{ background: 'var(--primary)' }}
                            >
                              {doc.name?.charAt(0) ?? 'D'}
                            </div>
                            <div>
                              <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{doc.name}</div>
                              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{doc.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-secondary)' }}>
                          {doc.profile?.specialisation ?? 'General'}
                        </td>
                        <td className="px-4 py-3" style={{ color: 'var(--text-secondary)' }}>
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
                            {doc.profile?.workingHoursStart} – {doc.profile?.workingHoursEnd} · {doc.profile?.slotDurationMinutes}m
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={String(doc.profile?.isActive)} type="doctor" />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <GlassButton
                            size="sm"
                            variant={doc.profile?.isActive ? 'destructive' : 'secondary'}
                            onClick={() => toggleDoctorActive(doc)}
                          >
                            {doc.profile?.isActive ? 'Deactivate' : 'Activate'}
                          </GlassButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </GlassCard>
            )}
          </div>
        )}

        {/* ── LEAVES TAB ─────────────────────────────────────────────────── */}
        {activeTab === 'leaves' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Leave Management</h2>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Schedule and review physician leave days</p>
              </div>
              <GlassButton id="add-leave-btn" onClick={() => setShowLeaveForm(!showLeaveForm)}>
                {showLeaveForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {showLeaveForm ? 'Cancel' : 'Record Leave'}
              </GlassButton>
            </div>

            {showLeaveForm && (
              <GlassCard variant="elevated" padding="lg">
                <h3 className="text-base font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Record Doctor Leave</h3>
                {error && (
                  <div
                    className="text-xs px-3.5 py-2.5 rounded-[12px] border mb-4"
                    style={{
                      background: 'var(--status-error-bg)',
                      borderColor: 'var(--status-error-border)',
                      color: 'var(--status-error)',
                    }}
                  >
                    {error}
                  </div>
                )}

                {leaveConflict ? (
                  <div
                    className="rounded-[14px] p-4 border space-y-3"
                    style={{
                      background: 'var(--status-warning-bg)',
                      borderColor: 'var(--status-warning-border)',
                    }}
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--status-warning)' }} />
                      <div>
                        <h4 className="text-xs font-bold" style={{ color: 'var(--status-warning)' }}>{leaveConflict.error}</h4>
                        <p className="text-xs mt-1" style={{ color: 'var(--text-primary)' }}>{leaveConflict.message}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 justify-end">
                      <GlassButton type="button" size="sm" variant="secondary" onClick={() => setLeaveConflict(null)}>
                        Cancel
                      </GlassButton>
                      <GlassButton id="confirm-leave-btn" size="sm" onClick={e => handleCreateLeave(e, true)}>
                        Confirm & Cancel Conflicts
                      </GlassButton>
                    </div>
                  </div>
                ) : (
                  <form id="create-leave-form" onSubmit={handleCreateLeave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <GlassSelect
                      required
                      label="Doctor"
                      value={leaveForm.doctorId}
                      onChange={e => setLeaveForm({ ...leaveForm, doctorId: e.target.value })}
                    >
                      <option value="">Select doctor...</option>
                      {doctors.map(d => (
                        <option key={d.profile?.id} value={d.profile?.id}>
                          {d.name} ({d.profile?.specialisation})
                        </option>
                      ))}
                    </GlassSelect>
                    <GlassInput
                      required
                      type="date"
                      label="Leave Date"
                      value={leaveForm.date}
                      onChange={e => setLeaveForm({ ...leaveForm, date: e.target.value })}
                    />
                    <div className="sm:col-span-2">
                      <GlassInput
                        label="Reason / Notes (Optional)"
                        value={leaveForm.reason}
                        onChange={e => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                        placeholder="E.g. Medical conference, Annual leave..."
                      />
                    </div>
                    <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                      <GlassButton type="button" variant="secondary" onClick={() => setShowLeaveForm(false)}>
                        Cancel
                      </GlassButton>
                      <GlassButton id="submit-leave-btn" type="submit">
                        <CheckCircle2 className="w-4 h-4" /> Check & Submit
                      </GlassButton>
                    </div>
                  </form>
                )}
              </GlassCard>
            )}

            {leaves.length === 0 ? (
              <EmptyState icon={<CalendarOff className="w-6 h-6" />} title="No leave days on record" />
            ) : (
              <GlassCard variant="solid" padding="none" className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b text-[10px] font-bold uppercase tracking-wider" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                      <th className="px-4 py-3.5">Date</th>
                      <th className="px-4 py-3.5">Doctor</th>
                      <th className="px-4 py-3.5">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                    {leaves.map(l => (
                      <tr key={l.id} style={{ borderColor: 'var(--border-subtle)' }}>
                        <td className="px-4 py-3 font-semibold" style={{ color: 'var(--text-primary)' }}>{fmtDate(l.date)}</td>
                        <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-secondary)' }}>{l.doctorName}</td>
                        <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>{l.reason || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </GlassCard>
            )}
          </div>
        )}

        {/* ── APPOINTMENTS TAB ──────────────────────────────────────────── */}
        {activeTab === 'appointments' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="sm:w-72">
                <GlassInput
                  placeholder="Search patient, doctor, or specialty…"
                  value={aptSearch}
                  onChange={e => setAptSearch(e.target.value)}
                  icon={<Search className="w-4 h-4" />}
                />
              </div>
              <select
                id="status-filter"
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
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
              <EmptyState
                icon={<ClipboardList className="w-6 h-6" />}
                title="No appointments found"
                description={statusFilter ? `No ${statusFilter} appointments found.` : 'No appointments recorded.'}
              />
            ) : (
              <GlassCard variant="solid" padding="none" className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b text-[10px] font-bold uppercase tracking-wider" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                      <th className="px-4 py-3.5">Date & Time</th>
                      <th className="px-4 py-3.5">Patient</th>
                      <th className="px-4 py-3.5">Doctor</th>
                      <th className="px-4 py-3.5">Specialisation</th>
                      <th className="px-4 py-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                    {filteredAppointments.map(a => {
                      const slotVal = getSlotStart(a);
                      return (
                        <tr key={a.id} style={{ borderColor: 'var(--border-subtle)' }}>
                          <td className="px-4 py-3">
                            <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>{fmtDate(slotVal)}</div>
                            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{fmtTime(slotVal)}</div>
                          </td>
                          <td className="px-4 py-3 font-semibold" style={{ color: 'var(--text-primary)' }}>{a.patientName}</td>
                          <td className="px-4 py-3" style={{ color: 'var(--text-secondary)' }}>{a.doctorName}</td>
                          <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>{a.doctorSpecialisation}</td>
                          <td className="px-4 py-3">
                            <StatusBadge status={a.status} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </GlassCard>
            )}
          </div>
        )}

        {/* ── ADMIN PROFILE TAB ─────────────────────────────────────────── */}
        {activeTab === 'profile' && (
          <div className="space-y-4 max-w-2xl">
            <GlassCard padding="lg" className="space-y-2">
              <div className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{user?.name}</div>
              <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>{user?.email}</div>
              <span
                className="inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border"
                style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--primary)' }}
              >
                Administrator
              </span>
            </GlassCard>

            <GlassCard padding="lg" className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Appearance Theme</div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  Currently using {theme === 'dark' ? 'Dark' : 'Light'} mode
                </div>
              </div>
              <ThemeToggle />
            </GlassCard>
          </div>
        )}
      </div>
    </AppShell>
  );
}
