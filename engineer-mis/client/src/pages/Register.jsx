import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, CheckCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import { authAPI } from '../services/api';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import toast from 'react-hot-toast';

export default function Register() {
  const [form, setForm]       = useState({ email: '', password: '', confirm: '' });
  const [errors, setErrors]   = useState({});
  const [loading, setLoading] = useState(false);
  const [done, setDone]       = useState(false);   // registration succeeded
  const [emailSent, setEmailSent] = useState(true);  // whether SMTP delivery worked
  const [resending, setResending] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.email)                        e.email    = 'Email is required';
    if (form.password.length < 8)           e.password = 'Password must be at least 8 characters';
    if (form.password !== form.confirm)     e.confirm  = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async ev => {
    ev.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await authAPI.register({ email: form.email, password: form.password });
      setEmailSent(res.data.emailSent !== false); // backend signals SMTP failure
      setDone(true);
    } catch (err) {
      const msg = err.response?.data?.message ?? 'Registration failed';
      if (err.response?.status === 409) {
        setErrors(e => ({ ...e, email: msg }));
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      const res = await authAPI.resendVerification({ email: form.email });
      if (res.data.emailSent !== false) {
        setEmailSent(true);
        toast.success('Verification email sent! Check your inbox and spam folder.');
      } else {
        toast.error('Could not send email right now. Please try again in a few minutes.');
      }
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-th-surface flex items-center justify-center p-4
                    bg-[radial-gradient(ellipse_at_top,_#1e3a5f_0%,_transparent_60%)]">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="w-full max-w-sm"
      >
        {/* Logo */}
        <div className="flex flex-col items-center mb-4 -mt-6">
          <motion.img
            src="/logos_nobg.png"
            alt="StallionSI"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1, duration: 0.5, ease: 'easeOut' }}
            className="h-20 w-auto object-contain mb-1"
          />
          <p className="text-base font-semibold tracking-widest uppercase mb-3"
             style={{ color: 'rgba(255,255,255,0.85)', letterSpacing: '0.18em' }}>
            Engineer Database
          </p>
          <p className="text-sm font-light tracking-wide"
             style={{ color: 'rgba(255,255,255,0.4)', letterSpacing: '0.04em' }}>
            Create your account
          </p>
        </div>

        {done ? (
          /* ── Success state ── */
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-dark rounded-2xl p-8 shadow-2xl shadow-black/40 text-center space-y-4"
          >
            <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto
              ${emailSent
                ? 'bg-emerald-500/10 border border-emerald-500/20'
                : 'bg-amber-500/10 border border-amber-500/20'}`}
            >
              {emailSent
                ? <CheckCircle size={24} className="text-emerald-400" />
                : <AlertTriangle size={24} className="text-amber-400" />
              }
            </div>

            {emailSent ? (
              <>
                <h2 className="text-base font-semibold text-th-fg">Check your inbox</h2>
                <p className="text-sm text-th-muted leading-relaxed">
                  We sent a verification link to{' '}
                  <span className="text-th-fg2">{form.email}</span>.
                  Click it to activate your account.
                </p>
                <p className="text-xs text-th-muted">
                  Don&apos;t see it? Check your <strong className="text-th-muted">spam / junk</strong> folder.
                </p>
                <button
                  onClick={handleResend}
                  disabled={resending}
                  className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300
                             transition-colors mx-auto disabled:opacity-50"
                >
                  <RefreshCw size={12} className={resending ? 'animate-spin' : ''} />
                  {resending ? 'Sending…' : 'Resend verification email'}
                </button>
              </>
            ) : (
              <>
                <h2 className="text-base font-semibold text-th-fg">Account created</h2>
                <p className="text-sm text-th-muted leading-relaxed">
                  Your account was created, but we couldn&apos;t deliver the verification email to{' '}
                  <span className="text-th-fg2">{form.email}</span> right now.
                </p>
                <Button
                  onClick={handleResend}
                  loading={resending}
                  className="w-full justify-center"
                >
                  <RefreshCw size={13} className="mr-1.5" />
                  Resend verification email
                </Button>
                <p className="text-xs text-th-muted">
                  Still not getting it? Contact your administrator to manually verify your account.
                </p>
              </>
            )}

            <Link
              to="/login"
              className="block text-sm text-th-muted hover:text-th-muted transition-colors mt-2"
            >
              Back to sign in
            </Link>
          </motion.div>
        ) : (
          /* ── Registration form ── */
          <div className="glass-dark rounded-2xl p-6 shadow-2xl shadow-black/40">
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <Input
                label="Email"
                type="email"
                icon={Mail}
                placeholder="you@example.com"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                error={errors.email}
                required
                autoFocus
              />
              <Input
                label="Password"
                type="password"
                icon={Lock}
                placeholder="Min. 8 characters"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                error={errors.password}
                required
              />
              <Input
                label="Confirm Password"
                type="password"
                icon={Lock}
                placeholder="Repeat password"
                value={form.confirm}
                onChange={e => setForm(f => ({ ...f, confirm: e.target.value }))}
                error={errors.confirm}
                required
              />

              <Button type="submit" loading={loading} className="w-full justify-center mt-1">
                Create account
              </Button>
            </form>
          </div>
        )}

        <p className="text-center text-xs text-th-muted mt-4">
          Already have an account?{' '}
          <Link to="/login" className="text-th-muted hover:text-th-fg2 transition-colors">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
