import { useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  {
    label: 'Admin',
    portal: 'Admin',
    identifier: 'admin@stravedatech.com',
    password: 'password123',
  },
  {
    label: 'Manager',
    portal: 'Employee',
    identifier: 'manager@stravedatech.com',
    password: 'password123',
  },
  {
    label: 'Employee',
    portal: 'Employee',
    identifier: 'employee@stravedatech.com',
    password: 'password123',
  },
];

function SignInPage() {
  const { login } = useAuth();

  const [portalType, setPortalType] = useState('Admin');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = identifier.trim();

    if (!trimmed) {
      setError('Please enter your 10-digit mobile number or email address.');
      return;
    }

    if (!password) {
      setError('Password is required.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await login({ identifier: trimmed, password });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Sign in failed. Please check your credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemoSignIn = async (demo) => {
    setPortalType(demo.portal);
    setIdentifier(demo.identifier);
    setPassword(demo.password);
    setSubmitting(true);
    setError('');
    try {
      await login({ identifier: demo.identifier, password: demo.password });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Sign in failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f4efe7] px-4 py-10">
      <div className="w-full max-w-[430px] rounded-2xl border border-stone-200/80 bg-white p-7 shadow-xl shadow-stone-300/30 sm:p-9">
        {/* Brand Wordmark */}
        <div className="mb-6 text-center">
          <div className="inline-flex items-center justify-center gap-0.5 text-2xl font-black tracking-tight text-slate-900">
            <span>STR</span>
            <span className="text-[#f95700]">A</span>
            <span>VEDA</span>
          </div>
          <p className="mt-2 text-sm font-semibold text-[#f95700]">
            Welcome. Your work, simplified.
          </p>
        </div>

        {/* Admin / Employee Role Tabs (No Register Tab) */}
        <div
          role="tablist"
          aria-label="Login portal"
          className="mb-5 grid grid-cols-2 rounded-xl border border-stone-200 bg-stone-100/80 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={portalType === 'Admin'}
            onClick={() => setPortalType('Admin')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              portalType === 'Admin'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Admin</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={portalType === 'Employee'}
            onClick={() => setPortalType('Employee')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              portalType === 'Employee'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Briefcase className="h-3.5 w-3.5" />
            <span>Employee</span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="signin-identifier"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Phone or Email
            </label>
            <input
              id="signin-identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              required
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (error) setError('');
              }}
              placeholder="9876543210 or you@company.com"
              className="w-full rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f95700] focus:ring-2 focus:ring-[#f95700]/20 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              10-digit mobile number or your email address
            </p>
          </div>

          <div>
            <label
              htmlFor="signin-password"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="signin-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Your password"
                className="w-full rounded-lg border border-stone-200 bg-white py-2.5 pr-10 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#f95700] focus:ring-2 focus:ring-[#f95700]/20 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg bg-[#f95700] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#e04e00] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                <span>Sign In as {portalType}</span>
              </>
            )}
          </button>
        </form>

        <p className="mt-4 text-center text-[11px] text-slate-400">
          Authorised personnel only. Unauthorised access is prohibited.
        </p>

        {/* Quick multi-tab demo access */}
        <div className="mt-5 border-t border-stone-100 pt-4">
          <p className="mb-2 text-center text-[11px] font-medium text-slate-400">
            Quick Demo Sign-In (per tab)
          </p>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((demo) => (
              <button
                key={demo.label}
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemoSignIn(demo)}
                className="rounded-lg border border-stone-200 bg-stone-50 px-2 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#f95700]/40 hover:bg-orange-50 hover:text-[#f95700] disabled:opacity-60"
              >
                {demo.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default SignInPage;
