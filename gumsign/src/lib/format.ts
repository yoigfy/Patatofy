import type { Certificate, VaultTab } from '../types';

const DAY_MS = 86_400_000;

export function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value?: string | null, style: 'short' | 'long' = 'short'): string {
  const date = parseDate(value);
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: style === 'long' ? 'long' : 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(value?: string | null): string {
  const date = parseDate(value);
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function daysUntil(value?: string | null): number | null {
  const date = parseDate(value);
  if (!date) return null;
  return Math.ceil((date.getTime() - Date.now()) / DAY_MS);
}

export function daysSince(value: number | null): string {
  if (value === null) return 'Waiting for sync';
  const mins = Math.max(0, Math.floor((Date.now() - value) / 60_000));
  if (mins < 1) return 'Synced just now';
  if (mins === 1) return 'Synced 1 min ago';
  return `Synced ${mins} min ago`;
}

export function expiryLabel(value?: string | null): string {
  const days = daysUntil(value);
  if (days === null) return 'No expiry date';
  if (days < 0) return `Expired ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} ago`;
  if (days === 0) return 'Expires today';
  if (days === 1) return '1 day left';
  return `${days} days left`;
}

export function expiryTone(value?: string | null): 'good' | 'soon' | 'expired' | 'neutral' {
  const days = daysUntil(value);
  if (days === null) return 'neutral';
  if (days < 0) return 'expired';
  if (days <= 30) return 'soon';
  return 'good';
}

export function statusKey(status: string): 'signed' | 'revoked' {
  return status.toLowerCase().includes('signed') && !status.toLowerCase().includes('unsigned')
    ? 'signed'
    : 'revoked';
}

export function certTitle(cert: Certificate): string {
  return cert.nickname?.trim() || cert.name;
}

export function certNumber(id: number): string {
  return `#${String(id).padStart(3, '0')}`;
}

export function tabForCert(cert: Certificate, tab: VaultTab): VaultTab {
  if (tab !== 'all') return tab;
  return statusKey(cert.status) === 'signed' ? 'signed' : 'revoked';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10_240 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function todayLabel(): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
