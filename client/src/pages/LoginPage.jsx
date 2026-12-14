import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Eye, EyeOff, Loader2, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/client';
import { AuthShell } from '../components/auth/AuthShell';
import { Magnetic } from '../components/motion-primitives/Magnetic';

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/app', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (searchParams.get('demo') === '1') {
      setEmail('demo@neonbit.io');
      setPassword('NeonBit#2026');
    }
  }, [searchParams]);

  const fillDemo = () => {
    setEmail('demo@neonbit.io');
    setPassword('NeonBit#2026');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      toast.success(`Welcome back, ${user.full_name}.`);
      navigate('/app', { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Invalid credentials. Please try again.');
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      mode="login"
      headline="Resume your flow"
      subtitle="Sign in to access your tasks, Kanban board, temporal calendar, and analytics."
    >
      <div
        className="mb-6 flex flex-wrap items-center justify-between gap-2 border px-4 py-3"
        style={{
          borderColor: 'rgba(197, 255, 74, 0.32)',
          backgroundColor: 'rgba(197, 255, 74, 0.06)',
        }}
      >
        <div className="text-xs">
          <span className="font-mono-tech block text-[10px] tracking-wider uppercase text-[#C5FF4A]">
            DEMO WORKSPACE ACCOUNT
          </span>
          <span style={{ color: 'var(--text-muted)' }}>demo@neonbit.io · NeonBit#2026</span>
        </div>
        <button
          type="button"
          onClick={fillDemo}
          className="font-mono-tech inline-flex items-center gap-1.5 bg-[#C5FF4A] px-3 py-1.5 text-[11px] font-bold text-[#101014] transition hover:brightness-105"
        >
          <Zap className="h-3 w-3" />
          Fill Demo
        </button>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-5 border border-[#FF796C] bg-[#FF796C]/15 px-4 py-3 text-sm text-[#FF796C]"
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div>
          <label
            htmlFor="login-email"
            className="font-mono-tech mb-1.5 block text-[11px] tracking-[0.18em] uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            Email Address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
            className="w-full border bg-transparent px-4 py-3 text-sm outline-none transition focus:border-[#C5FF4A]"
            style={{ borderColor: 'var(--border-strong)' }}
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="font-mono-tech mb-1.5 block text-[11px] tracking-[0.18em] uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            Password
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPw ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full border bg-transparent px-4 py-3 pr-11 text-sm outline-none transition focus:border-[#C5FF4A]"
              style={{ borderColor: 'var(--border-strong)' }}
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute top-1/2 right-3 -translate-y-1/2 p-1 opacity-65 transition hover:opacity-100"
              aria-label={showPw ? 'Hide password' : 'Show password'}
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <Magnetic intensity={0.22}>
          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 bg-[#C5FF4A] px-6 py-3.5 text-sm font-bold text-[#101014] transition hover:brightness-105 disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Authenticating...
              </>
            ) : (
              <>
                Sign In to Neon.bit
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </Magnetic>
      </form>

      <p className="mt-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
        New to Neon.bit?{' '}
        <Link to="/register" className="font-semibold underline underline-offset-4" style={{ color: 'var(--accent-lime-text)' }}>
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
