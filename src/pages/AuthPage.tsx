import React, { useState } from 'react';
import { Shield, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types/eduplay';

export function AuthPage() {
  const { signInAsDemo, loginWithEmail, registerUser, state } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<UserRole>('student');
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('Grade 11 · MPC');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const demoAccounts = state.users.filter((u) => u.isDemo);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === 'login') {
      const res = loginWithEmail(email, password);
      if (!res.ok) setError(res.error ?? 'Unable to sign in.');
    } else {
      const res = registerUser({ name, email, password, role, grade });
      if (!res.ok) setError(res.error ?? 'Unable to register.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-4">
      <div className="space-y-1">
        <p className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>Role-Based Access</p>
        <h1 className="font-display text-3xl font-bold tracking-tight">Sign In or Create an EduPlay AI Account</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Student, Teacher, and Administrator workspaces with persistent local storage.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-6 surface-card p-6 space-y-4">
          <div className="flex gap-1 p-1 rounded-xl" style={{ backgroundColor: 'var(--bg-surface-alt)' }}>
            {(['login', 'register'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError(null);
                }}
                className="flex-1 py-2 rounded-lg text-xs font-semibold capitalize"
                style={{
                  backgroundColor: mode === m ? 'var(--bg-surface)' : 'transparent',
                  color: mode === m ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                {m === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          {mode === 'register' && (
            <>
              <div className="space-y-1">
                <label htmlFor="auth-role" className="text-xs font-medium">Account Role</label>
                <select
                  id="auth-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="auth-name" className="text-xs font-medium">Full Name</label>
                <input
                  id="auth-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ananya Rao"
                  className="w-full px-3 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                />
              </div>
              {role === 'student' && (
                <div className="space-y-1">
                  <label htmlFor="auth-grade" className="text-xs font-medium">Class / Stream</label>
                  <input
                    id="auth-grade"
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border text-sm"
                    style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                  />
                </div>
              )}
            </>
          )}

          <div className="space-y-1">
            <label htmlFor="auth-email" className="text-xs font-medium">Email</label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@eduplay.ai"
              className="w-full px-3 py-2.5 rounded-xl border text-sm"
              style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="auth-password" className="text-xs font-medium">Password</label>
            <input
              id="auth-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2.5 rounded-xl border text-sm"
              style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />
          </div>

          {error && <p className="text-xs font-medium" style={{ color: 'var(--status-alert)' }}>{error}</p>}

          <button type="submit" className="btn-primary w-full py-3 rounded-xl text-sm">
            {mode === 'login' ? 'Sign In to Workspace' : 'Create Account'}
          </button>
        </form>

        {/* Quick 1-Click Demo Mode Accounts */}
        <div className="lg:col-span-6 surface-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <h2 className="font-display font-bold text-lg">Demo Mode Profiles (Synthetic Data)</h2>
          </div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Judges and visitors can switch instantly between fictional profiles (password: <code>demo</code>).
          </p>
          <div className="space-y-2.5">
            {demoAccounts.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => signInAsDemo(u.id)}
                className="w-full p-3.5 rounded-xl border flex items-center justify-between gap-3 text-left transition-colors hover:border-sky-400"
                style={{ backgroundColor: 'var(--bg-surface-alt)', borderColor: 'var(--border-subtle)' }}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{u.name} · <span className="capitalize font-normal" style={{ color: 'var(--text-muted)' }}>{u.role}</span></p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>{u.profileTag}</p>
                </div>
                <span className="text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0" style={{ color: 'var(--accent)' }}>
                  <UserCheck className="w-3.5 h-3.5" /> Enter
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
