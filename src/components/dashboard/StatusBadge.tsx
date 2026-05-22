import type { DashboardItem } from '../../lib/api';

interface StatusBadgeProps {
  status: DashboardItem['status'];
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const isPermitted = status === 'Permitted';
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium',
        isPermitted
          ? 'bg-emerald-100 text-emerald-800'
          : 'bg-red-100 text-red-700',
      ].join(' ')}
    >
      <span
        className={[
          'w-1.5 h-1.5 rounded-full',
          isPermitted ? 'bg-emerald-500' : 'bg-red-500',
        ].join(' ')}
      />
      {status}
    </span>
  );
}
