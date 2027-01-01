import {
  ArrowRight,
  ArrowUpRight,
  Archive,
  BadgeCheck,
  FileSignature,
  FileWarning,
  GlobeLock,
  KeyRound,
  Layers,
  LogIn,
  RefreshCw,
  ShieldCheck,
  ShieldX,
  TriangleAlert,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CertificateCard from '../components/CertificateCard';
import CertificateDrawer from '../components/CertificateDrawer';
import StatusBadge from '../components/StatusBadge';
import { useCertificates } from '../context/CertificatesContext';
import { useToast } from '../context/ToastContext';
import { allCertificatesUrl } from '../lib/api';
import { certNumber, certTitle, formatDate, parseDate, statusKey } from '../lib/format';
import type { Certificate, VaultTab } from '../types';

interface Selection {
  cert: Certificate;
  tab: VaultTab;
}

export default function Overview() {
  const { lists, status, error, refreshing, refresh } = useCertificates();
  const { notify } = useToast();
  const [selection, setSelection] = useState<Selection | null>(null);
  const closeDrawer = useCallback(() => setSelection(null), []);

  const loading = status === 'loading';

  const recent = useMemo(
    () =>
      [...lists.all]
        .sort(
          (a, b) =>
            (parseDate(b.valid_from)?.getTime() ?? 0) - (parseDate(a.valid_from)?.getTime() ?? 0),
        )
        .slice(0, 5),
    [lists.all],
  );

  const stats = [
    { label: 'Signed & ready', value: lists.signed.length, icon: BadgeCheck, tone: 'green' },
    { label: 'Revoked', value: lists.revoked.length, icon: ShieldX, tone: 'red' },
    { label: 'Missing P12', value: lists.missingP12.length, icon: FileWarning, tone: 'amber' },
    { label: 'In the vault', value: lists.all.length, icon: Layers, tone: 'pink' },
  ];

  function openCert(cert: Certificate, tab: VaultTab) {
    setSelection({ cert, tab });
  }

  return (
    <div className="page overview-page">
      <header className="page-top">
        <div>
          <h1>
            Gumsign<span className="accent-dot">.</span>
          </h1>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void refresh()}
            disabled={refreshing}
          >
            <RefreshCw size={16} className={refreshing ? 'spin' : undefined} aria-hidden="true" />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
          <a
            className="btn btn-dark"
            href={allCertificatesUrl}
            onClick={() => notify('Downloading all certificates as a ZIP', 'success')}
          >
            <Archive size={16} aria-hidden="true" />
            All certs .zip
          </a>
        </div>
      </header>

      {error && status === 'ready' && (
        <div className="inline-alert" role="status">
          <TriangleAlert size={17} aria-hidden="true" />
          <span>Could not refresh the vault.</span>
          <button type="button" onClick={() => void refresh()}>
            Try again
          </button>
        </div>
      )}

      <section className="hero-panel" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h2 id="hero-title">
            Install IPA files <span className="hero-highlight">directly</span> from your iPhone. Get free
            certificates and sign apps in your browser.
          </h2>
          <div className="hero-actions">
            <Link to="/certificates" className="btn btn-dark">
              Browse the vault <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/signer" className="btn btn-hero-ghost">
              <FileSignature size={16} aria-hidden="true" />
              Sign an IPA
            </Link>
            <Link to="/signin" className="btn btn-hero-ghost">
              <LogIn size={16} aria-hidden="true" />
              Sign in
            </Link>
          </div>
        </div>
      </section>

      <section className="stats-grid" aria-label="Vault summary">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article key={stat.label} className={`stat-card stat-${stat.tone}`}>
              <div className="stat-head">
                <span className="stat-label">{stat.label}</span>
                <span className="stat-icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
              </div>
              <div className="stat-value">
                {status === 'error' ? '—' : loading ? <span className="value-skeleton" /> : stat.value}
              </div>
            </article>
          );
        })}
      </section>

      <div className="overview-columns">
        <section className="panel ready-panel">
          <div className="panel-head">
            <h2>Signed certificates</h2>
            <Link to="/certificates?tab=signed" className="text-link">
              View signed <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="ready-grid" aria-label="Loading signed certificates">
              <div className="cert-skeleton" />
              <div className="cert-skeleton" />
            </div>
          ) : lists.signed.length > 0 ? (
            <div className="ready-grid">
              {lists.signed.map((cert) => (
                <CertificateCard key={cert.id} cert={cert} tab="signed" onOpen={openCert} />
              ))}
            </div>
          ) : (
            <div className="empty-state compact">
              <span className="empty-icon">
                <ShieldCheck size={24} />
              </span>
              <h3>No signed certificates</h3>
              <Link to="/certificates" className="btn btn-ghost btn-sm">
                Open the vault
              </Link>
            </div>
          )}
        </section>

        <section className="panel toolbox-panel">
          <div className="panel-head">
            <h2>Tools</h2>
          </div>

          <div className="tool-list">
            <Link to="/signin" className="tool-item tool-signin">
              <span className="tool-icon" aria-hidden="true">
                <LogIn size={20} />
              </span>
              <strong>Sign in</strong>
              <span className="tool-arrow" aria-hidden="true">
                <ArrowRight size={16} />
              </span>
            </Link>

            <Link to="/signer" className="tool-item tool-signer">
              <span className="tool-icon" aria-hidden="true">
                <FileSignature size={20} />
              </span>
              <strong>IPA signer</strong>
              <span className="tool-arrow" aria-hidden="true">
                <ArrowRight size={16} />
              </span>
            </Link>

            <Link to="/profiles" className="tool-item tool-dns">
              <span className="tool-icon" aria-hidden="true">
                <GlobeLock size={20} />
              </span>
              <strong>RevokeDNS</strong>
              <span className="tool-arrow" aria-hidden="true">
                <ArrowRight size={16} />
              </span>
            </Link>

            <Link to="/checker" className="tool-item tool-checker">
              <span className="tool-icon" aria-hidden="true">
                <BadgeCheck size={20} />
              </span>
              <strong>Certificate checker</strong>
              <span className="tool-arrow" aria-hidden="true">
                <ArrowRight size={16} />
              </span>
            </Link>

            <Link to="/cracker" className="tool-item tool-cracker">
              <span className="tool-icon" aria-hidden="true">
                <KeyRound size={20} />
              </span>
              <strong>P12 cracker</strong>
              <span className="tool-arrow" aria-hidden="true">
                <ArrowRight size={16} />
              </span>
            </Link>
          </div>
        </section>
      </div>

      <section className="panel recent-panel">
        <div className="panel-head">
          <h2>Recently added</h2>
          <Link to="/certificates" className="text-link">
            View all <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="table-skeleton" aria-label="Loading recent certificates">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="table-skeleton-row" />
            ))}
          </div>
        ) : recent.length > 0 ? (
          <div className="table-scroll">
            <table className="cert-table">
              <thead>
                <tr>
                  <th scope="col">Certificate</th>
                  <th scope="col">Status</th>
                  <th scope="col">Vault ID</th>
                  <th scope="col">Valid to</th>
                  <th scope="col">
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {recent.map((cert) => {
                  const signed = statusKey(cert.status) === 'signed';
                  return (
                    <tr key={cert.id}>
                      <td>
                        <button
                          type="button"
                          className="table-cert"
                          onClick={() => openCert(cert, 'all')}
                        >
                          <span className={`table-emblem ${signed ? 'emblem-signed' : 'emblem-revoked'}`}>
                            {signed ? <ShieldCheck size={17} /> : <ShieldX size={17} />}
                          </span>
                          <span className="table-cert-copy">
                            <strong>{certTitle(cert)}</strong>
                            <span>{cert.name}</span>
                          </span>
                        </button>
                      </td>
                      <td>
                        <StatusBadge status={cert.status} size="sm" />
                      </td>
                      <td className="mono table-id">{certNumber(cert.id)}</td>
                      <td className="table-date">{formatDate(cert.valid_to)}</td>
                      <td className="table-action-cell">
                        <button
                          type="button"
                          className="table-open"
                          onClick={() => openCert(cert, 'all')}
                          aria-label={`Open ${certTitle(cert)}`}
                        >
                          <ArrowUpRight size={17} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state compact">
            <span className="empty-icon">
              <Layers size={24} />
            </span>
            <h3>The vault is empty</h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void refresh()}>
              Refresh vault
            </button>
          </div>
        )}
      </section>

      <CertificateDrawer
        cert={selection?.cert ?? null}
        tab={selection?.tab ?? 'all'}
        onClose={closeDrawer}
      />
    </div>
  );
}
