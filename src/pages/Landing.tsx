import React from 'react';
import { Link } from 'react-router';
import {
  Activity,
  ArrowRight,
  Brain,
  CalendarCheck2,
  CalendarSync,
  CheckCircle2,
  Clock,
  Pill,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle.js';
import { GlassCard } from '../components/ui/GlassCard.js';
import { GlassButton } from '../components/ui/GlassButton.js';

export default function Landing() {
  return (
    <div className="min-h-screen ambient-canvas flex flex-col">
      {/* Glass Navigation Bar */}
      <header
        className="sticky top-0 z-40 border-b"
        style={{
          background: 'var(--glass-bg)',
          borderColor: 'var(--glass-border)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 no-underline">
            <div
              className="w-9 h-9 rounded-[12px] flex items-center justify-center text-white"
              style={{
                background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
                boxShadow: '0 6px 16px -4px rgba(13, 148, 136, 0.45)',
              }}
            >
              <Activity className="w-4 h-4" strokeWidth={2.5} />
            </div>
            <span className="font-bold text-lg tracking-tight" style={{ color: 'var(--text-primary)' }}>
              MediFlow
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            <a href="#features" className="hover:opacity-80 transition-opacity">Features</a>
            <a href="#how-it-works" className="hover:opacity-80 transition-opacity">How It Works</a>
            <a href="#ai-care" className="hover:opacity-80 transition-opacity">AI Clinical Care</a>
            <a href="#benefits" className="hover:opacity-80 transition-opacity">For Doctors & Patients</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              to="/login"
              className="hidden sm:inline-flex px-3.5 py-2 rounded-[10px] text-xs font-semibold transition-colors"
              style={{ color: 'var(--text-primary)' }}
            >
              Sign in
            </Link>
            <Link to="/register">
              <GlassButton size="sm">Get Started</GlassButton>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20 lg:pb-24 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold"
              style={{
                background: 'var(--glass-bg)',
                borderColor: 'var(--glass-border)',
                color: 'var(--primary)',
                backdropFilter: 'blur(12px)',
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Next-Generation Clinical Workflow Platform
            </div>

            <h1
              className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.12] tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              Connected care from{' '}
              <span
                style={{
                  background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                booking to recovery.
              </span>
            </h1>

            <p className="text-base sm:text-lg leading-relaxed max-w-xl" style={{ color: 'var(--text-secondary)' }}>
              MediFlow unifies real-time slot reservations, AI pre-visit triage summaries, structured prescriptions, automated medication reminders, and Google Calendar sync in one calm, clinical-grade workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link to="/register">
                <GlassButton size="lg">
                  Get Started <ArrowRight className="w-4 h-4" />
                </GlassButton>
              </Link>
              <a href="#features">
                <GlassButton variant="secondary" size="lg">
                  Learn More
                </GlassButton>
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 max-w-md">
              {[
                { label: 'Slot Protection', value: '5-min Hold' },
                { label: 'AI Triage', value: 'Pre & Post' },
                { label: 'Calendar', value: '2-Way Sync' },
              ].map(item => (
                <div key={item.label}>
                  <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{item.value}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Hero Visual Preview */}
          <div className="lg:col-span-6">
            <GlassCard variant="elevated" padding="lg" className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-10 h-10 rounded-[12px] flex items-center justify-center text-white"
                    style={{ background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)' }}
                  >
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                      Clinical Consultation Workspace
                    </div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      Real-time schedule & AI triage
                    </div>
                  </div>
                </div>
                <span
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-full border"
                  style={{
                    background: 'var(--status-success-bg)',
                    borderColor: 'var(--status-success-border)',
                    color: 'var(--status-success)',
                  }}
                >
                  Live Synced
                </span>
              </div>

              <div
                className="rounded-[16px] p-4 border space-y-3"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Brain className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>
                      AI Pre-Visit Summary
                    </span>
                  </div>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                    style={{
                      background: 'var(--status-warning-bg)',
                      borderColor: 'var(--status-warning-border)',
                      color: 'var(--status-warning)',
                    }}
                  >
                    Medium Urgency
                  </span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Persistent cough with mild fever for 3 days. Suggested clinician questions and medication history prepared automatically prior to visit.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  className="rounded-[14px] p-3.5 border flex items-center gap-3"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                >
                  <div
                    className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
                    style={{ background: 'var(--status-info-bg)', color: 'var(--status-info)' }}
                  >
                    <CalendarCheck2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                      24h Reminders
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Patient & doctor alerts
                    </div>
                  </div>
                </div>

                <div
                  className="rounded-[14px] p-3.5 border flex items-center gap-3"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                >
                  <div
                    className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
                    style={{ background: 'var(--status-success-bg)', color: 'var(--status-success)' }}
                  >
                    <Pill className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                      Rx Schedules
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Automated dose alerts
                    </div>
                  </div>
                </div>
              </div>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* Core Features */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: 'var(--primary)' }}>
            Platform Capabilities
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Built for clinical precision and patient clarity
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: <Clock className="w-5 h-5" />,
              title: 'Zero-Conflict Booking',
              desc: 'Atomic PostgreSQL slot holds reserve your time for 5 minutes while you complete pre-visit intake.',
            },
            {
              icon: <Brain className="w-5 h-5" />,
              title: 'AI Clinical Summaries',
              desc: 'Automatic pre-visit urgency triage for doctors and plain-language care summaries for patients.',
            },
            {
              icon: <Pill className="w-5 h-5" />,
              title: 'Medication Reminders',
              desc: 'Prescriptions are parsed deterministically into daily dose schedules with automated email alerts.',
            },
            {
              icon: <CalendarSync className="w-5 h-5" />,
              title: 'Google Calendar Sync',
              desc: 'Connect your calendar once to automatically create, update, and remove appointment events.',
            },
          ].map(feat => (
            <GlassCard key={feat.title} hover padding="lg" className="space-y-3">
              <div
                className="w-11 h-11 rounded-[14px] flex items-center justify-center"
                style={{ background: 'var(--bg-subtle)', color: 'var(--primary)' }}
              >
                {feat.icon}
              </div>
              <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                {feat.title}
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {feat.desc}
              </p>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Patient & Doctor Benefits */}
      <section id="benefits" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <GlassCard padding="lg" className="space-y-4">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-[12px] flex items-center justify-center"
                style={{ background: 'var(--status-info-bg)', color: 'var(--status-info)' }}
              >
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>For Patients</h3>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Effortless scheduling & recovery tracking</p>
              </div>
            </div>
            <ul className="space-y-2.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
              {[
                'Browse active specialists and live slot availability by date',
                'Reschedule or cancel upcoming visits in one click',
                'Receive clear post-visit summaries and active medication schedules',
                'Automatic 24-hour email reminders and calendar invites',
              ].map(item => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--status-success)' }} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </GlassCard>

          <GlassCard padding="lg" className="space-y-4">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-[12px] flex items-center justify-center"
                style={{ background: 'var(--bg-subtle)', color: 'var(--primary)' }}
              >
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>For Doctors & Clinics</h3>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Focused clinical workspace & triage</p>
              </div>
            </div>
            <ul className="space-y-2.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
              {[
                'Review AI-structured chief complaints and suggested questions before visits',
                'Complete consultations with clinical notes, prescriptions, and follow-up plans',
                'Automatic prescription parsing into patient medication reminders',
                'Administer physician rosters, leave conflicts, and clinic analytics',
              ].map(item => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--primary)' }} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </GlassCard>
        </div>
      </section>

      {/* How It Works & AI Spotlight */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full">
        <div id="ai-care" className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[
            {
              step: '01',
              title: 'Book & Share Symptoms',
              desc: 'Select a doctor and available slot. A 5-minute hold protects your slot while you enter symptoms.',
            },
            {
              step: '02',
              title: 'AI Pre-Visit Preparation',
              desc: 'MediFlow structures urgency, chief complaint, and 3 diagnostic questions for your clinician.',
            },
            {
              step: '03',
              title: 'Consult & Follow Through',
              desc: 'After consultation, receive your AI care summary, calendar updates, and daily medication reminders.',
            },
          ].map(s => (
            <GlassCard key={s.step} padding="lg" className="space-y-2.5">
              <span className="text-xs font-extrabold tracking-widest" style={{ color: 'var(--primary)' }}>
                STEP {s.step}
              </span>
              <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>{s.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{s.desc}</p>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer
        className="mt-auto border-t py-8"
        style={{
          background: 'var(--glass-bg)',
          borderColor: 'var(--glass-border)',
          backdropFilter: 'blur(16px)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" style={{ color: 'var(--primary)' }} />
            <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              MediFlow Healthcare Platform
            </span>
          </div>
          <div className="flex items-center gap-6 text-xs" style={{ color: 'var(--text-muted)' }}>
            <Link to="/login" className="hover:underline">Sign In</Link>
            <Link to="/register" className="hover:underline">Create Account</Link>
            <span>© {new Date().getFullYear()} MediFlow</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
