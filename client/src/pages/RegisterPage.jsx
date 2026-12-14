import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/client';
import { AuthShell } from '../components/auth/AuthShell';
import { Magnetic } from '../components/motion-primitives/Magnetic';

export default function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/app', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;
  const passwordValid = password.length >= 6;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!passwordValid) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        confirm_password: confirmPassword,
      });
      toast.success(`Workspace initialized for ${user.full_name}.`);
      navigate('/app', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      mode="register"
      headline="Initialize workspace"
      subtitle="Create your isolated Neon.bit account with encrypted authentication and custom categories."
    >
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

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="reg-name"
            className="font-mono-tech mb-1.5 block text-[11px] tracking-[0.18em] uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            Full Name
          </label>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Avery Vance"
            className="w-full border bg-transparent px-4 py-3 text-sm outline-none transition focus:border-[#C5FF4A]"
            style={{ borderColor: 'var(--border-strong)' }}
          />
        </div>

        <div>
          <label
            htmlFor="reg-email"
            className="font-mono-tech mb-1.5 block text-[11px] tracking-[0.18em] uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            Email Address
          </label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="avery@studio.io"
            className="w-full border bg-transparent px-4 py-3 text-sm outline-none transition focus:border-[#C5FF4A]"
            style={{ borderColor: 'var(--border-strong)' }}
          />
        </div>

        <div>
          <label
            htmlFor="reg-password"
            className="font-mono-tech mb-1.5 block text-[11px] tracking-[0.18em] uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            Password
          </label>
          <div className="relative">
            <input
              id="reg-password"
              type={showPw ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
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
          {password.length > 0 && (
            <p
              className="font-mono-tech mt-1 text-[11px]"
              style={{ color: passwordValid ? '#C5FF4A' : '#FF796C' }}
            >
              {passwordValid ? '✓ Strength threshold met' : 'Need at least 6 characters'}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="reg-confirm"
            className="font-mono-tech mb-1.5 block text-[11px] tracking-[0.18em] uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            Confirm Password
          </label>
          <div className="relative">
            <input
              id="reg-confirm"
              type={showConfirmPw ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
              className="w-full border bg-transparent px-4 py-3 pr-11 text-sm outline-none transition focus:border-[#C5FF4A]"
              style={{ borderColor: 'var(--border-strong)' }}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPw((v) => !v)}
              className="absolute top-1/2 right-3 -translate-y-1/2 p-1 opacity-65 transition hover:opacity-100"
              aria-label={showConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
            >
              {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {confirmPassword.length > 0 && (
            <p
              className="font-mono-tech mt-1 flex items-center gap-1 text-[11px]"
              style={{ color: passwordsMatch ? '#C5FF4A' : '#FF796C' }}
            >
              {passwordsMatch ? (
                <>
                  <CheckCircle2 className="h-3 w-3" /> Passwords match
                </>
              ) : (
                'Passwords do not match'
              )}
            </p>
          )}
        </div>

        <Magnetic intensity={0.22}>
          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex w-full items-center justify-center gap-2 bg-[#C5FF4A] px-6 py-3.5 text-sm font-bold text-[#101014] transition hover:brightness-105 disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating Account...
              </>
            ) : (
              <>
                Create Neon.bit Account
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </Magnetic>
      </form>

      <p className="mt-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
        Already have an account?{' '}
        <Link to="/login" className="font-semibold underline underline-offset-4" style={{ color: 'var(--accent-lime-text)' }}>
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
