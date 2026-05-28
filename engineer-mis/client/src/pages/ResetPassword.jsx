import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Zap, CheckCircle, AlertCircle } from 'lucide-react';
import { authAPI } from '../services/api';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import toast from 'react-hot-toast';

export default function ResetPassword() {
  const [params]              = useSearchParams();
  const navigate              = useNavigate();
  const token                 = params.get('token');

  const [form, setForm]       = useState({ oldPassword: '', password: '', confirm: '' });
  const [errors, setErrors]   = useState({});
  const [loading, setLoading] = useState(false);
  const [done, setDone]       = useState(false);

  // Guard: no token in URL
  if (!token) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4
                      bg-[radial-gradient(ellipse_at_top,_#1e3a5f_0%,_transparent_60%)]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-sm glass-dark rounded-2xl p-8 text-center shadow-2xl shadow-black/40"
        >
          <div className="w-14 h-14 bg-red-500/10 border border-red-500/20 rounded-full
                          flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={22} className="text-red-400" />
          </div>
          <h2 className="text-base font-semibold text-white mb-2">Invalid link</h2>
          <p className="text-sm text-slate-400 mb-6">
            This password reset link is missing or malformed.
          </p>
          <Link
            to="/forgot-password"
            className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
          >
            Request a new link
          </Link>
        </motion.div>
      </div>
    );
  }

  const validate = () => {
    const e = {};
    if (!form.oldPassword)                   e.oldPassword = 'Current password is required';
    if (form.password.length < 8)            e.password    = 'Password must be at least 8 characters';
    if (form.password !== form.confirm)      e.confirm     = 'Passwords do not match';
    if (form.password === form.oldPassword)  e.password    = 'New password must differ from current password';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async ev => {
    ev.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      await authAPI.resetPassword({ token, oldPassword: form.oldPassword, password: form.password });
      setDone(true);
    } catch (err) {
      const msg    = err.response?.data?.message ?? 'Reset failed';
      const status = err.response?.status;

      if (status === 401) {
        setErrors({ oldPassword: 'Current password is incorrect' });
      } else if (status === 400) {
        // Expired or invalid token
        setErrors({ token: msg });
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4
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
            <Zap size={26} className="text-white" />
          </motion.div>
          <h1 className="text-xl font-bold text-white">Engineer MIS</h1>
          <p className="text-sm text-slate-500 mt-1">Choose a new password</p>
        </div>

        {done ? (
          /* ── Success state ── */
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-dark rounded-2xl p-8 shadow-2xl shadow-black/40 text-center"
          >
            <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/20 rounded-full
                            flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={24} className="text-emerald-400" />
            </div>
            <h2 className="text-base font-semibold text-white mb-2">Password updated</h2>
            <p className="text-sm text-slate-400 leading-relaxed mb-6">
              Your password has been changed. You can now sign in with your new credentials.
            </p>
            <Button onClick={() => navigate('/login')} className="w-full justify-center">
              Go to sign in
            </Button>
          </motion.div>
        ) : (
          /* ── Reset form ── */
          <div className="glass-dark rounded-2xl p-6 shadow-2xl shadow-black/40">

            {/* Expired/invalid token error */}
            {errors.token && (
              <div className="flex items-start gap-2.5 bg-red-500/10 border border-red-500/20
                              rounded-xl px-4 py-3 mb-4">
                <AlertCircle size={14} className="text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs text-red-300">{errors.token}</p>
                  <Link
                    to="/forgot-password"
                    className="text-xs text-blue-400 hover:text-blue-300 transition-colors mt-1 inline-block"
                  >
                    Request a new link →
                  </Link>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <Input
                label="Current Password"
                type="password"
                icon={Lock}
                placeholder="Your existing password"
                value={form.oldPassword}
                onChange={e => setForm(f => ({ ...f, oldPassword: e.target.value }))}
                error={errors.oldPassword}
                required
                autoFocus
              />
              <Input
                label="New Password"
                type="password"
                icon={Lock}
                placeholder="Min. 8 characters"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                error={errors.password}
                required
              />
              <Input
                label="Confirm New Password"
                type="password"
                icon={Lock}
                placeholder="Repeat new password"
                value={form.confirm}
                onChange={e => setForm(f => ({ ...f, confirm: e.target.value }))}
                error={errors.confirm}
                required
              />
              <Button
                type="submit"
                loading={loading}
                disabled={!!errors.token}
                className="w-full justify-center mt-1"
              >
                Set new password
              </Button>
            </form>
          </div>
        )}

        <p className="text-center text-xs text-slate-600 mt-4">
          <Link to="/login" className="text-slate-400 hover:text-slate-200 transition-colors">
            Back to sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
