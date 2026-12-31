import { ShieldCheck, ShieldX } from 'lucide-react';
import { statusKey } from '../lib/format';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export default function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const key = statusKey(status);
  return (
    <span className={`status-badge status-${key} status-${size}`}>
      {key === 'signed' ? <ShieldCheck size={size === 'sm' ? 13 : 14} /> : <ShieldX size={size === 'sm' ? 13 : 14} />}
      {key === 'signed' ? 'Signed' : 'Revoked'}
    </span>
  );
}
