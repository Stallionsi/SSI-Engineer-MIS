import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus } from 'lucide-react';
import { vendorsAPI } from '../services/api';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import { TableSkeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/shared/EmptyState';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import toast from 'react-hot-toast';

const EMPTY_FORM = { name: '', location: '', contact: '' };

export default function Vendors() {
  const [vendors, setVendors]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing]     = useState(null);
  const [form, setForm]           = useState(EMPTY_FORM);
  const [saving, setSaving]       = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting]         = useState(false);

  const fetchVendors = () => {
    setLoading(true);
    vendorsAPI.getAll()
      .then(r => setVendors(r.data.data ?? r.data))
      .catch(() => toast.error('Failed to load vendors'))
      .finally(() => setLoading(false));
  };

  useEffect(fetchVendors, []);

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setModalOpen(true); };
  const openEdit   = v  => {
    setEditing(v);
    setForm({ name: v.name ?? '', location: v.location ?? '', contact: v.contact ?? '' });
    setModalOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editing) { await vendorsAPI.update(editing._id, form); toast.success('Vendor updated'); }
      else         { await vendorsAPI.create(form);              toast.success('Vendor created'); }
      setModalOpen(false);
      fetchVendors();
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Save failed');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await vendorsAPI.remove(deleteTarget._id);
      toast.success('Vendor deleted');
      setDeleteTarget(null);
      fetchVendors();
    } catch { toast.error('Delete failed'); }
    finally { setDeleting(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-th-fg">Vendors</h2>
          <p className="text-sm text-th-muted mt-0.5">{vendors.length} vendor{vendors.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={openCreate} size="sm">
          <Plus size={14} className="mr-1.5" /> Add Vendor
        </Button>
      </div>

      <div className="glass rounded-xl overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={3} />
        ) : vendors.length === 0 ? (
          <EmptyState title="No vendors yet" description="Add staffing agencies or subcontractors as vendors." />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-th-border text-xs text-th-subtle uppercase tracking-wider">
                <th className="text-left px-4 py-3 font-medium">Name</th>
                <th className="text-left px-4 py-3 font-medium">Location</th>
                <th className="text-left px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {vendors.map((v, i) => (
                  <motion.tr
                    key={v._id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="border-b border-th-border hover:bg-th-hover transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-th-fg2">{v.name}</td>
                    <td className="px-4 py-3 text-th-muted">{v.location || '—'}</td>
                    <td className="px-4 py-3 text-th-muted">{v.contact  || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 justify-end">
                        <button onClick={() => openEdit(v)} className="text-xs text-th-muted hover:text-th-fg transition-colors px-2 py-1 rounded hover:bg-th-card-alt">Edit</button>
                        <button onClick={() => setDeleteTarget(v)} className="text-xs text-red-500 dark:text-red-400 hover:text-red-600 dark:hover:text-red-300 transition-colors px-2 py-1 rounded hover:bg-red-500/10">Delete</button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Vendor' : 'Add Vendor'} width="max-w-md">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="req text-xs font-medium text-th-muted uppercase tracking-wider">Name</label>
            <input
              className="input-base text-sm"
              placeholder="Vendor / Agency name"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            />
          </div>
          <Input label="Location" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="City, Country" />
          <Input label="Contact"  value={form.contact}  onChange={e => setForm(f => ({ ...f, contact:  e.target.value }))} placeholder="email or phone" />
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button loading={saving} onClick={handleSave} disabled={!form.name.trim()}>
            {editing ? 'Save Changes' : 'Add Vendor'}
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Delete "${deleteTarget?.name}"?`}
        description="This will not delete associated engineers."
      />
    </div>
  );
}
