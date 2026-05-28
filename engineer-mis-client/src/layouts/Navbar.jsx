import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, ChevronDown, Shield, Eye, Menu, Sun, Moon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import toast from 'react-hot-toast';

export default function Navbar({ pageTitle, onMenuClick }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/login');
  };

  const isAdmin = user?.role === 'admin';

  return (
    <header className="h-16 flex items-center justify-between px-6 flex-shrink-0
                       bg-th-nav border-b border-th-border shadow-sm dark:shadow-none">
      {/* Hamburger (mobile only) + Page title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="md:hidden p-1.5 rounded-lg text-th-muted hover:text-th-fg
                     hover:bg-th-hover transition-colors"
        >
          <Menu size={18} />
        </button>
        <h1 className="text-sm font-semibold text-th-fg">{pageTitle}</h1>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2">

        {/* ── Theme toggle ── */}
        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-lg text-th-muted hover:text-th-fg hover:bg-th-hover
                     transition-colors"
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        {/* Role badge */}
        <span className={`hidden sm:flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full border
          ${isAdmin
            ? 'bg-blue-500/10 border-blue-500/20 text-blue-500 dark:text-blue-400'
            : 'bg-th-card-alt border-th-border text-th-muted'
          }`}
        >
          {isAdmin ? <Shield size={10} /> : <Eye size={10} />}
          {user?.role}
        </span>

        {/* User menu */}
        <div className="relative" ref={ref}>
          <button
            onClick={() => setOpen(o => !o)}
            className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg
                       hover:bg-th-hover transition-colors"
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700
                            flex items-center justify-center text-white text-xs font-bold shadow">
              {user?.email?.[0]?.toUpperCase() ?? 'A'}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-medium text-th-fg2 leading-none">{user?.email}</p>
            </div>
            <ChevronDown size={12} className={`text-th-subtle transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>

          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.1 }}
                className="absolute right-0 top-full mt-2 w-48 glass-dark rounded-xl
                           shadow-2xl shadow-black/20 dark:shadow-black/60 z-50 overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-th-border">
                  <p className="text-xs text-th-subtle">Signed in as</p>
                  <p className="text-xs font-medium text-th-fg2 mt-0.5 truncate">{user?.email}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-4 py-3 text-sm
                             text-red-500 dark:text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <LogOut size={13} />
                  Sign out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
