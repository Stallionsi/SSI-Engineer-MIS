import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmDialog({ open, onClose, onConfirm, title, description, loading, confirmLabel = 'Delete', confirmColor = 'danger' }) {
  const iconColor  = confirmColor === 'green' ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-red-500/10 border-red-500/20';
  const alertColor = confirmColor === 'green' ? 'text-emerald-500 dark:text-emerald-400' : 'text-red-500 dark:text-red-400';
  return (
    <Modal open={open} onClose={onClose} title="Confirm Action" width="max-w-sm">
      <div className="flex flex-col items-center text-center gap-4">
        <div className={`w-12 h-12 rounded-full border flex items-center justify-center ${iconColor}`}>
          <AlertTriangle size={20} className={alertColor} />
        </div>
        <div>
          <p className="text-sm font-medium text-th-fg">{title}</p>
          {description && <p className="text-xs text-th-muted mt-1">{description}</p>}
        </div>
        <div className="flex gap-3 w-full">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button variant={confirmColor === 'green' ? 'primary' : 'danger'} className="flex-1" loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
