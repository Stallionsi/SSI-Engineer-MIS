import { motion } from 'framer-motion';

export default function StatCard({ label, value, icon: Icon, color = 'blue', loading }) {
  const COLORS = {
    blue:   { bg: 'bg-blue-500/10',   border: 'border-blue-500/20',   text: 'text-blue-400',   icon: 'bg-blue-500/20' },
    green:  { bg: 'bg-emerald-500/10',border: 'border-emerald-500/20',text: 'text-emerald-400',icon: 'bg-emerald-500/20' },
    purple: { bg: 'bg-purple-500/10', border: 'border-purple-500/20', text: 'text-purple-400', icon: 'bg-purple-500/20' },
    amber:  { bg: 'bg-amber-500/10',  border: 'border-amber-500/20',  text: 'text-amber-400',  icon: 'bg-amber-500/20' },
  };
  const c = COLORS[color];

  return (
    <motion.div
      whileHover={{ y: -2, scale: 1.01 }}
      transition={{ duration: 0.15 }}
      className={`glass rounded-xl p-5 border ${c.border} ${c.bg}`}
    >
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">{label}</span>
        <div className={`w-9 h-9 rounded-lg ${c.icon} flex items-center justify-center`}>
          <Icon size={16} className={c.text} />
        </div>
      </div>

      {loading ? (
        <div className="h-8 w-16 bg-slate-800 rounded animate-pulse" />
      ) : (
        <motion.p
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className={`text-3xl font-bold ${c.text}`}
        >
          {value ?? '—'}
        </motion.p>
      )}
    </motion.div>
  );
}
