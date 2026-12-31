import {
  Archive,
  CalendarDays,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileKey2,
  FileText,
  Info,
  LoaderCircle,
  ShieldCheck,
  ShieldX,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useToast } from '../context/ToastContext';
import {
  certDownloadUrl,
  fetchCertificatePassword,
} from '../lib/api';
import { copyText } from '../lib/clipboard';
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

interface CertificateDrawerProps {
  cert: Certificate | null;
  tab: VaultTab;
  onClose: () => void;
}

type PasswordState =
  | { phase: 'idle' }
  | { phase: 'loading' }
  | { phase: 'ready'; value: string }
  | { phase: 'error'; message: string };

export default function CertificateDrawer({ cert, tab, onClose }: CertificateDrawerProps) {
  const { notify } = useToast();
  const [passwordState, setPasswordState] = useState<PasswordState>({ phase: 'idle' });
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const certId = cert?.id ?? null;
  const missing = tab === 'missingP12';

  useEffect(() => {
    if (!cert || missing) {
      setPasswordState({ phase: 'idle' });
      return;
    }

    const controller = new AbortController();
    setPasswordState({ phase: 'loading' });
    setRevealed(false);
    setCopied(false);

    fetchCertificatePassword(cert.id, controller.signal)
      .then((value) => setPasswordState({ phase: 'ready', value }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setPasswordState({
          phase: 'error',
          message: error instanceof Error ? error.message : 'Could not load the password.',
        });
      });

    return () => controller.abort();
  }, [cert, missing]);

  useEffect(() => {
    if (!cert) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKey);
    };
  }, [cert, onClose]);

  if (!cert) return null;

  const signed = statusKey(cert.status) === 'signed';
  const days = daysUntil(cert.valid_to);
  const tone = expiryTone(cert.valid_to);
  const progress = days === null || days < 0 ? 0 : clamp((days / 365) * 100, 4, 100);
  const title = certTitle(cert);
  const showFullName = Boolean(cert.nickname && cert.nickname.trim() && cert.nickname !== cert.name);

  async function handleCopyPassword() {
    if (passwordState.phase !== 'ready') return;
    const ok = await copyText(passwordState.value);
    if (ok) {
      setCopied(true);
      notify('Password copied to clipboard', 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } else {
      notify('Could not copy the password. Select it and copy it manually.', 'error');
    }
  }

  return createPortal(
    <div className="drawer-layer">
      <button
        type="button"
        className="drawer-backdrop"
        aria-label="Close certificate details"
        onClick={onClose}
      />
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cert-drawer-title"
        key={certId}
      >
        <header className="drawer-head">
          <span className="drawer-kicker">
            <FileKey2 size={15} aria-hidden="true" />
            Certificate details
          </span>
          <button
            ref={closeRef}
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close certificate details"
          >
            <X size={19} />
          </button>
        </header>

        <div className="drawer-body">
          <div className="drawer-hero">
            <div className="drawer-hero-top">
              <span className={`drawer-emblem ${signed ? 'emblem-signed' : 'emblem-revoked'}`} aria-hidden="true">
                {signed ? <ShieldCheck size={28} /> : <ShieldX size={28} />}
              </span>
              <StatusBadge status={cert.status} />
            </div>
            <h2 id="cert-drawer-title">{title}</h2>
            {showFullName && <p className="drawer-fullname">{cert.name}</p>}
            <span className="cert-id">{certNumber(cert.id)}</span>
          </div>

          <div className={`drawer-expiry drawer-expiry-${tone}`}>
            <div className="drawer-expiry-top">
              <span className="drawer-expiry-label">
                <CalendarDays size={15} aria-hidden="true" />
                {expiryLabel(cert.valid_to)}
              </span>
              <span className="drawer-expiry-date">Until {formatDate(cert.valid_to, 'long')}</span>
            </div>
            <div className="expiry-track">
              <span className="expiry-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <section className="drawer-section">
            <h3>Certificate record</h3>
            <dl className="detail-list">
              <div>
                <dt>Status</dt>
                <dd>{signed ? 'Signed — can be used for signing' : 'Revoked — do not use for signing'}</dd>
              </div>
              <div>
                <dt>Vault ID</dt>
                <dd className="mono">{certNumber(cert.id)}</dd>
              </div>
              <div>
                <dt>Valid from</dt>
                <dd>{formatDate(cert.valid_from, 'long')}</dd>
              </div>
              <div>
                <dt>Valid to</dt>
                <dd>{formatDate(cert.valid_to, 'long')}</dd>
              </div>
              <div>
                <dt>Folder name</dt>
                <dd>{cert.folder_name}</dd>
              </div>
              <div>
                <dt>Source</dt>
                <dd>NexCerts repository</dd>
              </div>
            </dl>
          </section>

          <section className="drawer-section">
            <h3>Downloads</h3>
            <div className="download-grid">
              <a
                className="download-tile"
                href={certDownloadUrl(cert.id, 'cert.zip', missing)}
                onClick={() => notify('Downloading folder ZIP', 'success')}
              >
                <span className="download-icon">
                  <Archive size={19} aria-hidden="true" />
                </span>
                <span className="download-copy">
                  <strong>Folder .zip</strong>
                  <small>{missing ? 'Provisioning profile archive' : 'Certificate, profile and password'}</small>
                </span>
                <Download size={17} className="download-arrow" aria-hidden="true" />
              </a>

              {!missing && (
                <a
                  className="download-tile"
                  href={certDownloadUrl(cert.id, 'cert.p12')}
                  onClick={() => notify('Downloading P12 certificate', 'success')}
                >
                  <span className="download-icon">
                    <FileKey2 size={19} aria-hidden="true" />
                  </span>
                  <span className="download-copy">
                    <strong>Certificate .p12</strong>
                    <small>PKCS#12 signing identity</small>
                  </span>
                  <Download size={17} className="download-arrow" aria-hidden="true" />
                </a>
              )}

              <a
                className="download-tile"
                href={certDownloadUrl(cert.id, 'cert.mobileprovision', missing)}
                onClick={() => notify('Downloading provisioning profile', 'success')}
              >
                <span className="download-icon">
                  <FileText size={19} aria-hidden="true" />
                </span>
                <span className="download-copy">
                  <strong>Mobile profile</strong>
                  <small>cert.mobileprovision</small>
                </span>
                <Download size={17} className="download-arrow" aria-hidden="true" />
              </a>

              {!missing && (
                <a
                  className="download-tile"
                  href={certDownloadUrl(cert.id, 'password.txt')}
                  onClick={() => notify('Downloading password.txt', 'success')}
                >
                  <span className="download-icon">
                    <FileText size={19} aria-hidden="true" />
                  </span>
                  <span className="download-copy">
                    <strong>Password .txt</strong>
                    <small>Plain-text password file</small>
                  </span>
                  <Download size={17} className="download-arrow" aria-hidden="true" />
                </a>
              )}
            </div>
          </section>

          <section className="drawer-section">
            <h3>P12 password</h3>
            {missing ? (
              <div className="soft-note">
                <Info size={17} aria-hidden="true" />
                <p>This record has no P12 file or password. Download the embedded provisioning profile instead.</p>
              </div>
            ) : passwordState.phase === 'loading' ? (
              <div className="password-box password-loading">
                <LoaderCircle size={17} className="spin" aria-hidden="true" />
                <span>Fetching password from the vault…</span>
              </div>
            ) : passwordState.phase === 'error' ? (
              <div className="soft-note soft-note-error">
                <Info size={17} aria-hidden="true" />
                <p>
                  {passwordState.message} You can still download{' '}
                  <a href={certDownloadUrl(cert.id, 'password.txt')}>password.txt</a>.
                </p>
              </div>
            ) : passwordState.phase === 'ready' ? (
              <div className="password-box">
                <code className="password-value">{revealed ? passwordState.value : '•'.repeat(Math.max(8, passwordState.value.length))}</code>
                <div className="password-actions">
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => setRevealed((value) => !value)}
                    aria-label={revealed ? 'Hide password' : 'Show password'}
                  >
                    {revealed ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                  <button
                    type="button"
                    className="copy-button"
                    onClick={handleCopyPassword}
                  >
                    {copied ? <Check size={15} /> : <Copy size={15} />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            ) : null}
          </section>

          <p className="drawer-footnote">
            <Info size={14} aria-hidden="true" />
            Data comes from the public NexCerts repository through sideloading.net. Use certificates only for
            lawful sideloading.
          </p>
        </div>
      </aside>
    </div>,
    document.body,
  );
}
