import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const DEMO_ACCOUNTS = [
  {
    label: 'Admin',
    email: 'admin@stravedatech.com',
    password: 'password123',
    badgeClass: 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100',
  },
  {
    label: 'Manager',
    email: 'manager@stravedatech.com',
    password: 'password123',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100',
  },
  {
    label: 'Employee',
    email: 'employee@stravedatech.com',
    password: 'password123',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
  },
];

function SignInPage({ onNavigate }) {
  const { login } = useAuth();
  const { theme } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setError('Password is required.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await login({ email: trimmedEmail, password });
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
    setEmail(demo.email);
    setPassword(demo.password);
    setSubmitting(true);
    setError('');
    try {
      await login({ email: demo.email, password: demo.password });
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
    <div
      className={`relative flex min-h-screen flex-col justify-between overflow-hidden ${theme.pageBackgrounds.login} px-4 py-6 text-white transition-colors duration-500 sm:px-6 lg:px-10`}
    >
      {/* Decorative ambient glows */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-cyan-400/15 blur-3xl" />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-md">
            <BarChart3 className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight">
            Straveda Leads
          </span>
        </div>
      </header>

      <main className="relative z-10 mx-auto my-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 py-10 lg:grid-cols-12">
        {/* Left showcase */}
        <section className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide uppercase backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Welcome Back</span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
            Turn every lead into a lasting customer.
          </h1>

          <p className="max-w-lg text-base text-white/80 sm:text-lg">
            Sign in to monitor your conversion funnel, stay ahead of scheduled
            follow-ups, and collaborate with your sales team.
          </p>

          <ul className="space-y-3 pt-2 text-sm text-white/90">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>Real-time pipeline analytics across every stage</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>Smart overdue & due-today follow-up reminders</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>Customizable color templates for every workspace</span>
            </li>
          </ul>
        </section>

        {/* Right sign in card */}
        <section className="lg:col-span-6 lg:pl-8">
          <div className="mx-auto w-full max-w-md rounded-2xl border border-white/20 bg-white p-7 text-slate-900 shadow-2xl sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900">Sign In</h2>
              <p className="mt-1 text-sm text-slate-500">
                Enter your account details to continue to your dashboard.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="signin-email"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="signin-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="you@company.com"
                    className={`w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none ${theme.inputFocus}`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="signin-password"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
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
                    placeholder="Enter your password"
                    className={`w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-10 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none ${theme.inputFocus}`}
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
                className={`mt-2 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${theme.primaryBtn}`}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="mb-2 text-center text-xs font-medium text-slate-500">
                Quick Demo Sign-In (each tab keeps its own session)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map((demo) => (
                  <button
                    key={demo.label}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleQuickDemoSignIn(demo)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${demo.badgeClass}`}
                  >
                    {demo.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4 text-center text-sm text-slate-500">
              Don&apos;t have an account yet?{' '}
              <button
                type="button"
                onClick={() => onNavigate('/register')}
                className={`font-semibold ${theme.accentLink}`}
              >
                Create an account
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-6xl text-center text-xs text-white/60 sm:text-left">
        Lead Management System &middot; Active Theme: {theme.name}
      </footer>
    </div>
  );
}

export default SignInPage;
