import { NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Users, Upload,
  Cpu, ChevronLeft, ChevronRight, Zap, X, Truck, Trash2, BarChart2, UserCog,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV = [
  { to: '/dashboard',    icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/engineers',    icon: Users,           label: 'Engineers' },
  null, // divider
  { to: '/analytics',   icon: BarChart2,        label: 'Analytics',    adminOnly: true },
  { to: '/users',       icon: UserCog,          label: 'Users',        adminOnly: true },
  { to: '/upload',       icon: Upload,          label: 'Upload',       adminOnly: true },
  { to: '/bin',          icon: Trash2,          label: 'Bin',          adminOnly: true },
  { to: '/vendors',      icon: Truck,           label: 'Vendors',      adminOnly: true },
  { to: '/technologies', icon: Cpu,             label: 'Technologies', adminOnly: true },
];

function NavItems({ items, collapsed, onClose }) {
  return (
    <nav className="flex-1 py-4 px-2 flex flex-col gap-0.5 overflow-y-auto">
      {items.map((item, idx) => {
        if (item === null) {
          return (
            <div
              key={`div-${idx}`}
              className={`my-2 border-t border-th-border ${collapsed ? '' : 'mx-3'}`}
            />
          );
        }

        const { to, icon: Icon, label } = item;
        return (
          <NavLink key={to} to={to} onClick={onClose}>
            {({ isActive }) => (
              <motion.div
                whileHover={{ x: collapsed ? 0 : 2 }}
                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                  cursor-pointer select-none transition-all duration-150 relative
                  ${isActive
                    ? 'bg-blue-600/15 text-blue-500 dark:text-blue-400'
                    : 'text-th-muted hover:text-th-fg hover:bg-th-hover'
                  }
                `}
              >
                <span className={`absolute left-0 w-0.5 h-5 rounded-r-full transition-all
                  ${isActive ? 'bg-blue-500' : 'bg-transparent'}`}
                />
                <Icon size={16} className="flex-shrink-0" />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.1 }}
                      className="whitespace-nowrap"
                    >
                      {label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}

function RoleBadge({ role, collapsed }) {
  if (collapsed) return null;
  const cfg = {
    admin:       { label: 'Admin',       cls: 'bg-blue-500/15 text-blue-400 border-blue-500/20' },
    contributor: { label: 'Contributor', cls: 'bg-purple-500/15 text-purple-400 border-purple-500/20' },
    viewer:      { label: 'Viewer',      cls: 'bg-slate-500/15 text-slate-400 border-slate-500/20' },
  }[role] ?? { label: role, cls: 'bg-slate-500/15 text-slate-400 border-slate-500/20' };

  return (
    <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full border uppercase tracking-wider ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

function Logo({ collapsed, onClose, isMobile, user }) {
  return (
    <div className="flex items-center gap-3 px-4 py-5 border-b border-th-border min-h-[64px]">
      <div className="w-8 h-8 bg-blue-600 rounded-xl flex items-center justify-center flex-shrink-0
                      shadow-lg shadow-blue-600/30">
        <Zap size={15} className="text-white" />
      </div>
      <AnimatePresence>
        {(!collapsed || isMobile) && (
          <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.15 }}
            className="flex-1 min-w-0"
          >
            <p className="text-sm font-bold text-th-fg leading-none tracking-tight">Engineer MIS</p>
            <div className="flex items-center gap-1.5 mt-1">
              <RoleBadge role={user?.role} collapsed={false} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {isMobile && (
        <button
          onClick={onClose}
          className="ml-auto text-th-muted hover:text-th-fg transition-colors p-1"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }) {
  const { user } = useAuth();
  const isAdmin  = user?.role === 'admin';
  const items    = NAV.filter(item => item === null || !item.adminOnly || isAdmin);

  return (
    <>
      {/* ── Desktop sidebar ──────────────────────────────────────────────────── */}
      <motion.aside
        animate={{ width: collapsed ? 60 : 220 }}
        transition={{ duration: 0.22, ease: 'easeInOut' }}
        className="hidden md:flex relative flex-col flex-shrink-0 overflow-hidden
                   bg-th-nav border-r border-th-border shadow-sm dark:shadow-none"
      >
        <Logo collapsed={collapsed} user={user} />
        <NavItems items={items} collapsed={collapsed} />
        <button
          onClick={onToggle}
          className="flex items-center justify-center h-10 border-t border-th-border
                     text-th-subtle hover:text-th-fg transition-colors"
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </motion.aside>

      {/* ── Mobile drawer ────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.aside
            key="mobile-sidebar"
            initial={{ x: -240 }}
            animate={{ x: 0 }}
            exit={{ x: -240 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="md:hidden fixed inset-y-0 left-0 z-50 flex flex-col w-60
                       bg-th-nav border-r border-th-border shadow-2xl shadow-black/30 dark:shadow-black/60"
          >
            <Logo collapsed={false} isMobile onClose={onMobileClose} user={user} />
            <NavItems items={items} collapsed={false} onClose={onMobileClose} />
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
