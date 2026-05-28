import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload as UploadIcon, FileSpreadsheet, X,
  CheckCircle, AlertCircle, Info, Layers, ChevronDown, Download,
  Users, ExternalLink, FileDown,
} from 'lucide-react';
import { uploadAPI, engineersAPI } from '../services/api';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import toast from 'react-hot-toast';

const formatBytes = b =>
  b < 1024 ? `${b} B`
  : b < 1024 ** 2 ? `${(b / 1024).toFixed(1)} KB`
  : `${(b / 1024 ** 2).toFixed(1)} MB`;

// ── Per-sheet row ─────────────────────────────────────────────────────────────

const STATUS_STYLE = {
  inserted: { dot: 'bg-emerald-500', text: 'text-emerald-400', label: 'Added'   },
  updated:  { dot: 'bg-blue-500',    text: 'text-blue-400',    label: 'Updated' },
  skipped:  { dot: 'bg-th-muted',   text: 'text-th-muted',   label: 'Skipped' },
  error:    { dot: 'bg-red-500',     text: 'text-red-400',     label: 'Error'   },
};

function SheetRow({ sheet }) {
  const [open, setOpen]       = useState(false);
  const [filter, setFilter]   = useState('all'); // all | inserted | updated | skipped | error
  const [page, setPage]       = useState(0);

  const records    = sheet.records ?? [];
  const PAGE_SIZE  = 20;

  const filtered = filter === 'all' ? records : records.filter(r => r.status === filter);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const visible    = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const counts = records.reduce((acc, r) => {
    acc[r.status] = (acc[r.status] ?? 0) + 1;
    return acc;
  }, {});

  const tabs = [
    { key: 'all',      label: 'All',     count: records.length },
    { key: 'inserted', label: 'Added',   count: counts.inserted ?? 0 },
    { key: 'updated',  label: 'Updated', count: counts.updated  ?? 0 },
    { key: 'skipped',  label: 'Skipped', count: counts.skipped  ?? 0 },
    { key: 'error',    label: 'Errors',  count: counts.error    ?? 0 },
  ].filter(t => t.key === 'all' || t.count > 0);

  return (
    <div className="border border-th-border rounded-lg overflow-hidden">
      {/* Header row */}
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-th-hover transition-colors text-left"
      >
        <Layers size={13} className="text-purple-400 shrink-0" />
        <span className="flex-1 text-sm font-medium text-th-fg2 truncate">{sheet.sheet}</span>

        <div className="flex items-center gap-2 text-xs shrink-0">
          <span className="text-th-muted">{sheet.total} rows</span>
          {(sheet.inserted ?? 0) > 0 && (
            <span className="bg-emerald-500/15 text-emerald-400 px-1.5 py-0.5 rounded">
              +{sheet.inserted}
            </span>
          )}
          {(sheet.updated ?? 0) > 0 && (
            <span className="bg-blue-500/15 text-blue-400 px-1.5 py-0.5 rounded">
              ~{sheet.updated}
            </span>
          )}
          {(sheet.skipped ?? 0) > 0 && (
            <span className="bg-slate-700 text-th-muted px-1.5 py-0.5 rounded">
              skip {sheet.skipped}
            </span>
          )}
          {(sheet.errors?.length ?? 0) > 0 && (
            <span className="bg-red-500/15 text-red-400 px-1.5 py-0.5 rounded">
              {sheet.errors.length} err
            </span>
          )}
        </div>

        <ChevronDown size={13} className={`text-th-subtle transition-transform shrink-0 ${open ? 'rotate-180' : ''}`} />
      </button>

      {/* Expandable detail */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-th-border"
          >
            {/* Filter tabs */}
            <div className="flex gap-1 px-3 pt-3 pb-2 flex-wrap">
              {tabs.map(t => (
                <button
                  key={t.key}
                  onClick={() => { setFilter(t.key); setPage(0); }}
                  className={`text-[10px] px-2 py-1 rounded transition-colors ${
                    filter === t.key
                      ? 'bg-blue-600 text-white'
                      : 'bg-th-card-alt text-th-muted hover:text-th-fg2'
                  }`}
                >
                  {t.label} ({t.count})
                </button>
              ))}
            </div>

            {/* Records table */}
            {records.length === 0 ? (
              <p className="text-xs text-th-subtle px-4 pb-3">No record details available.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-th-subtle uppercase tracking-wider border-b border-th-border/60">
                      <th className="text-left px-3 py-2 font-medium w-8">Row</th>
                      <th className="text-left px-3 py-2 font-medium">Name</th>
                      <th className="text-left px-3 py-2 font-medium">Vendor</th>
                      <th className="text-left px-3 py-2 font-medium">Technology</th>
                      <th className="text-left px-3 py-2 font-medium">Sub Tech</th>
                      <th className="text-right px-3 py-2 font-medium">Exp</th>
                      <th className="text-right px-3 py-2 font-medium">Rate</th>
                      <th className="text-left px-3 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((r, i) => {
                      const s = STATUS_STYLE[r.status] ?? STATUS_STYLE.skipped;
                      return (
                        <tr key={i} className="border-b border-th-border/30 hover:bg-th-hover transition-colors">
                          <td className="px-3 py-1.5 text-slate-700">{r.row ?? '—'}</td>
                          <td className="px-3 py-1.5 font-medium text-th-fg2 max-w-[140px] truncate">{r.name}</td>
                          <td className="px-3 py-1.5 text-th-muted">{r.vendor}</td>
                          <td className="px-3 py-1.5 text-th-muted">{r.category}</td>
                          <td className="px-3 py-1.5 text-th-subtle">{r.product ?? '—'}</td>
                          <td className="px-3 py-1.5 text-right text-th-muted">{r.exp != null ? `${r.exp}y` : '—'}</td>
                          <td className="px-3 py-1.5 text-right text-th-muted">{r.rate ? `₹${Number(r.rate).toLocaleString()}` : '—'}</td>
                          <td className="px-3 py-1.5">
                            <div className="flex items-center gap-1.5">
                              <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                              <span className={s.text}>{s.label}</span>
                              {r.note && <span className="text-th-subtle truncate max-w-[80px]" title={r.note}>· {r.note}</span>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-3 py-2 border-t border-th-border/60">
                <span className="text-[10px] text-th-subtle">
                  Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)} of {filtered.length}
                </span>
                <div className="flex gap-1">
                  <button
                    disabled={page === 0}
                    onClick={() => setPage(p => p - 1)}
                    className="text-[10px] px-2 py-1 rounded bg-th-card-alt text-th-muted hover:text-th-fg2 disabled:opacity-30"
                  >
                    ← Prev
                  </button>
                  <button
                    disabled={page >= totalPages - 1}
                    onClick={() => setPage(p => p + 1)}
                    className="text-[10px] px-2 py-1 rounded bg-th-card-alt text-th-muted hover:text-th-fg2 disabled:opacity-30"
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Result panel ──────────────────────────────────────────────────────────────

// ── Uploaded engineers preview ────────────────────────────────────────────────

const availBadge = v => ({
  'Available':         'green',
  'On Project':        'blue',
  'In Notice Period':  'yellow',
  'On Bench':          'slate',
  'On Leave':          'yellow',
  'Resigned':          'red',
}[v] ?? 'slate');

function UploadedEngineersPreview({ ids }) {
  const [engineers, setEngineers]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [showAll, setShowAll]       = useState(false);

  useEffect(() => {
    if (!ids?.length) { setLoading(false); return; }

    // Fetch by passing IDs as a comma list; backend getAll supports ?ids= param
    engineersAPI.getAll({ ids: ids.join(','), limit: ids.length })
      .then(r => setEngineers(r.data.data ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [ids]);

  if (!ids?.length) return null;

  const visible = showAll ? engineers : engineers.slice(0, 10);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-xl overflow-hidden border border-slate-700/40"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-th-border">
        <div className="flex items-center gap-2">
          <Users size={13} className="text-emerald-400" />
          <span className="text-sm font-medium text-th-fg2">
            Uploaded Engineers
          </span>
          <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded-full font-medium">
            {ids.length}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="p-4 space-y-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-8 bg-white/5 rounded animate-pulse" />
          ))}
        </div>
      ) : engineers.length === 0 ? (
        <p className="text-sm text-th-muted p-4">No engineer data found.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-th-border text-th-muted uppercase tracking-wider">
                  <th className="text-left px-4 py-2 font-medium">#</th>
                  <th className="text-left px-4 py-2 font-medium">Name</th>
                  <th className="text-left px-4 py-2 font-medium">Vendor</th>
                  <th className="text-left px-4 py-2 font-medium">Technology</th>
                  <th className="text-left px-4 py-2 font-medium">Sub Technology</th>
                  <th className="text-right px-4 py-2 font-medium">Exp</th>
                  <th className="text-right px-4 py-2 font-medium">Rate</th>
                  <th className="text-left px-4 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((eng, i) => {
                  const skill = eng.skills?.[0];
                  return (
                    <tr key={eng._id} className="border-b border-th-border/40 hover:bg-th-hover transition-colors">
                      <td className="px-4 py-2 text-th-subtle">{i + 1}</td>
                      <td className="px-4 py-2">
                        <p className="font-medium text-th-fg2">{eng.name}</p>
                        {eng.linkedin && (
                          <a href={eng.linkedin.startsWith('http') ? eng.linkedin : `https://${eng.linkedin}`}
                            target="_blank" rel="noopener noreferrer"
                            className="text-[10px] text-blue-500 hover:underline flex items-center gap-0.5 mt-0.5"
                            onClick={e => e.stopPropagation()}>
                            LinkedIn <ExternalLink size={8} />
                          </a>
                        )}
                      </td>
                      <td className="px-4 py-2 text-th-muted">{skill?.vendor ?? '—'}</td>
                      <td className="px-4 py-2 text-th-muted">{skill?.category ?? '—'}</td>
                      <td className="px-4 py-2 text-th-muted">{skill?.product ?? '—'}</td>
                      <td className="px-4 py-2 text-right text-th-muted">
                        {eng.experienceYears != null ? `${eng.experienceYears}y` : '—'}
                      </td>
                      <td className="px-4 py-2 text-right text-th-muted">
                        {eng.rate ? `₹${eng.rate.toLocaleString()}` : '—'}
                      </td>
                      <td className="px-4 py-2">
                        <Badge color={availBadge(eng.availability)} size="sm">
                          {eng.availability ?? '—'}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {engineers.length > 10 && (
            <div className="px-4 py-3 border-t border-th-border">
              <button
                onClick={() => setShowAll(v => !v)}
                className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
              >
                {showAll ? 'Show less' : `Show all ${engineers.length} engineers`}
              </button>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}

// ── Result panel ──────────────────────────────────────────────────────────────

function ResultPanel({ result }) {
  const { dryRun, total, inserted, updated, skipped, errors, sheets, insertedIds } = result;
  const isMultiSheet = sheets?.length > 0;
  const errorCount   = errors?.length ?? 0;
  const accounted    = (inserted ?? 0) + (updated ?? 0) + (skipped ?? 0) + errorCount;
  const isBalanced   = accounted === (total ?? 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Aggregate summary */}
      <div className="glass rounded-xl p-5 border border-slate-700/50">
        <div className="flex items-center gap-3 mb-4">
          <CheckCircle size={18} className="text-emerald-400 shrink-0" />
          <div>
            <p className="text-sm font-medium text-th-fg2">
              {dryRun ? 'Dry-run complete — no data was written' : 'Upload complete'}
            </p>
            <p className="text-xs text-th-muted mt-0.5">
              {isMultiSheet
                ? <>{sheets.length} sheet{sheets.length > 1 ? 's' : ''} processed · Engineers</>
                : 'Engineers'}
              {!isBalanced && (
                <span className="ml-2 text-yellow-500">· ⚠ {total - accounted} rows unaccounted</span>
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total Rows',      value: total      ?? 0, color: 'text-th-fg2',   title: 'Rows parsed from file' },
            { label: 'Engineers Added', value: inserted   ?? 0, color: 'text-emerald-400', title: 'New engineer records created' },
            { label: 'Updated',         value: updated    ?? 0, color: 'text-blue-400',    title: 'Existing engineers updated' },
            { label: 'Skipped',         value: skipped    ?? 0, color: 'text-th-muted',   title: 'Duplicate engineers skipped (same name + vendor + category)' },
          ].map(s => (
            <div key={s.label} title={s.title} className="bg-th-card-alt rounded-lg p-3 text-center cursor-help">
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-th-subtle mt-0.5 uppercase tracking-wider leading-tight">{s.label}</p>
            </div>
          ))}
        </div>

        <p className="text-[10px] text-slate-700 mt-3 text-center">
          {inserted ?? 0} added + {updated ?? 0} updated + {skipped ?? 0} skipped + {errorCount} errors = {accounted} / {total ?? 0} rows
        </p>
      </div>

      {/* Per-sheet breakdown (XLSX only) */}
      {isMultiSheet && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-th-muted uppercase tracking-wider px-1">Sheet Breakdown</p>
          {sheets.map(sheet => (
            <SheetRow key={sheet.sheet} sheet={sheet} />
          ))}
        </div>
      )}

      {/* Aggregate errors (CSV / single-sheet path) */}
      {!isMultiSheet && errors?.length > 0 && (
        <div className="glass rounded-xl p-4 border border-red-500/20 bg-red-500/5">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle size={14} className="text-red-400" />
            <p className="text-sm font-medium text-red-400">
              {errors.length} row{errors.length > 1 ? 's' : ''} had issues
            </p>
          </div>
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {errors.map((e, i) => (
              <div key={i} className="text-xs text-th-muted bg-th-card-alt rounded px-3 py-1.5">
                <span className="text-th-muted">Row {e.row}:</span> {e.message}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Uploaded engineers preview */}
      {!dryRun && insertedIds?.length > 0 && (
        <UploadedEngineersPreview ids={insertedIds} />
      )}
    </motion.div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function Upload() {
  const [file, setFile]                   = useState(null);
  const [dragging, setDragging]           = useState(false);
  const [dryRun, setDryRun]               = useState(false);
  const [updateExisting, setUpdateExisting] = useState(false);
  const [uploading, setUploading]         = useState(false);
  const [result, setResult]               = useState(null);
  const [downloading, setDownloading]     = useState(false);
  const [exporting, setExporting]         = useState(false);
  const inputRef                          = useRef();

  const handleDownloadTemplate = async () => {
    setDownloading(true);
    try {
      const res = await uploadAPI.template();
      const url = URL.createObjectURL(res.data);
      const a   = document.createElement('a');
      a.href     = url;
      a.download = 'engineer_upload_template.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download template');
    } finally {
      setDownloading(false);
    }
  };

  const isXLSX = file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls'));

  const acceptFile = f => {
    const ok = f && (f.name.endsWith('.csv') || f.name.endsWith('.xlsx') || f.name.endsWith('.xls'));
    if (!ok)                          { toast.error('Only .csv and .xlsx files are supported'); return; }
    if (f.size > 5 * 1024 * 1024)    { toast.error('File must be under 5 MB'); return; }
    setFile(f);
    setResult(null);
  };

  const onDrop = useCallback(e => {
    e.preventDefault();
    setDragging(false);
    acceptFile(e.dataTransfer.files[0]);
  }, []);

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setResult(null);
    try {
      const res = await uploadAPI.upload(file, {
        dryRun:      dryRun      ? 'true'   : 'false',
        onDuplicate: updateExisting ? 'update' : 'skip',
      });
      setResult(res.data);
      toast.success(dryRun ? 'Dry-run complete' : 'File processed successfully');
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const reset = () => { setFile(null); setResult(null); };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await engineersAPI.export();
      const url = URL.createObjectURL(res.data);
      const a   = document.createElement('a');
      a.href     = url;
      a.download = `engineers_${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Export failed');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-white">Upload Data</h2>
          <p className="text-sm text-th-muted mt-0.5">Import engineers from multi-sheet Excel files, or skill templates from CSV</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            loading={exporting}
            onClick={handleExport}
          >
            <FileDown size={13} className="mr-1.5" />
            Export XLSX
          </Button>
          <Button
            variant="secondary"
            size="sm"
            loading={downloading}
            onClick={handleDownloadTemplate}
          >
            <Download size={13} className="mr-1.5" />
            Download Template
          </Button>
        </div>
      </div>

      {/* Info banner */}
      <div className="glass rounded-xl p-4 border border-blue-500/10 bg-blue-500/5 flex gap-3">
        <Info size={14} className="text-blue-400 shrink-0 mt-0.5" />
        <div className="text-xs text-th-muted leading-relaxed space-y-1">
          <p>
            Required columns: <span className="text-th-fg2">Vendor · Technology · Name · Experience · Rate</span>.
            Optional: Sub Technology · Communication · Attitude · Linkedin Profile · Remark.
          </p>
          <p>
            <span className="text-th-fg2">Multiple rows with the same Name</span> are merged into one engineer with multiple skills.
            If Vendor is blank, the sheet name is used as the Vendor.
          </p>
          <p>Use <span className="text-th-fg2">Dry Run</span> to preview changes without writing to the database.</p>
        </div>
      </div>

      {/* Drop zone */}
      <div
        onClick={() => inputRef.current?.click()}
        onDrop={onDrop}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        className={`relative border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors
          ${dragging
            ? 'border-blue-500 bg-blue-500/10'
            : 'border-slate-700 hover:border-slate-600 bg-slate-900/30 hover:bg-th-hover'}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          className="hidden"
          onChange={e => acceptFile(e.target.files[0])}
        />

        <AnimatePresence mode="wait">
          {file ? (
            <motion.div
              key="file"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col items-center gap-3"
              onClick={e => e.stopPropagation()}
            >
              <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center">
                <FileSpreadsheet size={24} className="text-emerald-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-th-fg2">{file.name}</p>
                <p className="text-xs text-th-muted mt-0.5">
                  {formatBytes(file.size)}
                  {isXLSX && <span className="ml-2 text-purple-400">· multi-sheet mode</span>}
                </p>
              </div>
              <button
                onClick={reset}
                className="text-xs text-th-muted hover:text-th-fg2 flex items-center gap-1 transition-colors"
              >
                <X size={12} /> Remove
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-3"
            >
              <div className="w-14 h-14 bg-slate-800 rounded-2xl flex items-center justify-center">
                <UploadIcon size={24} className="text-th-muted" />
              </div>
              <div>
                <p className="text-sm font-medium text-th-fg2">Drop your file here</p>
                <p className="text-xs text-th-subtle mt-0.5">or click to browse · CSV, XLSX · max 5 MB</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Options + Upload button */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4 flex-wrap">
          {/* Dry Run toggle */}
          <label className="flex items-center gap-2 cursor-pointer select-none group">
            <div
              onClick={() => setDryRun(v => !v)}
              className={`w-9 rounded-full relative transition-colors cursor-pointer ${dryRun ? 'bg-blue-600' : 'bg-slate-700'}`}
              style={{ height: '20px' }}
            >
              <motion.div
                animate={{ x: dryRun ? 18 : 2 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                className="absolute top-0.5 w-3.5 h-3.5 bg-white rounded-full shadow"
              />
            </div>
            <span className="text-sm text-th-muted group-hover:text-th-fg2 transition-colors">
              Dry Run <span className="text-xs text-th-subtle">(preview)</span>
            </span>
          </label>

          {/* Update existing toggle */}
          <label className="flex items-center gap-2 cursor-pointer select-none group">
            <div
              onClick={() => setUpdateExisting(v => !v)}
              className={`w-9 rounded-full relative transition-colors cursor-pointer ${updateExisting ? 'bg-amber-600' : 'bg-slate-700'}`}
              style={{ height: '20px' }}
            >
              <motion.div
                animate={{ x: updateExisting ? 18 : 2 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                className="absolute top-0.5 w-3.5 h-3.5 bg-white rounded-full shadow"
              />
            </div>
            <span className="text-sm text-th-muted group-hover:text-th-fg2 transition-colors">
              Update existing <span className="text-xs text-th-subtle">(overwrite)</span>
            </span>
          </label>
        </div>

        <Button onClick={handleUpload} loading={uploading} disabled={!file}>
          <UploadIcon size={14} className="mr-1.5" />
          {dryRun ? 'Run Preview' : 'Upload & Process'}
        </Button>
      </div>

      {/* Progress bar */}
      {uploading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass rounded-xl p-4"
        >
          <p className="text-xs text-th-muted mb-2">Processing file…</p>
          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-blue-500 rounded-full"
              initial={{ width: '0%' }}
              animate={{ width: '90%' }}
              transition={{ duration: 2, ease: 'easeOut' }}
            />
          </div>
        </motion.div>
      )}

      {/* Result panel */}
      {result && <ResultPanel result={result} />}
    </div>
  );
}
