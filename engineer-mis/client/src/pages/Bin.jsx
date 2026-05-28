import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trash2, RotateCcw, AlertTriangle, ChevronLeft, ChevronRight, X,
} from 'lucide-react';
import { engineersAPI } from '../services/api';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { TableSkeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/shared/EmptyState';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import toast from 'react-hot-toast';

const LIMIT = 20;

const availBadge = v => ({
  Available: 'green', 'On Project': 'blue',
  'In Notice Period': 'yellow', 'On Bench': 'yellow',
  'On Leave': 'slate', Resigned: 'red',
}[v] ?? 'slate');

const fmt = d => d
  ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  : '—';

export default function Bin() {
  const [engineers, setEngineers]   = useState([]);
  const [total, setTotal]           = useState(0);
  const [page, setPage]             = useState(1);
  const [loading, setLoading]       = useState(true);

  const [restoreTarget, setRestoreTarget]   = useState(null);
  const [deleteTarget, setDeleteTarget]     = useState(null);
  const [showEmptyConfirm, setShowEmptyConfirm] = useState(false);
  const [acting, setActing]                 = useState(false);

  const fetchBin = useCallback(() => {
    setLoading(true);
    engineersAPI.getBin({ page, limit: LIMIT })
      .then(r => { setEngineers(r.data.data ?? []); setTotal(r.data.count ?? 0); })
      .catch(() => toast.error('Failed to load bin'))
      .finally(() => setLoading(false));
  }, [page]);

  useEffect(() => { fetchBin(); }, [fetchBin]);

  const handleRestore = async () => {
    setActing(true);
    try {
      await engineersAPI.restore(restoreTarget._id);
      toast.success(`${restoreTarget.name} restored`);
      setRestoreTarget(null);
      fetchBin();
    } catch { toast.error('Restore failed'); }
    finally  { setActing(false); }
  };

  const handlePermanentDelete = async () => {
    setActing(true);
    try {
      await engineersAPI.permanentDelete(deleteTarget._id);
      toast.success('Permanently deleted');
      setDeleteTarget(null);
      fetchBin();
    } catch { toast.error('Delete failed'); }
    finally  { setActing(false); }
  };

  const handleEmptyBin = async () => {
    setActing(true);
    try {
      await engineersAPI.emptyBin();
      toast.success('Bin emptied');
      setShowEmptyConfirm(false);
      setPage(1);
      fetchBin();
    } catch { toast.error('Failed to empty bin'); }
    finally  { setActing(false); }
  };

  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  return (
    <div className="space-y-5 max-w-5xl">

      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-th-fg flex items-center gap-2">
            <Trash2 size={18} className="text-red-500 dark:text-red-400" />
            Bin
          </h2>
          <p className="text-sm text-th-muted mt-0.5">
            {loading ? 'Loading…' : `${total} deleted engineer${total !== 1 ? 's' : ''} — restore or permanently delete`}
          </p>
        </div>
        {total > 0 && (
          <button
            onClick={() => setShowEmptyConfirm(true)}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-red-500/30 text-red-500 dark:text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <X size={12} /> Empty Bin
          </button>
        )}
      </div>

      {/* Warning banner */}
      <div className="flex gap-3 bg-amber-500/5 border border-amber-500/20 rounded-xl px-4 py-3">
        <AlertTriangle size={14} className="text-amber-500 dark:text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs text-th-muted">
          Engineers in the bin are <span className="text-th-fg2">not visible</span> on the dashboard or in search.
          Restore them to bring them back, or permanently delete to free up space.
        </p>
      </div>

      {/* Table */}
      <div className="glass rounded-xl overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : engineers.length === 0 ? (
          <EmptyState
            title="Bin is empty"
            description="Deleted engineers will appear here. You can restore or permanently delete them."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-th-border text-xs text-th-subtle uppercase tracking-wider">
                  <th className="text-left px-4 py-3 font-medium">Name</th>
                  <th className="text-left px-4 py-3 font-medium">Primary Skill</th>
                  <th className="text-right px-4 py-3 font-medium">Exp</th>
                  <th className="text-right px-4 py-3 font-medium">Rate/hr</th>
                  <th className="text-left px-4 py-3 font-medium">Deleted On</th>
                  <th className="px-4 py-3 w-36" />
                </tr>
              </thead>
              <tbody>
                <AnimatePresence mode="popLayout">
                  {engineers.map((eng, i) => {
                    const primary = eng.skills?.[0];
                    return (
                      <motion.tr
                        key={eng._id}
                        layout
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ delay: i * 0.02 }}
                        className="border-b border-th-border hover:bg-th-hover transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="font-medium text-th-muted">{eng.name}</div>
                          {eng.availability && (
                            <Badge color={availBadge(eng.availability)} size="sm" className="mt-1">
                              {eng.availability}
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {primary ? (
                            <>
                              <div className="text-th-muted text-sm">{primary.product || primary.category}</div>
                              <div className="text-xs text-th-subtle mt-0.5">{primary.vendor} · {primary.category}</div>
                            </>
                          ) : <span className="text-th-subtle">—</span>}
                        </td>
                        <td className="px-4 py-3 text-right text-th-muted">
                          {eng.experienceYears != null ? `${eng.experienceYears} yr` : '—'}
                        </td>
                        <td className="px-4 py-3 text-right text-th-muted">
                          {eng.rate ? `₹${eng.rate.toLocaleString()}` : '—'}
                        </td>
                        <td className="px-4 py-3 text-xs text-th-subtle">{fmt(eng.deletedAt)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 justify-end">
                            <button
                              onClick={() => setRestoreTarget(eng)}
                              className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 px-2 py-1 rounded hover:bg-emerald-500/10 transition-colors"
                            >
                              <RotateCcw size={11} /> Restore
                            </button>
                            <button
                              onClick={() => setDeleteTarget(eng)}
                              className="text-xs text-red-500 dark:text-red-400 hover:text-red-600 dark:hover:text-red-300 px-2 py-1 rounded hover:bg-red-500/10 transition-colors"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-th-muted text-xs">Page {page} of {totalPages} · {total} records</span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={page === 1 || loading} onClick={() => setPage(p => p - 1)}>
              <ChevronLeft size={14} />
            </Button>
            <Button variant="secondary" size="sm" disabled={page === totalPages || loading} onClick={() => setPage(p => p + 1)}>
              <ChevronRight size={14} />
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!restoreTarget}
        onClose={() => setRestoreTarget(null)}
        onConfirm={handleRestore}
        loading={acting}
        title={`Restore ${restoreTarget?.name}?`}
        description="The engineer will be moved back to the active list."
        confirmLabel="Restore"
        confirmColor="green"
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handlePermanentDelete}
        loading={acting}
        title={`Permanently delete ${deleteTarget?.name}?`}
        description="This cannot be undone. The record will be gone forever."
      />

      <ConfirmDialog
        open={showEmptyConfirm}
        onClose={() => setShowEmptyConfirm(false)}
        onConfirm={handleEmptyBin}
        loading={acting}
        title="Empty the bin?"
        description={`This will permanently delete all ${total} engineers in the bin. This cannot be undone.`}
      />
    </div>
  );
}
