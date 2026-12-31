import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  FileText,
  Fingerprint,
  Info,
  RefreshCw,
  ShieldCheck,
  ShieldX,
  Terminal,
  TriangleAlert,
} from 'lucide-react';
import { useState } from 'react';
import { useToast } from '../context/ToastContext';
import { copyText } from '../lib/clipboard';
import { daysUntil, formatDate, statusKey } from '../lib/format';
import type {
  CheckerCertificate,
  CheckerResult,
  ProvisioningProfile,
} from '../types';

function cleanStatus(status: string): string {
  return status.replace(/[^\x20-\x7E]/g, '').trim() || status;
}

function CopyChip({
  value,
  label = 'Copy',
  compact = false,
}: {
  value: string;
  label?: string;
  compact?: boolean;
}) {
  const { notify } = useToast();
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const ok = await copyText(value);
    if (!ok) {
      notify('Could not copy to the clipboard.', 'error');
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <button
      type="button"
      className={`copy-chip${compact ? ' compact' : ''}${copied ? ' copied' : ''}`}
      onClick={handleCopy}
      aria-label={label}
      title={label}
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
      {!compact && <span>{copied ? 'Copied' : 'Copy'}</span>}
    </button>
  );
}

function EntitlementValue({ value }: { value: unknown }) {
  if (typeof value === 'boolean') {
    return <span className={`bool-pill ${value ? 'bool-yes' : 'bool-no'}`}>{String(value)}</span>;
  }
  if (Array.isArray(value)) {
    return (
      <span className="value-chips">
        {value.map((item, index) => (
          <code key={index}>{typeof item === 'object' ? JSON.stringify(item) : String(item)}</code>
        ))}
      </span>
    );
  }
  if (value !== null && typeof value === 'object') {
    return <code>{JSON.stringify(value)}</code>;
  }
  return <code>{value === null || value === undefined ? '—' : String(value)}</code>;
}

function CertificateReportCard({
  cert,
  index,
  total,
}: {
  cert: CheckerCertificate;
  index: number;
  total: number;
}) {
  const rawStatus = typeof cert.Status === 'string' ? cert.Status : '';
  const signed = rawStatus ? statusKey(rawStatus) === 'signed' : null;
  const statusLabel = rawStatus ? cleanStatus(rawStatus) : '';
  const commonName = cert['Common Name'] ?? 'Unnamed certificate';
  const serial = cert['Serial Number'];

  return (
    <article className={`cert-report-card${signed === false ? ' is-revoked' : ''}`}>
      <header className="cert-report-head">
        <div className="cert-report-title">
          <span className="report-index">{total > 1 ? `Certificate ${index + 1} of ${total}` : 'Certificate'}</span>
          <h4>{commonName}</h4>
          <p>{cert.Organization ?? 'Organization not listed'}</p>
        </div>
        {statusLabel && (
          <span className={`status-badge ${signed ? 'status-signed' : 'status-revoked'} status-md`}>
            {signed ? <ShieldCheck size={14} /> : <ShieldX size={14} />}
            {statusLabel}
          </span>
        )}
      </header>

      <dl className="report-info-grid">
        <div className="info-item">
          <dt>Certificate type</dt>
          <dd>{cert['Certificate Type'] ?? '—'}</dd>
        </div>
        <div className="info-item">
          <dt>Team ID</dt>
          <dd className="mono">{cert['Team ID'] ?? '—'}</dd>
        </div>
        <div className="info-item">
          <dt>Valid from</dt>
          <dd>{formatDate(cert['Valid From'], 'long')}</dd>
        </div>
        <div className="info-item">
          <dt>Valid to</dt>
          <dd>{formatDate(cert['Valid To'], 'long')}</dd>
        </div>
        {cert['Revocation Time'] && (
          <div className="info-item info-wide info-danger">
            <dt>Revocation time</dt>
            <dd>{formatDate(cert['Revocation Time'], 'long')}</dd>
          </div>
        )}
        <div className="info-item info-wide">
          <dt>Serial number</dt>
          <dd className="mono info-copy-row">
            <span>{serial ?? '—'}</span>
            {serial && <CopyChip value={serial} label="Copy serial number" compact />}
          </dd>
        </div>
      </dl>

      {(cert.MD5 || cert.SHA1 || cert.SHA256) && (
        <div className="fingerprints">
          <h5>
            <Fingerprint size={15} aria-hidden="true" />
            Fingerprints
          </h5>
          {(['SHA256', 'SHA1', 'MD5'] as const).map((key) => {
            const value = cert[key];
            if (!value) return null;
            return (
              <div className="fingerprint-row" key={key}>
                <span className="fp-label">{key}</span>
                <code>{value}</code>
                <CopyChip value={value} label={`Copy ${key} fingerprint`} compact />
              </div>
            );
          })}
        </div>
      )}

      {cert.ocsp_url && (
        <div className="ocsp-line">
          <span>OCSP responder</span>
          <a href={cert.ocsp_url} target="_blank" rel="noreferrer">
            {cert.ocsp_url}
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </div>
      )}
    </article>
  );
}

