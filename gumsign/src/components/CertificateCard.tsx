import {
  ArrowUpRight,
  Archive,
  CalendarDays,
  FileKey2,
  FileText,
  ShieldCheck,
  ShieldX,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { certDownloadUrl } from '../lib/api';
import {
  certNumber,
  certTitle,
  clamp,
  daysUntil,
  expiryLabel,
  expiryTone,
  formatDate,
  statusKey,
} from '../lib/format';
import type { Certificate, VaultTab } from '../types';
import StatusBadge from './StatusBadge';

interface CertificateCardProps {
  cert: Certificate;
  tab: VaultTab;
  onOpen: (cert: Certificate, tab: VaultTab) => void;
}

export default function CertificateCard({ cert, tab, onOpen }: CertificateCardProps) {
  const { notify } = useToast();
  const missing = tab === 'missingP12';
  const signed = statusKey(cert.status) === 'signed';
  const days = daysUntil(cert.valid_to);
  const tone = expiryTone(cert.valid_to);
  const progress = days === null || days < 0 ? 0 : clamp((days / 365) * 100, 4, 100);
  const title = certTitle(cert);
  const showFullName = Boolean(cert.nickname && cert.nickname.trim() && cert.nickname !== cert.name);

  function downloadStarted(label: string) {
    notify(`Downloading ${label}`, 'success');
  }

  return (
    <article className={`cert-card cert-card-${signed ? 'signed' : 'revoked'}`}>
      <button
        type="button"
        className="cert-card-main"
        onClick={() => onOpen(cert, tab)}
        aria-label={`View details for ${title}`}
      >
        <span className="cert-card-top">
          <StatusBadge status={cert.status} size="sm" />
          <span className="cert-id">{certNumber(cert.id)}</span>
        </span>

        <span className="cert-card-heading">
          <span className={`cert-emblem ${signed ? 'emblem-signed' : 'emblem-revoked'}`} aria-hidden="true">
            {signed ? <ShieldCheck size={22} /> : <ShieldX size={22} />}
          </span>
          <span className="cert-heading-copy">
            <span className="cert-title">{title}</span>
            {showFullName && <span className="cert-fullname">{cert.name}</span>}
          </span>
        </span>

        <span className="cert-dates">
          <span className="cert-date">
            <span className="cert-date-label">Valid from</span>
            <span className="cert-date-value">{formatDate(cert.valid_from)}</span>
          </span>
          <span className="cert-date">
            <span className="cert-date-label">Valid to</span>
            <span className="cert-date-value">{formatDate(cert.valid_to)}</span>
          </span>
        </span>

        <span className={`expiry expiry-${tone}`}>
          <span className="expiry-row">
            <span className="expiry-label">
              <CalendarDays size={13} aria-hidden="true" />
              {expiryLabel(cert.valid_to)}
            </span>
            {days !== null && days >= 0 && <span className="expiry-days">{Math.min(days, 365)} / 365 days</span>}
          </span>
          <span className="expiry-track">
            <span className="expiry-fill" style={{ width: `${progress}%` }} />
          </span>
        </span>

        {missing && (
          <span className="missing-note">
            <FileText size={13} aria-hidden="true" />
            Profile only · no P12 or password
          </span>
        )}
      </button>

      <div className="cert-card-actions">
        <div className="cert-downloads">
          <a
            className="mini-download"
            href={certDownloadUrl(cert.id, 'cert.zip', missing)}
            onClick={() => downloadStarted('folder ZIP')}
            aria-label={`Download ${title} folder ZIP`}
          >
            <Archive size={14} aria-hidden="true" />
            ZIP
          </a>
          {!missing && (
            <a
              className="mini-download"
              href={certDownloadUrl(cert.id, 'cert.p12')}
              onClick={() => downloadStarted('P12 certificate')}
              aria-label={`Download ${title} P12`}
            >
              <FileKey2 size={14} aria-hidden="true" />
              P12
            </a>
          )}
          <a
            className="mini-download"
            href={certDownloadUrl(cert.id, 'cert.mobileprovision', missing)}
            onClick={() => downloadStarted('provisioning profile')}
            aria-label={`Download ${title} provisioning profile`}
          >
            <FileText size={14} aria-hidden="true" />
            Profile
          </a>
        </div>
        <button type="button" className="details-link" onClick={() => onOpen(cert, tab)}>
          Details <ArrowUpRight size={15} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
