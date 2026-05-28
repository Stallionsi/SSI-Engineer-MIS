import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users, Cpu, Upload, ArrowUpRight, TrendingUp, Truck, Layers,
} from 'lucide-react';
import { engineersAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35, delay, ease: 'easeOut' },
});

function StatCard({ label, value, icon: Icon, color, to, loading }) {
  const PALETTE = {
    blue:   { bg: 'from-blue-100 to-blue-50 dark:from-blue-600/20 dark:to-blue-600/5',           border: 'border-blue-300/60 dark:border-blue-500/20',   icon: 'bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400',     val: 'text-blue-700 dark:text-blue-300' },
    green:  { bg: 'from-emerald-100 to-emerald-50 dark:from-emerald-600/20 dark:to-emerald-600/5', border: 'border-emerald-300/60 dark:border-emerald-500/20', icon: 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400', val: 'text-emerald-700 dark:text-emerald-300' },
    purple: { bg: 'from-purple-100 to-purple-50 dark:from-purple-600/20 dark:to-purple-600/5',    border: 'border-purple-300/60 dark:border-purple-500/20',  icon: 'bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-400',  val: 'text-purple-700 dark:text-purple-300' },
    amber:  { bg: 'from-amber-100 to-amber-50 dark:from-amber-600/20 dark:to-amber-600/5',        border: 'border-amber-300/60 dark:border-amber-500/20',   icon: 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400',   val: 'text-amber-700 dark:text-amber-300' },
  };
  const p = PALETTE[color];

  return (
    <Link to={to}>
      <motion.div
        whileHover={{ y: -3, scale: 1.015 }}
        transition={{ duration: 0.15 }}
        className={`relative overflow-hidden rounded-2xl border ${p.border}
                    bg-gradient-to-br ${p.bg} p-4 cursor-pointer group`}
      >
        <div className={`absolute -top-6 -right-6 w-24 h-24 rounded-full blur-2xl opacity-30 dark:opacity-20
                         ${color === 'blue' ? 'bg-blue-400' : color === 'green' ? 'bg-emerald-400'
                           : color === 'purple' ? 'bg-purple-400' : 'bg-amber-400'}`} />
        <div className="flex items-start justify-between mb-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${p.icon}`}>
            <Icon size={16} />
          </div>
          <ArrowUpRight size={13} className="text-th-subtle group-hover:text-th-muted transition-colors flex-shrink-0" />
        </div>
        {loading ? (
          <div className="h-7 w-16 bg-black/10 dark:bg-white/5 rounded-lg animate-pulse" />
        ) : (
          <p className={`text-2xl sm:text-3xl font-bold tracking-tight leading-none ${p.val}`}>{value ?? '—'}</p>
        )}
        <p className={`text-[10px] font-medium text-th-subtle mt-1.5 uppercase tracking-widest leading-tight`}>{label}</p>
      </motion.div>
    </Link>
  );
}

function QuickAction({ icon: Icon, label, description, to, color }) {
  const colors = {
    blue:   'hover:border-blue-500/30 hover:bg-blue-500/5 group-hover:text-blue-500 dark:group-hover:text-blue-400',
    purple: 'hover:border-purple-500/30 hover:bg-purple-500/5 group-hover:text-purple-500 dark:group-hover:text-purple-400',
    green:  'hover:border-emerald-500/30 hover:bg-emerald-500/5 group-hover:text-emerald-600 dark:group-hover:text-emerald-400',
  };
  return (
    <Link to={to} className="group">
      <div className={`flex items-center gap-4 p-4 rounded-xl border border-th-border
                       bg-th-card-alt transition-all duration-200 ${colors[color]}`}>
        <div className={`w-9 h-9 rounded-lg bg-th-hover flex items-center justify-center
                         flex-shrink-0`}>
          <Icon size={16} className="text-th-muted group-hover:text-inherit transition-colors" />
        </div>
        <div>
          <p className="text-sm font-medium text-th-fg">{label}</p>
          <p className="text-xs text-th-subtle mt-0.5">{description}</p>
        </div>
        <ArrowUpRight size={13} className="ml-auto text-th-subtle group-hover:text-th-muted transition-colors" />
      </div>
    </Link>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const isAdmin  = user?.role === 'admin';
  const [stats, setStats]     = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      engineersAPI.getAll({ limit: 1 }),
      engineersAPI.getFilters(),
    ]).then(([eng, filters]) => {
      const f = filters.data.data ?? filters.data;
      setStats({
        engineers:       eng.data.count,
        vendors:         (f.vendors    ?? []).length,
        technologies:    (f.categories ?? []).length,
        subTechnologies: (f.products   ?? []).filter(Boolean).length,
      });
    }).finally(() => setLoading(false));
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-6 max-w-full">

      {/* Welcome header */}
      <motion.div {...fadeUp(0)}>
        <p className="text-xs text-th-subtle uppercase tracking-widest mb-1">{greeting}</p>
        <h2 className="text-xl sm:text-2xl font-bold text-th-fg tracking-tight">
          Welcome back, <span className="text-blue-500 dark:text-blue-400">{user?.email?.split('@')[0]}</span>
        </h2>
        <p className="text-sm text-th-muted mt-1">Here&apos;s what&apos;s happening in your system today.</p>
      </motion.div>

      {/* Stat cards */}
      <motion.div {...fadeUp(0.05)} className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Engineers"        value={stats.engineers}       icon={Users}  color="blue"   to="/engineers" loading={loading} />
        <StatCard label="Vendors"          value={stats.vendors}         icon={Truck}  color="green"  to="/engineers" loading={loading} />
        <StatCard label="Technologies"     value={stats.technologies}    icon={Cpu}    color="purple" to="/engineers" loading={loading} />
        <StatCard label="Sub Technologies" value={stats.subTechnologies} icon={Layers} color="amber"  to="/engineers" loading={loading} />
      </motion.div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">

        {/* Quick actions */}
        <motion.div {...fadeUp(0.1)}>
          <p className="text-xs font-semibold text-th-subtle uppercase tracking-widest mb-3">Quick Actions</p>
          <div className="space-y-2">
            <QuickAction icon={Users}  label="View Engineers" description="Browse and manage engineer profiles" to="/engineers" color="blue" />
            <QuickAction icon={Truck}  label="Vendors"        description="Manage staffing agencies and subcontractors" to="/vendors" color="purple" />
            {isAdmin && (
              <QuickAction icon={Upload} label="Upload Data" description="Import from Excel or CSV file" to="/upload" color="green" />
            )}
          </div>
        </motion.div>

        {/* System info */}
        <motion.div {...fadeUp(0.15)}>
          <p className="text-xs font-semibold text-th-subtle uppercase tracking-widest mb-3">System Info</p>
          <div className="rounded-2xl border border-th-border bg-th-card p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50 animate-pulse" />
              <p className="text-sm text-th-fg2">All systems operational</p>
            </div>
            <div className="space-y-3 pt-1 border-t border-th-border">
              {[
                { label: 'Role',    value: user?.role === 'admin' ? 'Administrator' : 'Viewer' },
                { label: 'Access',  value: user?.role === 'admin' ? 'Full (read + write)' : 'Read only' },
                { label: 'Version', value: 'v1.0' },
              ].map(row => (
                <div key={row.label} className="flex items-center justify-between">
                  <span className="text-xs text-th-subtle">{row.label}</span>
                  <span className="text-xs font-medium text-th-muted">{row.value}</span>
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-th-border">
              <div className="flex items-center gap-2 mb-1.5">
                <TrendingUp size={12} className="text-th-subtle" />
                <span className="text-xs text-th-subtle">Data coverage</span>
              </div>
              <div className="flex items-center gap-2">
                {[
                  { label: 'Eng',     pct: loading ? 0 : Math.min(100, ((stats.engineers       || 0) / 500) * 100), color: 'bg-blue-500' },
                  { label: 'Ven',     pct: loading ? 0 : Math.min(100, ((stats.vendors          || 0) / 50)  * 100), color: 'bg-emerald-500' },
                  { label: 'Tech',    pct: loading ? 0 : Math.min(100, ((stats.technologies     || 0) / 50)  * 100), color: 'bg-purple-500' },
                  { label: 'Sub',     pct: loading ? 0 : Math.min(100, ((stats.subTechnologies  || 0) / 100) * 100), color: 'bg-amber-500' },
                ].map(bar => (
                  <div key={bar.label} className="flex-1">
                    <div className="flex justify-between mb-1">
                      <span className="text-[10px] text-th-subtle">{bar.label}</span>
                      <span className="text-[10px] text-th-subtle">{Math.round(bar.pct)}%</span>
                    </div>
                    <div className="h-1 bg-th-card-alt rounded-full overflow-hidden">
                      <motion.div
                        className={`h-full ${bar.color} rounded-full`}
                        initial={{ width: 0 }}
                        animate={{ width: `${bar.pct}%` }}
                        transition={{ duration: 0.8, delay: 0.3 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
