import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, ChevronRight } from 'lucide-react';
import { techAPI, vendorsAPI } from '../services/api';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import Badge from '../components/ui/Badge';
import { TableSkeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/shared/EmptyState';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import toast from 'react-hot-toast';

const EMPTY_FORM = { name: '', vendor: '', parent: '', category: '' };

const CATEGORY_OPTS = ['', 'Frontend', 'Backend', 'Mobile', 'Database', 'DevOps', 'Cloud', 'AI/ML', 'Security', 'Networking', 'Other'];
const CATEGORY_COLORS = {
  Frontend: 'blue', Backend: 'green', Mobile: 'purple', Database: 'yellow',
  DevOps: 'red', Cloud: 'blue', 'AI/ML': 'purple', Security: 'red',
  Networking: 'blue', Other: 'slate',
};

export default function Technologies() {
  const [hierarchy, setHierarchy] = useState([]);  // vendor → tech → subtech tree
  const [vendors, setVendors]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing]     = useState(null);
  const [form, setForm]           = useState(EMPTY_FORM);
  const [saving, setSaving]       = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting]         = useState(false);

  // Top-level techs for the selected vendor (used in the "Parent" dropdown when adding sub-tech)
  const [parentOptions, setParentOptions] = useState([]);

  const fetchAll = useCallback(() => {
    setLoading(true);
    techAPI.getHierarchy()
      .then(r => setHierarchy(r.data.data ?? []))
      .catch(() => toast.error('Failed to load technologies'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchAll();
    vendorsAPI.getAll().then(r => setVendors(r.data.data ?? r.data ?? [])).catch(() => {});
  }, [fetchAll]);

  // When the selected vendor changes in the form, load its top-level techs for the parent dropdown
  useEffect(() => {
    setForm(f => ({ ...f, parent: '' }));
    if (!form.vendor) { setParentOptions([]); return; }
    techAPI.getByVendor(form.vendor)
      .then(r => setParentOptions(r.data.data ?? []))
      .catch(() => setParentOptions([]));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.vendor]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setParentOptions([]);
    setModalOpen(true);
  };

  const openEdit = t => {
    setEditing(t);
    const vendorId = t.vendor?._id ?? t.vendor ?? '';
    const parentId = t.parent?._id ?? t.parent ?? '';
    setForm({ name: t.name ?? '', vendor: vendorId, parent: parentId, category: t.category ?? '' });
    // Load parent options for this vendor
    if (vendorId) {
      techAPI.getByVendor(vendorId)
        .then(r => setParentOptions(r.data.data ?? []))
        .catch(() => setParentOptions([]));
    } else {
      setParentOptions([]);
    }
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Name is required'); return; }
    setSaving(true);
    try {
      const payload = {
        name:     form.name.trim(),
        vendor:   form.vendor  || null,
        parent:   form.parent  || null,
        category: form.category || null,
      };
      if (editing) { await techAPI.update(editing._id, payload); toast.success('Technology updated'); }
      else         { await techAPI.create(payload);              toast.success('Technology created'); }
      setModalOpen(false);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Save failed');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await techAPI.remove(deleteTarget._id);
      toast.success('Deleted (sub-technologies also removed)');
      setDeleteTarget(null);
      fetchAll();
    } catch { toast.error('Delete failed'); }
    finally { setDeleting(false); }
  };

  // Count total techs across all groups
  const totalCount = hierarchy.reduce(
    (sum, vg) => sum + vg.technologies.length + vg.technologies.reduce((s, t) => s + t.subTechnologies.length, 0),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-th-fg">Technologies</h2>
          <p className="text-sm text-th-muted mt-0.5">{totalCount} technologies</p>
        </div>
        <Button onClick={openCreate} size="sm">
          <Plus size={14} className="mr-1.5" /> Add Technology
        </Button>
      </div>

      {loading ? (
        <div className="glass rounded-xl overflow-hidden"><TableSkeleton rows={8} cols={3} /></div>
      ) : hierarchy.length === 0 ? (
        <div className="glass rounded-xl overflow-hidden">
          <EmptyState title="No technologies yet" description="Add technologies to start categorizing your engineers." />
        </div>
      ) : (
        <div className="space-y-4">
          {hierarchy.map((vGroup, gi) => (
            <motion.div
              key={vGroup._id ?? '__none__'}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: gi * 0.04 }}
              className="glass rounded-xl overflow-hidden"
            >
              {/* Vendor header */}
              <div className="px-4 py-3 border-b border-th-border flex items-center gap-2 bg-slate-900/40">
                <span className="text-xs font-semibold text-th-fg2">{vGroup.name}</span>
                <span className="text-xs text-th-subtle">·</span>
                <span className="text-xs text-th-subtle">{vGroup.technologies.length} technologies</span>
              </div>

              <table className="w-full text-sm">
                <tbody>
                  <AnimatePresence>
                    {vGroup.technologies.map((tech, ti) => (
                      <>
                        {/* Top-level technology row */}
                        <motion.tr
                          key={tech._id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ delay: ti * 0.03 }}
                          className="border-b border-th-border/50 hover:bg-th-hover transition-colors"
                        >
                          <td className="px-4 py-2.5 w-6">
                            <ChevronRight size={12} className="text-th-subtle" />
                          </td>
                          <td className="py-2.5 font-medium text-th-fg2">
                            {tech.name}
                            {tech.subTechnologies.length > 0 && (
                              <span className="ml-2 text-[10px] text-th-subtle">
                                {tech.subTechnologies.length} sub-tech{tech.subTechnologies.length !== 1 ? 's' : ''}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3">
                            {tech.category && (
                              <Badge color={CATEGORY_COLORS[tech.category] ?? 'slate'} className="text-[10px]">
                                {tech.category}
                              </Badge>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <div className="flex items-center gap-2 justify-end">
                              <button onClick={() => openEdit(tech)} className="text-xs text-th-muted hover:text-th-fg transition-colors px-2 py-1 rounded hover:bg-th-hover">Edit</button>
                              <button onClick={() => setDeleteTarget(tech)} className="text-xs text-red-400 hover:text-red-300 transition-colors px-2 py-1 rounded hover:bg-red-500/10">Delete</button>
                            </div>
                          </td>
                        </motion.tr>

                        {/* Sub-technology rows */}
                        {tech.subTechnologies.map((sub, si) => (
                          <motion.tr
                            key={sub._id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ delay: ti * 0.03 + si * 0.02 }}
                            className="border-b border-th-border/30 hover:bg-th-hover transition-colors bg-slate-900/20"
                          >
                            <td className="px-4 py-2 w-6" />
                            <td className="py-2 text-th-muted">
                              <span className="text-slate-700 mr-2 text-xs">└</span>
                              {sub.name}
                            </td>
                            <td className="py-2 px-3">
                              {sub.category && (
                                <Badge color={CATEGORY_COLORS[sub.category] ?? 'slate'} className="text-[10px]">
                                  {sub.category}
                                </Badge>
                              )}
                            </td>
                            <td className="px-4 py-2 text-right">
                              <div className="flex items-center gap-2 justify-end">
                                <button onClick={() => openEdit(sub)} className="text-xs text-th-muted hover:text-th-fg transition-colors px-2 py-1 rounded hover:bg-th-hover">Edit</button>
                                <button onClick={() => setDeleteTarget(sub)} className="text-xs text-red-400 hover:text-red-300 transition-colors px-2 py-1 rounded hover:bg-red-500/10">Delete</button>
                              </div>
                            </td>
                          </motion.tr>
                        ))}
                      </>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </motion.div>
          ))}
        </div>
      )}

      {/* Add / Edit modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Technology' : 'Add Technology'} width="max-w-sm">
        <div className="flex flex-col gap-4">

          <Input
            label="Name *"
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            placeholder="e.g. Umbrella"
          />

          {/* Vendor */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-th-muted uppercase tracking-wider">
              Technology Vendor <span className="text-th-subtle normal-case">(optional)</span>
            </label>
            <select
              className="input-base text-sm"
              value={form.vendor}
              onChange={e => setForm(f => ({ ...f, vendor: e.target.value }))}
            >
              <option value="">No vendor</option>
              {vendors.map(v => <option key={v._id} value={v._id}>{v.name}</option>)}
            </select>
          </div>

          {/* Parent technology — only shown when a vendor is selected */}
          {form.vendor && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-th-muted uppercase tracking-wider">
                Parent Technology <span className="text-th-subtle normal-case">(leave blank for top-level)</span>
              </label>
              <select
                className="input-base text-sm"
                value={form.parent}
                onChange={e => setForm(f => ({ ...f, parent: e.target.value }))}
              >
                <option value="">Top-level (no parent)</option>
                {parentOptions
                  .filter(t => t._id !== editing?._id) // can't be its own parent
                  .map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
              </select>
              {parentOptions.length === 0 && (
                <p className="text-[10px] text-th-subtle">No top-level technologies for this vendor yet. Create one first.</p>
              )}
            </div>
          )}

          {/* Category */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Category</label>
            <select
              className="input-base text-sm"
              value={form.category}
              onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
            >
              {CATEGORY_OPTS.map(o => <option key={o} value={o}>{o || 'Select category'}</option>)}
            </select>
          </div>

        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button loading={saving} onClick={handleSave} disabled={!form.name.trim()}>
            {editing ? 'Save Changes' : 'Add Technology'}
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Delete "${deleteTarget?.name}"?`}
        description={
          deleteTarget?.subTechnologies?.length > 0
            ? `This will also delete ${deleteTarget.subTechnologies.length} sub-technology(ies) under it.`
            : 'Engineers using this technology will lose the reference.'
        }
      />
    </div>
  );
}
