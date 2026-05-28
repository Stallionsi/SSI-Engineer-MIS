import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import toast from 'react-hot-toast';

export default function Login() {
  const { login }             = useAuth();
  const navigate              = useNavigate();
  const [form, setForm]       = useState({ email: '', password: '' });
  const [errors, setErrors]   = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.email)    e.email    = 'Email is required';
    if (!form.password) e.password = 'Password is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async ev => {
    ev.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message ?? 'Invalid email or password';
      toast.error(msg);
      setErrors({ email: ' ', password: ' ' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-th-surface flex items-center justify-center p-4
                    dark:bg-[radial-gradient(ellipse_at_top,_#1e3a5f_0%,_transparent_60%)]">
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
            className="h-20 w-auto object-contain mb-1 dark:brightness-100 brightness-75"
          />
          <p className="text-base font-semibold tracking-widest uppercase mb-3 text-th-fg"
             style={{ letterSpacing: '0.18em' }}>
            Engineer Database
          </p>
          <p className="text-sm font-light tracking-wide text-th-muted"
             style={{ letterSpacing: '0.04em' }}>
            Sign in to your account
          </p>
        </div>

        {/* Card */}
        <div className="glass-dark rounded-2xl p-6 shadow-xl shadow-black/10 dark:shadow-black/40">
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
              placeholder="Your password"
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              error={errors.password}
              required
            />

            <div className="flex justify-end -mt-1">
              <Link
                to="/forgot-password"
                className="text-xs text-th-muted hover:text-th-fg transition-colors"
              >
                Forgot password?
              </Link>
            </div>

            <Button type="submit" loading={loading} className="w-full justify-center mt-1">
              Sign in
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-th-subtle mt-4">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="text-th-muted hover:text-th-fg transition-colors">
            Register
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
