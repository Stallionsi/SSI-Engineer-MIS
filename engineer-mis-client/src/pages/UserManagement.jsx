import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserCog, Trash2, CheckCircle2, Clock, Search, UserPlus, Eye, EyeOff } from 'lucide-react';
import { usersAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import { TableSkeleton } from '../components/ui/Skeleton';
import toast from 'react-hot-toast';

const EMPTY_CREATE_FORM = { email: '', password: '', role: 'viewer' };

const ROLES = ['admin', 'contributor', 'viewer'];

const ROLE_CFG = {
  admin:       { cls: 'bg-blue-500/15 text-blue-400 border-blue-500/25',     dot: 'bg-blue-400' },
  contributor: { cls: 'bg-purple-500/15 text-purple-400 border-purple-500/25', dot: 'bg-purple-400' },
  viewer:      { cls: 'bg-slate-500/15 text-slate-400 border-slate-500/25',  dot: 'bg-slate-400' },
};

function RoleBadge({ role }) {
  const cfg = ROLE_CFG[role] ?? ROLE_CFG.viewer;
  return (
    <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full border uppercase tracking-wider ${cfg.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {role}
    </span>
  );
}

function RoleSelect({ value, onChange, disabled }) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      disabled={disabled}
      className={`
        text-xs font-medium rounded-lg border px-2.5 py-1.5 pr-7 appearance-none
        bg-th-card border-th-border text-th-fg
        focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50
        disabled:opacity-40 disabled:cursor-not-allowed transition-all
        cursor-pointer
      `}
    >
      {ROLES.map(r => (
        <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>
      ))}
    </select>
  );
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function UserManagement() {
  const { user: currentUser }     = useAuth();
  const [users, setUsers]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [updatingId, setUpdatingId]     = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting]         = useState(false);

  // Create user modal
  const [createOpen, setCreateOpen]   = useState(false);
  const [createForm, setCreateForm]   = useState(EMPTY_CREATE_FORM);
  const [creating, setCreating]       = useState(false);
  const [showPw, setShowPw]           = useState(false);

  const fetchUsers = () => {
    setLoading(true);
    usersAPI.getAll()
      .then(r => setUsers(r.data.data ?? []))
      .catch(() => toast.error('Failed to load users'))
      .finally(() => setLoading(false));
  };

  useEffect(fetchUsers, []);

  const handleRoleChange = async (userId, newRole) => {
    setUpdatingId(userId);
    try {
      const res = await usersAPI.updateRole(userId, newRole);
      setUsers(prev => prev.map(u => u._id === userId ? { ...u, role: res.data.data.role } : u));
      toast.success('Role updated');
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Failed to update role');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCreate = async () => {
    setCreating(true);
    try {
      const res = await usersAPI.create(createForm);
      setUsers(prev => [res.data.data, ...prev]);
      toast.success(`User ${res.data.data.email} created`);
      setCreateOpen(false);
      setCreateForm(EMPTY_CREATE_FORM);
      setShowPw(false);
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Failed to create user');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await usersAPI.remove(deleteTarget._id);
      toast.success('User deleted');
      setUsers(prev => prev.filter(u => u._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.response?.data?.message ?? 'Failed to delete user');
    } finally {
      setDeleting(false);
    }
  };

  const filtered = users.filter(u =>
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.role?.toLowerCase().includes(search.toLowerCase())
  );

  const isSelf        = (id)   => String(id) === String(currentUser?.id);
  const isProtected   = (user) => isSelf(user._id) || user.role === 'admin';
  const deleteTooltip = (user) => {
    if (isSelf(user._id))      return 'Cannot delete your own account';
    if (user.role === 'admin') return 'Change role before deleting an admin';
    return 'Delete user';
  };

  // ── Stats strip ───────────────────────────────────────────────────────────────
  const counts = ROLES.reduce((acc, r) => {
    acc[r] = users.filter(u => u.role === r).length;
    return acc;
  }, {});

  return (
    <div className="space-y-5 max-w-full pb-8">

      {/* ── Header ─────────────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex items-start justify-between gap-4"
      >
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-th-fg tracking-tight">Users</h2>
          <p className="text-sm text-th-muted mt-1">Manage accounts and role assignments.</p>
        </div>
        <button
          onClick={() => { setCreateForm(EMPTY_CREATE_FORM); setShowPw(false); setCreateOpen(true); }}
          className="flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-xl
                     bg-blue-600 hover:bg-blue-500 text-white transition-colors shadow-sm shadow-blue-600/30"
        >
          <UserPlus size={15} />
          Create User
        </button>
      </motion.div>

      {/* ── Stats strip ────────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05 }}
        className="grid grid-cols-2 sm:grid-cols-4 gap-3"
      >
        {[
          { label: 'Total Users',   value: users.length,         cls: 'from-blue-500 to-blue-700' },
          { label: 'Admins',        value: counts.admin,         cls: 'from-blue-400 to-indigo-600' },
          { label: 'Contributors',  value: counts.contributor,   cls: 'from-purple-500 to-violet-700' },
          { label: 'Viewers',       value: counts.viewer,        cls: 'from-slate-500 to-slate-700' },
        ].map(({ label, value, cls }) => (
          <div key={label} className="relative overflow-hidden rounded-xl border border-th-border p-4">
            <div className={`absolute inset-0 bg-gradient-to-br ${cls} opacity-[0.07] dark:opacity-[0.13]`} />
            <p className="text-2xl font-bold text-th-fg tabular-nums">{loading ? '—' : value}</p>
            <p className="text-[11px] text-th-subtle uppercase tracking-widest mt-1 font-medium">{label}</p>
          </div>
        ))}
      </motion.div>

      {/* ── Search ─────────────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="relative max-w-sm"
      >
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-th-subtle pointer-events-none" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by email or role…"
          className="input-base pl-8 w-full text-sm"
        />
      </motion.div>

      {/* ── Table ──────────────────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.12 }}
        className="glass rounded-2xl overflow-hidden"
      >
        {loading ? (
          <div className="p-4">
            <TableSkeleton rows={5} cols={4} />
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-th-border bg-th-card/50">
                    <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-th-subtle uppercase tracking-wider">Email</th>
                    <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-th-subtle uppercase tracking-wider">Current Role</th>
                    <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-th-subtle uppercase tracking-wider">Change Role</th>
                    <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-th-subtle uppercase tracking-wider">Verified</th>
                    <th className="text-left px-5 py-3.5 text-[11px] font-semibold text-th-subtle uppercase tracking-wider">Joined</th>
                    <th className="px-5 py-3.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-th-border">
                  <AnimatePresence initial={false}>
                    {filtered.map(u => {
                      const self    = isSelf(u._id);
                      const busy    = updatingId === u._id;
                      return (
                        <motion.tr
                          key={u._id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="hover:bg-th-hover transition-colors"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-2">
                              <div
                                className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0"
                                style={{ background: `hsl(${(u.email?.charCodeAt(0) ?? 0) % 360},55%,45%)` }}
                              >
                                {u.email?.[0]?.toUpperCase() ?? '?'}
                              </div>
                              <span className="font-medium text-th-fg truncate max-w-[220px]">{u.email}</span>
                              {self && (
                                <span className="text-[9px] font-semibold text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded-full border border-blue-500/20">YOU</span>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-3.5">
                            <RoleBadge role={u.role} />
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-2">
                              <RoleSelect
                                value={u.role}
                                onChange={role => handleRoleChange(u._id, role)}
                                disabled={self || busy}
                              />
                              {busy && (
                                <div className="w-3.5 h-3.5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-3.5">
                            {u.isVerified ? (
                              <span className="inline-flex items-center gap-1 text-emerald-500 text-xs font-medium">
                                <CheckCircle2 size={13} /> Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-amber-500 text-xs font-medium">
                                <Clock size={13} /> Pending
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-th-muted">{formatDate(u.createdAt)}</td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              onClick={() => setDeleteTarget(u)}
                              disabled={isProtected(u)}
                              className="p-1.5 rounded-lg text-th-subtle hover:text-red-500 hover:bg-red-500/10
                                         transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                              title={deleteTooltip(u)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-th-border">
              {filtered.map(u => {
                const self = isSelf(u._id);
                const busy = updatingId === u._id;
                return (
                  <motion.div
                    key={u._id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                          style={{ background: `hsl(${(u.email?.charCodeAt(0) ?? 0) % 360},55%,45%)` }}
                        >
                          {u.email?.[0]?.toUpperCase() ?? '?'}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-th-fg truncate">{u.email}</p>
                          <p className="text-[10px] text-th-subtle">{formatDate(u.createdAt)}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setDeleteTarget(u)}
                        disabled={self}
                        className="p-1.5 rounded-lg text-th-subtle hover:text-red-500 hover:bg-red-500/10
                                   transition-colors disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      <RoleSelect
                        value={u.role}
                        onChange={role => handleRoleChange(u._id, role)}
                        disabled={self || busy}
                      />
                      {busy && <div className="w-3.5 h-3.5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />}
                      {u.isVerified ? (
                        <span className="flex items-center gap-1 text-emerald-500 text-xs font-medium">
                          <CheckCircle2 size={12} /> Verified
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-amber-500 text-xs font-medium">
                          <Clock size={12} /> Pending
                        </span>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {filtered.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 gap-2 text-th-subtle">
                <UserCog size={28} className="opacity-30" />
                <p className="text-sm">{search ? 'No users match your search' : 'No users found'}</p>
              </div>
            )}
          </>
        )}
      </motion.div>

      {/* ── Create user modal ──────────────────────────────────────────────────── */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create User"
        width="max-w-sm"
      >
        <div className="space-y-4">
          {/* Email */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Email</label>
            <input
              type="email"
              autoComplete="off"
              placeholder="user@example.com"
              value={createForm.email}
              onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))}
              className="input-base text-sm"
            />
          </div>

          {/* Password */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Password</label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Min. 8 characters"
                value={createForm.password}
                onChange={e => setCreateForm(f => ({ ...f, password: e.target.value }))}
                className="input-base text-sm pr-10 w-full"
              />
              <button
                type="button"
                onClick={() => setShowPw(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-th-subtle hover:text-th-fg transition-colors"
              >
                {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          {/* Role */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-th-muted uppercase tracking-wider">Role</label>
            <select
              value={createForm.role}
              onChange={e => setCreateForm(f => ({ ...f, role: e.target.value }))}
              className="input-base text-sm"
            >
              {ROLES.map(r => (
                <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>
              ))}
            </select>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button
              onClick={() => setCreateOpen(false)}
              className="flex-1 px-4 py-2 rounded-xl border border-th-border text-sm font-medium
                         text-th-muted hover:text-th-fg hover:bg-th-hover transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleCreate}
              disabled={creating || !createForm.email || !createForm.password}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl
                         bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium
                         transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {creating
                ? <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Creating…</>
                : <><UserPlus size={14} /> Create</>
              }
            </button>
          </div>
        </div>
      </Modal>

      {/* ── Confirm delete ──────────────────────────────────────────────────────── */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete user?"
        description={`This will permanently remove ${deleteTarget?.email}. They will lose access immediately.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
