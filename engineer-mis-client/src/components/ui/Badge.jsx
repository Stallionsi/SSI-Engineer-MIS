const COLORS = {
  blue:    'bg-blue-500/15 text-blue-600 border-blue-500/20 dark:text-blue-400',
  green:   'bg-emerald-500/15 text-emerald-600 border-emerald-500/20 dark:text-emerald-400',
  yellow:  'bg-amber-500/15 text-amber-600 border-amber-500/20 dark:text-amber-400',
  red:     'bg-red-500/15 text-red-600 border-red-500/20 dark:text-red-400',
  purple:  'bg-purple-500/15 text-purple-600 border-purple-500/20 dark:text-purple-400',
  slate:   'bg-slate-200/80 text-slate-600 border-slate-300/50 dark:bg-slate-700/50 dark:text-slate-400 dark:border-slate-600/30',
};

export default function Badge({ children, color = 'slate', size, className = '' }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium
      border ${COLORS[color]} ${className}`}>
      {children}
    </span>
  );
}
