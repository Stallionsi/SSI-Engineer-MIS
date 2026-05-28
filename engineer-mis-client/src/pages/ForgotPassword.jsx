import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Zap, Send } from 'lucide-react';
import { authAPI } from '../services/api';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import toast from 'react-hot-toast';

export default function ForgotPassword() {
  const [email, setEmail]     = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone]       = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    try {
      await authAPI.forgotPassword({ email });
      setDone(true);
    } catch {
      // The backend always returns 200 for this endpoint.
      // Any non-200 means a server error — show a generic toast.
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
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
        <div className="flex flex-col items-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.1, type: 'spring', stiffness: 200 }}
            className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center
                       shadow-lg shadow-blue-500/30 mb-4"
          >
            <Zap size={26} className="text-th-fg" />
          </motion.div>
          <h1 className="text-xl font-bold text-th-fg">Engineer MIS</h1>
          <p className="text-sm text-th-muted mt-1">Reset your password</p>
        </div>

        {done ? (
          /* ── Sent state ── */
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-dark rounded-2xl p-8 shadow-2xl shadow-black/40 text-center"
          >
            <div className="w-14 h-14 bg-blue-500/10 border border-blue-500/20 rounded-full
                            flex items-center justify-center mx-auto mb-4">
              <Send size={22} className="text-blue-400" />
            </div>
            <h2 className="text-base font-semibold text-th-fg mb-2">Check your inbox</h2>
            <p className="text-sm text-th-muted leading-relaxed mb-6">
              If <span className="text-th-fg2">{email}</span> is registered, you&apos;ll receive
              a password reset link within a few minutes. The link expires in{' '}
              <span className="text-th-muted">15 minutes</span>.
            </p>
            <Link
              to="/login"
              className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
            >
              Back to sign in
            </Link>
          </motion.div>
        ) : (
          /* ── Request form ── */
          <div className="glass-dark rounded-2xl p-6 shadow-2xl shadow-black/40">
            <p className="text-xs text-th-muted mb-4 leading-relaxed">
              Enter the email address for your account and we&apos;ll send you a reset link.
            </p>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <Input
                label="Email"
                type="email"
                icon={Mail}
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                autoFocus
              />
              <Button type="submit" loading={loading} className="w-full justify-center mt-1">
                Send reset link
              </Button>
            </form>
          </div>
        )}

        <p className="text-center text-xs text-th-muted mt-4">
          Remember it?{' '}
          <Link to="/login" className="text-th-muted hover:text-th-fg2 transition-colors">
            Back to sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
