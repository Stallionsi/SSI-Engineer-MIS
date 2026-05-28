import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from '../components/ui/Modal';
import Badge from '../components/ui/Badge';
import { motion } from 'framer-motion';
import {
  Users, UserPlus, Trophy, Activity,
  Calendar, RefreshCw, Crown, Clock,
} from 'lucide-react';
import {
  BarChart, Bar, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts';
import { analyticsAPI } from '../services/api';
import { useTheme } from '../context/ThemeContext';

// ── Color palettes ────────────────────────────────────────────────────────────

const PIE_COLORS = [
  '#3b82f6', '#8b5cf6', '#10b981', '#f59e0b',
  '#ef4444', '#06b6d4', '#ec4899', '#84cc16',
  '#f97316', '#6366f1', '#14b8a6', '#a855f7',
];

const fadeUp = (delay = 0) => ({
  initial:    { opacity: 0, y: 20 },
  animate:    { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay, ease: 'easeOut' },
});

// ── Stat card ─────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, icon: Icon, gradient, loading, delay = 0, onClick }) {
  return (
    <motion.div
      {...fadeUp(delay)}
      onClick={onClick}
      className={`relative overflow-hidden rounded-2xl border border-th-border transition-all duration-150
        ${onClick ? 'cursor-pointer hover:border-blue-500/40 hover:shadow-lg hover:shadow-blue-500/10 hover:-translate-y-0.5' : ''}`}
    >
      {/* Gradient background */}
      <div className={`absolute inset-0 ${gradient} opacity-[0.08] dark:opacity-[0.15]`} />
      <div className="relative p-5">
        <div className="flex items-start justify-between mb-4">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${gradient} bg-opacity-20`}>
            <Icon size={18} className="text-white" />
          </div>
          {sub && !loading && (
            <span className="text-[10px] font-medium text-emerald-500 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              {sub}
            </span>
          )}
        </div>
        {loading ? (
          <div className="space-y-2">
            <div className="h-8 w-24 bg-th-card-alt rounded-lg animate-pulse" />
            <div className="h-3 w-16 bg-th-card-alt rounded animate-pulse" />
          </div>
        ) : (
          <>
            <p className="text-2xl sm:text-3xl font-bold text-th-fg tabular-nums leading-none">{value ?? '—'}</p>
            <p className="text-xs text-th-subtle mt-1.5 font-medium uppercase tracking-widest">{label}</p>
          </>
        )}
      </div>
      {/* Decorative orb */}
      <div className={`absolute -bottom-6 -right-6 w-24 h-24 rounded-full blur-2xl opacity-20 ${gradient}`} />
    </motion.div>
  );
}

// ── Section heading ───────────────────────────────────────────────────────────

function SectionHeading({ icon: Icon, title, subtitle }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center">
        <Icon size={15} className="text-blue-500 dark:text-blue-400" />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-th-fg">{title}</h3>
        {subtitle && <p className="text-[11px] text-th-subtle">{subtitle}</p>}
      </div>
    </div>
  );
}

// ── Custom tooltip ────────────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-th-card border border-th-border rounded-xl shadow-xl px-4 py-3 text-xs">
      <p className="font-semibold text-th-fg mb-2">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.fill || p.color }} />
          <span className="text-th-muted">{p.name}:</span>
          <span className="font-medium text-th-fg">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

// ── Rank badge ────────────────────────────────────────────────────────────────

function RankBadge({ rank }) {
  if (rank === 1) return <Crown size={14} className="text-amber-400" />;
  if (rank === 2) return <span className="text-[10px] font-bold text-slate-400">#2</span>;
  if (rank === 3) return <span className="text-[10px] font-bold text-amber-600">#3</span>;
  return <span className="text-[10px] font-medium text-th-subtle">#{rank}</span>;
}

// ── Date range helpers ────────────────────────────────────────────────────────

const PRESETS = [
  { label: '7D',  days: 7  },
  { label: '14D', days: 14 },
  { label: '30D', days: 30 },
  { label: '90D', days: 90 },
  { label: 'Custom', days: null },
];

function toISO(date) {
  return date.toISOString().slice(0, 10);
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - (n - 1));
  return toISO(d);
}

function todayISO() {
  return toISO(new Date());
}

// ── Main component ────────────────────────────────────────────────────────────

export default function Analytics() {
  const { theme }            = useTheme();
  const navigate             = useNavigate();
  const leaderboardRef       = useRef(null);
  const isDark               = theme === 'dark';
  const [data, setData]      = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]    = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [todayModal, setTodayModal] = useState(false);

  // Date range state
  const [preset, setPreset]       = useState(7);               // null = custom
  const [customStart, setCustomStart] = useState(daysAgo(30));
  const [customEnd,   setCustomEnd]   = useState(todayISO());

  const axisColor  = isDark ? '#475569' : '#94a3b8';
  const gridColor  = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
  const labelColor = isDark ? '#94a3b8' : '#64748b';

  const getRange = () => {
    if (preset !== null) {
      return { startDate: daysAgo(preset), endDate: todayISO() };
    }
    return { startDate: customStart, endDate: customEnd };
  };

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await analyticsAPI.dashboard(getRange());
      setData(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to load analytics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Refetch whenever preset or custom range changes
  useEffect(() => { fetchData(); }, [preset, customStart, customEnd]); // eslint-disable-line

  // ── Helpers ──────────────────────────────────────────────────────────────────

  const stats = data?.stats ?? {};
  const topContributorLabel = stats.topContributor
    ? `${stats.topContributor.email?.split('@')[0]} (${stats.topContributor.count})`
    : '—';

  const scrollToLeaderboard = () =>
    leaderboardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const statCards = [
    {
      label:    'Total Profiles',
      value:    stats.totalProfiles ?? 0,
      icon:     Users,
      gradient: 'bg-gradient-to-br from-blue-500 to-blue-700',
      delay:    0,
      onClick:  () => navigate('/engineers'),
    },
    {
      label:    'Profiles Added Today',
      value:    stats.profilesToday ?? 0,
      sub:      stats.profilesToday > 0 ? 'Today' : null,
      icon:     UserPlus,
      gradient: 'bg-gradient-to-br from-emerald-500 to-emerald-700',
      delay:    0.05,
      onClick:  () => stats.profilesToday > 0 && setTodayModal(true),
    },
    {
      label:    'Top Contributor',
      value:    stats.topContributor?.email?.split('@')[0] ?? '—',
      sub:      stats.topContributor ? `${stats.topContributor.count} profiles` : null,
      icon:     Trophy,
      gradient: 'bg-gradient-to-br from-amber-500 to-orange-600',
      delay:    0.1,
      onClick:  scrollToLeaderboard,
    },
    {
      label:    'Active Contributors',
      value:    stats.activeContributors ?? 0,
      icon:     Activity,
      gradient: 'bg-gradient-to-br from-purple-500 to-violet-700',
      delay:    0.15,
      onClick:  scrollToLeaderboard,
    },
  ];

  // ── Error state ──────────────────────────────────────────────────────────────

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-sm text-red-500">{error}</p>
        <button
          onClick={() => fetchData()}
          className="btn-primary text-sm px-4 py-2"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <>
    <div className="space-y-6 max-w-full pb-8">

      {/* ── Page header ──────────────────────────────────────────────────────── */}
      <motion.div {...fadeUp(0)} className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-th-fg tracking-tight">Analytics</h2>
          <p className="text-sm text-th-muted mt-1">Contributor activity and profile trends.</p>
        </div>
        <button
          onClick={() => fetchData(true)}
          disabled={refreshing || loading}
          className="flex items-center gap-2 text-xs font-medium text-th-muted hover:text-th-fg
                     bg-th-card border border-th-border rounded-lg px-3 py-2 transition-all
                     hover:border-blue-500/30 disabled:opacity-50"
        >
          <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </motion.div>

      {/* ── Stat cards ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map(card => (
          <StatCard key={card.label} {...card} loading={loading} />
        ))}
      </div>

      {/* ── Charts row ───────────────────────────────────────────────────────── */}
      <div>

        {/* Daily additions bar chart — full width */}
        <motion.div {...fadeUp(0.25)} className="glass rounded-2xl p-5">
          {/* Header + range controls */}
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <SectionHeading
              icon={Calendar}
              title="Daily Profile Additions"
              subtitle={
                preset !== null
                  ? `Last ${preset} days — total vs. contributor submissions`
                  : `${customStart} → ${customEnd}`
              }
            />
            <div className="flex flex-wrap items-center gap-2">
              {/* Preset buttons */}
              <div className="flex items-center bg-th-card border border-th-border rounded-lg p-0.5 gap-0.5">
                {PRESETS.map(p => (
                  <button
                    key={p.label}
                    onClick={() => { setPreset(p.days); }}
                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-md transition-all ${
                      preset === p.days
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-th-muted hover:text-th-fg'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Custom date inputs — shown only when Custom is selected */}
              {preset === null && (
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={customStart}
                    max={customEnd}
                    onChange={e => setCustomStart(e.target.value)}
                    className="text-[11px] bg-th-card border border-th-border text-th-fg rounded-lg px-2 py-1.5
                               focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50"
                  />
                  <span className="text-[11px] text-th-subtle">to</span>
                  <input
                    type="date"
                    value={customEnd}
                    min={customStart}
                    max={todayISO()}
                    onChange={e => setCustomEnd(e.target.value)}
                    className="text-[11px] bg-th-card border border-th-border text-th-fg rounded-lg px-2 py-1.5
                               focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50"
                  />
                </div>
              )}
            </div>
          </div>

          {loading ? (
            <div className="h-52 bg-th-card-alt animate-pulse rounded-xl" />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data?.dailyAdditions ?? []} barGap={4} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: axisColor }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: axisColor }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: gridColor }} />
                <Legend
                  wrapperStyle={{ fontSize: 11, color: labelColor }}
                  iconType="circle"
                  iconSize={8}
                />
                <Bar dataKey="total"          name="Total"        fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="byContributors" name="Contributors" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>

      </div>

      {/* ── Bottom row: Top contributors + Recent activity ────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">

        {/* Top contributors leaderboard */}
        <motion.div ref={leaderboardRef} {...fadeUp(0.35)} className="glass rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-th-border">
            <SectionHeading
              icon={Trophy}
              title="Contributor Leaderboard"
              subtitle="All-time profile submissions ranked"
            />
          </div>

          {loading ? (
            <div className="p-5 space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-6 h-6 bg-th-card-alt rounded-full animate-pulse" />
                  <div className="flex-1 h-4 bg-th-card-alt rounded animate-pulse" />
                  <div className="w-8 h-4 bg-th-card-alt rounded animate-pulse" />
                </div>
              ))}
            </div>
          ) : !data?.topContributors?.length ? (
            <div className="flex flex-col items-center justify-center py-12 text-th-subtle gap-2">
              <Trophy size={28} className="opacity-30" />
              <p className="text-xs">No contributor data yet</p>
            </div>
          ) : (
            <>
              {/* Mini bar chart */}
              <div className="px-5 pt-4">
                <ResponsiveContainer width="100%" height={120}>
                  <BarChart
                    layout="vertical"
                    data={data.topContributors.slice(0, 6)}
                    margin={{ left: 0, right: 8, top: 0, bottom: 0 }}
                  >
                    <XAxis type="number" hide />
                    <YAxis
                      type="category"
                      dataKey="email"
                      tickFormatter={v => v?.split('@')[0] ?? v}
                      tick={{ fontSize: 10, fill: axisColor }}
                      axisLine={false}
                      tickLine={false}
                      width={70}
                    />
                    <Tooltip
                      formatter={(v, n, p) => [v, p.payload.email]}
                      contentStyle={{ fontSize: 11 }}
                    />
                    <Bar dataKey="count" name="Profiles" radius={[0, 4, 4, 0]}>
                      {data.topContributors.slice(0, 6).map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Table */}
              <div className="divide-y divide-th-border">
                {data.topContributors.map((c, i) => (
                  <div key={c.id} className="flex items-center gap-3 px-5 py-3 hover:bg-th-hover transition-colors">
                    <div className="w-7 flex items-center justify-center flex-shrink-0">
                      <RankBadge rank={i + 1} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-th-fg truncate">{c.email?.split('@')[0] ?? '—'}</p>
                      <p className="text-[10px] text-th-subtle truncate">{c.email}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-bold text-th-fg tabular-nums">{c.count}</p>
                      <p className="text-[10px] text-th-subtle">profiles</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </motion.div>

        {/* Recent activity */}
        <motion.div {...fadeUp(0.4)} className="glass rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-th-border">
            <SectionHeading
              icon={Clock}
              title="Recent Activity"
              subtitle="Latest profiles added by contributors"
            />
          </div>

          {loading ? (
            <div className="p-5 space-y-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-th-card-alt rounded-full animate-pulse" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 bg-th-card-alt rounded w-3/4 animate-pulse" />
                    <div className="h-3 bg-th-card-alt rounded w-1/2 animate-pulse" />
                  </div>
                  <div className="w-16 h-3 bg-th-card-alt rounded animate-pulse" />
                </div>
              ))}
            </div>
          ) : !data?.recentActivity?.length ? (
            <div className="flex flex-col items-center justify-center py-12 text-th-subtle gap-2">
              <Activity size={28} className="opacity-30" />
              <p className="text-xs">No contributor activity yet</p>
            </div>
          ) : (
            <div className="divide-y divide-th-border">
              {data.recentActivity.map((eng, i) => {
                const initials = eng.name?.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() ?? '?';
                const hue      = (eng.name?.charCodeAt(0) ?? 0) % 360;
                const skill    = eng.primarySkill;
                const addedBy  = eng.createdBy?.email?.split('@')[0] ?? '—';
                const timeAgo  = formatTimeAgo(eng.createdAt);

                return (
                  <motion.div
                    key={String(eng._id)}
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04, duration: 0.2 }}
                    className="flex items-center gap-3 px-5 py-3.5 hover:bg-th-hover transition-colors"
                  >
                    {/* Avatar */}
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-white text-xs font-bold"
                      style={{ background: `hsl(${hue},60%,45%)` }}
                    >
                      {initials}
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-th-fg truncate">{eng.name}</p>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        {skill?.vendor && (
                          <span className="text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded-full">
                            {skill.vendor}
                          </span>
                        )}
                        <span className="text-[10px] text-th-subtle">by {addedBy}</span>
                      </div>
                    </div>

                    {/* Time */}
                    <p className="text-[10px] text-th-subtle flex-shrink-0">{timeAgo}</p>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>

    </div>

    {/* ── Today's Profiles modal ──────────────────────────────────────────────── */}
    <Modal
      open={todayModal}
      onClose={() => setTodayModal(false)}
      title={`Profiles Added Today (${data?.todayProfilesList?.length ?? 0})`}
      width="max-w-xl"
    >
      {!data?.todayProfilesList?.length ? (
        <p className="text-sm text-th-muted text-center py-8">No profiles added today.</p>
      ) : (
        <div className="divide-y divide-th-border -mx-6">
          {data.todayProfilesList.map((eng, i) => {
            const initials = eng.name?.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() ?? '?';
            const hue      = (eng.name?.charCodeAt(0) ?? 0) % 360;
            return (
              <motion.div
                key={String(eng._id)}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="flex items-center gap-3 px-6 py-3.5 hover:bg-th-hover transition-colors"
              >
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-white text-xs font-bold"
                  style={{ background: `hsl(${hue},60%,45%)` }}
                >
                  {initials}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-th-fg truncate">{eng.name}</p>
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    {eng.primarySkill?.vendor && (
                      <span className="text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded-full">
                        {eng.primarySkill.vendor}
                      </span>
                    )}
                    {eng.primarySkill?.category && (
                      <span className="text-[10px] text-th-subtle">{eng.primarySkill.category}</span>
                    )}
                    {eng.addedBy && (
                      <span className="text-[10px] text-th-subtle">by {eng.addedBy.split('@')[0]}</span>
                    )}
                  </div>
                </div>
                <div className="flex-shrink-0 text-right space-y-1">
                  <Badge color={eng.availability === 'Available' ? 'green' : 'yellow'}>
                    {eng.availability}
                  </Badge>
                  <p className="text-[10px] text-th-subtle">{eng.experienceYears}y exp</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </Modal>
    </>
  );
}

// ── Utility ───────────────────────────────────────────────────────────────────

function formatTimeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const m    = Math.floor(diff / 60000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}