function ProfileReportCard({ profile }: { profile: ProvisioningProfile }) {
  const platforms = Array.isArray(profile.Platforms) ? profile.Platforms : [];
  const entitlements = profile.Entitlements ?? {};
  const entitlementEntries = Object.entries(entitlements);
  const ttl = profile['Time to Live'];
  const profileDays = daysUntil(profile['Valid To']);
  const expired = profileDays !== null && profileDays < 0;
  const uuid = profile.UUID;

  return (
    <article className="profile-card">
      <header className="cert-report-head">
        <div className="cert-report-title">
          <span className="report-index">Provisioning profile</span>
          <h4>{profile.Name ?? 'Unnamed profile'}</h4>
          <p>{profile['Team Name'] ?? 'Team name not listed'}</p>
        </div>
        <span className={`profile-state ${expired ? 'bad' : 'good'}`}>
          {expired ? 'Expired' : profileDays === null ? 'Decoded' : `${profileDays} days left`}
        </span>
      </header>

      <dl className="report-info-grid">
        <div className="info-item">
          <dt>App ID name</dt>
          <dd>{profile['App ID Name'] ?? '—'}</dd>
        </div>
        <div className="info-item">
          <dt>Team name</dt>
          <dd>{profile['Team Name'] ?? '—'}</dd>
        </div>
        <div className="info-item">
          <dt>Time to live</dt>
          <dd>{typeof ttl === 'number' ? `${ttl} days` : '—'}</dd>
        </div>
        <div className="info-item">
          <dt>All devices</dt>
          <dd>{typeof profile['Provisions All Devices'] === 'boolean' ? (profile['Provisions All Devices'] ? 'Yes' : 'No') : '—'}</dd>
        </div>
        <div className="info-item">
          <dt>Valid from</dt>
          <dd>{formatDate(profile['Valid From'], 'long')}</dd>
        </div>
        <div className="info-item">
          <dt>Valid to</dt>
          <dd>{formatDate(profile['Valid To'], 'long')}</dd>
        </div>
        <div className="info-item info-wide">
          <dt>UUID</dt>
          <dd className="mono info-copy-row">
            <span>{uuid ?? '—'}</span>
            {uuid && <CopyChip value={uuid} label="Copy profile UUID" compact />}
          </dd>
        </div>
      </dl>

      {platforms.length > 0 && (
        <div className="platform-row">
          <span className="platform-label">Platforms</span>
          <span className="platform-chips">
            {platforms.map((platform) => (
              <span key={platform} className="platform-chip">
                {platform}
              </span>
            ))}
          </span>
        </div>
      )}

      <div className="entitlements">
        <h5>
          Entitlements
          <span className="count-pill">{entitlementEntries.length}</span>
        </h5>
        {entitlementEntries.length > 0 ? (
          <div className="entitlement-list">
            {entitlementEntries.map(([key, value]) => (
              <div className="entitlement-row" key={key}>
                <code className="entitlement-key">{key}</code>
                <div className="entitlement-value">
                  <EntitlementValue value={value} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">No entitlements were included in this profile.</p>
        )}
      </div>
    </article>
  );
}

interface CheckerReportProps {
  result: CheckerResult;
  onReset: () => void;
}

export default function CheckerReport({ result, onReset }: CheckerReportProps) {
  const certificates = result.certificates ?? [];
  const profile = result.provisioning_profile;
  const best = certificates[0];
  const bestStatus = best?.Status;
  const bestSigned = bestStatus ? statusKey(bestStatus) === 'signed' : null;
  const profileDays = profile ? daysUntil(profile['Valid To']) : null;
  const profileExpired = profileDays !== null && profileDays < 0;

  let tone: 'good' | 'bad' | 'neutral' = 'neutral';
  let title = 'Certificate details decoded.';
  let copy = 'Review the extracted fields below before you use this file.';

  if (bestSigned === true) {
    tone = 'good';
    title = 'Signed and ready to use.';
    copy = profile
      ? 'Apple OCSP reports this certificate as signed. The provisioning profile was decoded too — check both expiry dates below.'
      : 'Apple OCSP reports this certificate as signed. Check the expiry date before you sign.';
  } else if (bestSigned === false) {
    tone = 'bad';
    title = 'Revoked. Do not use for signing.';
    copy = 'Apple OCSP reports this certificate as revoked. Use a signed certificate from the vault instead.';
  } else if (profile) {
    if (profileExpired) {
      tone = 'bad';
      title = 'This provisioning profile has expired.';
      copy = 'The profile was decoded, but its valid-to date is in the past.';
    } else {
      tone = 'good';
      title = 'Provisioning profile decoded.';
      copy =
        profileDays === null
          ? 'The profile was decoded and its embedded certificates were checked.'
          : `The profile is still valid for ${profileDays} more ${profileDays === 1 ? 'day' : 'days'}. Its embedded certificates are listed below.`;
    }
  }

  const summaryIcon = tone === 'bad' ? ShieldX : tone === 'good' ? ShieldCheck : FileText;
  const SummaryIcon = summaryIcon;
  const rawJson = JSON.stringify(result, null, 2);

  return (
    <div className={`checker-report checker-report-${tone}`}>
      <div className={`report-summary report-summary-${tone}`}>
        <div className="summary-icon" aria-hidden="true">
          <SummaryIcon size={30} />
        </div>
        <div className="summary-copy">
          <span className="summary-kicker">
            {best ? 'Certificate check' : 'Profile check'}
            {bestSigned === false && <span className="summary-flag">Action needed</span>}
          </span>
          <h2>{title}</h2>
          <p>{copy}</p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm summary-reset" onClick={onReset}>
          <RefreshCw size={14} aria-hidden="true" />
          New check
        </button>
      </div>

      {certificates.length > 0 && (
        <section className="report-section" aria-labelledby="report-certs-title">
          <div className="report-section-head">
            <h3 id="report-certs-title">
              <ShieldCheck size={18} aria-hidden="true" />
              Certificates
              <span className="count-pill">{certificates.length}</span>
            </h3>
            <span className="section-note">
              <Info size={14} aria-hidden="true" />
              Ordered best first by the API
            </span>
          </div>
          <div className="report-cards">
            {certificates.map((cert, index) => (
              <CertificateReportCard
                key={`${cert['Serial Number'] ?? 'cert'}-${index}`}
                cert={cert}
                index={index}
                total={certificates.length}
              />
            ))}
          </div>
        </section>
      )}

      {profile && (
        <section className="report-section" aria-labelledby="report-profile-title">
          <div className="report-section-head">
            <h3 id="report-profile-title">
              <FileText size={18} aria-hidden="true" />
              Provisioning profile
            </h3>
            {profileExpired && (
              <span className="section-note section-note-danger">
                <TriangleAlert size={14} aria-hidden="true" />
                Past its valid-to date
              </span>
            )}
          </div>
          <ProfileReportCard profile={profile} />
        </section>
      )}

      <details className="raw-details">
        <summary>
          <span>
            <Terminal size={15} aria-hidden="true" />
            Raw API response
          </span>
          <ChevronDown size={17} aria-hidden="true" />
        </summary>
        <div className="raw-body">
          <CopyChip value={rawJson} label="Copy raw JSON response" />
          <pre>{rawJson}</pre>
        </div>
      </details>
    </div>
  );
}
