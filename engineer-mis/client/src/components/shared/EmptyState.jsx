import { Inbox } from 'lucide-react';

export default function EmptyState({ title = 'No data', description = '' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-14 h-14 bg-th-card-alt rounded-full flex items-center justify-center mb-4">
        <Inbox size={22} className="text-th-muted" />
      </div>
      <p className="text-sm font-medium text-th-muted">{title}</p>
      {description && <p className="text-xs text-th-subtle mt-1">{description}</p>}
    </div>
  );
}
