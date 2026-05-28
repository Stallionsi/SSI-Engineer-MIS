import { useState, useRef, useEffect } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// ── Reusable dropdown filter ──────────────────────────────────────────────────

function DropdownFilter({ title, options = [], selected = [], onChange, loading }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const toggle = value => {
    onChange(selected.includes(value) ? selected.filter(v => v !== value) : [...selected, value]);
  };

  const hasSelected = selected.length > 0;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap
          ${hasSelected
            ? 'border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-400'
            : 'border-th-border bg-th-card text-th-muted hover:text-th-fg hover:border-slate-400 dark:hover:border-slate-600 shadow-sm dark:shadow-none'
          }`}
      >
        {title}
        {hasSelected && (
          <span className="bg-blue-500/20 text-blue-600 dark:text-blue-300 text-[10px] px-1.5 rounded-full leading-4">
            {selected.length}
          </span>
        )}
        <ChevronDown size={11} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.12 }}
            className="absolute top-full mt-1.5 left-0 z-50 min-w-[180px] max-w-[220px]
                       bg-th-card border border-th-border rounded-xl
                       shadow-xl shadow-black/10 dark:shadow-black/60 overflow-hidden"
          >
            {loading ? (
              <div className="p-3 space-y-1.5">
                {[80, 60, 70, 55].map(w => (
                  <div key={w} className="h-3 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" style={{ width: `${w}%` }} />
                ))}
              </div>
            ) : options.length === 0 ? (
              <p className="text-xs text-th-subtle italic p-3">No options</p>
            ) : (
              <div className="p-1.5 max-h-60 overflow-y-auto space-y-0.5">
                {options.map(opt => (
                  <label
                    key={opt}
                    className="flex items-center gap-2 cursor-pointer group px-2 py-1.5 rounded-lg hover:bg-th-hover transition-colors"
                  >
                    <div
                      onClick={() => toggle(opt)}
                      className={`w-3.5 h-3.5 rounded flex-shrink-0 border transition-colors
                        ${selected.includes(opt)
                          ? 'bg-blue-500 border-blue-500'
                          : 'border-th-border group-hover:border-slate-400 dark:group-hover:border-slate-400'
                        }`}
                    >
                      {selected.includes(opt) && (
                        <svg viewBox="0 0 10 8" className="w-full h-full p-0.5" fill="none">
                          <path d="M1 4l3 3 5-6" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </div>
                    <span
                      onClick={() => toggle(opt)}
                      className={`text-xs truncate transition-colors
                        ${selected.includes(opt)
                          ? 'text-th-fg'
                          : 'text-th-muted group-hover:text-th-fg'
                        }`}
                      title={opt}
                    >
                      {opt}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Experience range dropdown ─────────────────────────────────────────────────

function ExpFilter({ minExp, maxExp, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const hasValue = minExp !== undefined || maxExp !== undefined;

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap
          ${hasValue
            ? 'border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-400'
            : 'border-th-border bg-th-card text-th-muted hover:text-th-fg hover:border-slate-400 dark:hover:border-slate-600 shadow-sm dark:shadow-none'
          }`}
      >
        Experience
        {hasValue && (
          <span className="bg-blue-500/20 text-blue-600 dark:text-blue-300 text-[10px] px-1.5 rounded-full leading-4">✓</span>
        )}
        <ChevronDown size={11} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.12 }}
            className="absolute top-full mt-1.5 left-0 z-50 w-52
                       bg-th-card border border-th-border rounded-xl
                       shadow-xl shadow-black/10 dark:shadow-black/60 p-3"
          >
            <p className="text-[10px] font-semibold text-th-subtle uppercase tracking-wider mb-2">
              Experience (yrs)
            </p>
            <div className="flex items-center gap-2">
              <input
                type="number" min="0" placeholder="Min"
                value={minExp ?? ''}
                onChange={e => onChange({ minExp: e.target.value || undefined })}
                className="input-base text-xs w-full py-1.5"
              />
              <span className="text-th-subtle text-xs flex-shrink-0">–</span>
              <input
                type="number" min="0" placeholder="Max"
                value={maxExp ?? ''}
                onChange={e => onChange({ maxExp: e.target.value || undefined })}
                className="input-base text-xs w-full py-1.5"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main FilterPanel (horizontal bar) ────────────────────────────────────────

/**
 * Props:
 *   options      — { categories, vendors, products }
 *   filters      — { engineerType, category, vendor, product, availability, minExp, maxExp }
 *   onChange     — (partialUpdate) => void
 *   loading      — boolean
 *   activeCount  — number of active filters
 *   onClear      — () => void
 */
export default function FilterPanel({ options = {}, filters = {}, onChange, loading, activeCount = 0, onClear }) {
  const AVAILABILITY_OPTIONS = [
    'Available', 'On Project', 'In Notice Period',
    'On Bench', 'On Leave', 'Resigned', 'Other',
  ];

  const engineerType = filters.engineerType ?? 'all';

  return (
    <div className="flex items-center gap-2 flex-wrap">

      {/* ── Engineer Type segmented control ── */}
      <div className="flex items-center bg-th-card border border-th-border rounded-lg p-0.5 gap-0.5 shadow-sm dark:shadow-none">
        {[
          { value: 'all', label: 'All'     },
          { value: 'IN',  label: '🇮🇳 Indian' },
          { value: 'US',  label: '🇺🇸 US'     },
        ].map(opt => (
          <button
            key={opt.value}
            onClick={() => onChange({ engineerType: opt.value })}
            className={`text-xs px-2.5 py-1 rounded-md transition-all font-medium whitespace-nowrap
              ${engineerType === opt.value
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-th-muted hover:text-th-fg'
              }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* ── Availability ── */}
      <DropdownFilter
        title="Availability"
        options={AVAILABILITY_OPTIONS}
        selected={filters.availability ?? []}
        onChange={v => onChange({ availability: v })}
        loading={false}
      />

      {/* ── Vendor ── */}
      <DropdownFilter
        title="Vendor"
        options={options.vendors ?? []}
        selected={filters.vendor ?? []}
        onChange={v => onChange({ vendor: v })}
        loading={loading}
      />

      {/* ── Technology ── */}
      <DropdownFilter
        title="Technology"
        options={options.categories ?? []}
        selected={filters.category ?? []}
        onChange={v => onChange({ category: v })}
        loading={loading}
      />

      {/* ── Sub Technology ── */}
      <DropdownFilter
        title="Sub Tech"
        options={options.products ?? []}
        selected={filters.product ?? []}
        onChange={v => onChange({ product: v })}
        loading={loading}
      />

      {/* ── Experience range ── */}
      <ExpFilter
        minExp={filters.minExp}
        maxExp={filters.maxExp}
        onChange={onChange}
      />

      {/* ── Clear all ── */}
      {activeCount > 0 && (
        <button
          onClick={onClear}
          className="flex items-center gap-1 text-xs text-th-muted hover:text-red-500 dark:hover:text-red-400 px-2 py-1.5 rounded-lg hover:bg-th-hover transition-colors"
        >
          <X size={11} /> Clear all
        </button>
      )}
    </div>
  );
}
