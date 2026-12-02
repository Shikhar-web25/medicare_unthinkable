import React, { useState } from 'react';
import { Link } from 'react-router';
import { Activity, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { GlassCard } from '../components/ui/GlassCard.js';
import { GlassButton } from '../components/ui/GlassButton.js';
import { GlassInput } from '../components/ui/GlassInput.js';
import { ThemeToggle } from '../components/ui/ThemeToggle.js';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      login(data.user, data.token);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen ambient-canvas flex flex-col">
      <div className="flex items-center justify-between px-4 sm:px-8 py-4">
        <Link to="/" className="flex items-center gap-2.5">
          <div
            className="w-9 h-9 rounded-[12px] flex items-center justify-center text-white"
            style={{ background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)' }}
          >
            <Activity className="w-4 h-4" strokeWidth={2.5} />
          </div>
          <span className="font-bold text-lg tracking-tight" style={{ color: 'var(--text-primary)' }}>
            MediFlow
          </span>
        </Link>
        <ThemeToggle />
      </div>

      <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left medical branding panel */}
          <GlassCard
            padding="lg"
            className="hidden lg:flex lg:col-span-5 flex-col justify-between"
          >
            <div className="space-y-4">
              <div
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border"
                style={{
                  background: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--primary)',
                }}
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Clinical Portal
              </div>
              <h2 className="text-2xl font-bold leading-snug" style={{ color: 'var(--text-primary)' }}>
                Streamlined care, from booking to discharge.
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Access appointments, AI-assisted pre-visit triage, consultation notes, and medication reminders in one unified workspace.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-6">
              {['Patient', 'Doctor', 'Admin'].map(role => (
                <span
                  key={role}
                  className="px-3 py-1.5 rounded-[10px] text-xs font-semibold border"
                  style={{
                    background: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {role}
                </span>
              ))}
            </div>
          </GlassCard>

          {/* Right login form */}
          <GlassCard variant="elevated" padding="lg" className="lg:col-span-7 flex flex-col justify-center">
            <div className="max-w-md w-full mx-auto">
              <h1 className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                Sign in
              </h1>
              <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                Enter your credentials to access your MediFlow workspace
              </p>

              {error && (
                <div
                  className="text-sm px-4 py-3 rounded-[12px] border mb-5"
                  style={{
                    background: 'var(--status-error-bg)',
                    borderColor: 'var(--status-error-border)',
                    color: 'var(--status-error)',
                  }}
                >
                  {error}
                </div>
              )}

              <form id="login-form" onSubmit={handleSubmit} className="space-y-4">
                <GlassInput
                  id="email"
                  label="Email address"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  icon={<Mail className="w-4 h-4" />}
                />

                <div>
                  <label
                    htmlFor="password"
                    className="block text-xs font-semibold mb-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Password
                  </label>
                  <div className="relative">
                    <div
                      className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="password"
                      type={showPw ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-[12px] border pl-9 pr-10 py-2.5 text-sm focus:outline-none"
                      style={{
                        background: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setShowPw(s => !s)}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <GlassButton
                  id="login-btn"
                  type="submit"
                  loading={loading}
                  className="w-full mt-2"
                >
                  {loading ? 'Signing in…' : 'Sign in'}
                </GlassButton>
              </form>

              <p className="text-sm text-center mt-6" style={{ color: 'var(--text-secondary)' }}>
                Don't have an account?{' '}
                <Link to="/register" className="font-semibold hover:underline" style={{ color: 'var(--primary)' }}>
                  Create account
                </Link>
              </p>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
