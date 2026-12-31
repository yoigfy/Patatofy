import {
  Archive,
  ChevronLeft,
  ChevronRight,
  FileWarning,
  Inbox,
  Layers,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldX,
  TriangleAlert,
  X,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import CertificateCard from '../components/CertificateCard';
import CertificateDrawer from '../components/CertificateDrawer';
import { useCertificates } from '../context/CertificatesContext';
import { useToast } from '../context/ToastContext';
import { allCertificatesUrl } from '../lib/api';
import { certTitle, parseDate } from '../lib/format';
import type { Certificate, VaultTab } from '../types';

const PAGE_SIZE = 9;

const TABS: { id: VaultTab; label: string; icon: typeof Layers }[] = [
  { id: 'all', label: 'All', icon: Layers },
  { id: 'signed', label: 'Signed', icon: ShieldCheck },
  { id: 'revoked', label: 'Revoked', icon: ShieldX },
  { id: 'missingP12', label: 'No P12', icon: FileWarning },
];

type SortKey = 'newest' | 'expiry' | 'name' | 'id';

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'expiry', label: 'Expiring soonest' },
  { value: 'name', label: 'Name A–Z' },
  { value: 'id', label: 'Highest vault ID' },
];

function isVaultTab(value: string | null): value is VaultTab {
  return value === 'all' || value === 'signed' || value === 'revoked' || value === 'missingP12';
}

function isSortKey(value: string | null): value is SortKey {
  return value === 'newest' || value === 'expiry' || value === 'name' || value === 'id';
}

function pageItems(current: number, total: number): (number | 'dots-left' | 'dots-right')[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, 'dots-right', total];
  if (current >= total - 3) return [1, 'dots-left', total - 4, total - 3, total - 2, total - 1, total];
  return [1, 'dots-left', current - 1, current, current + 1, 'dots-right', total];
}

export default function Certificates() {
  const { lists, status, error, refreshing, refresh } = useCertificates();
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState<{ cert: Certificate; tab: VaultTab } | null>(null);
  const closeDrawer = useCallback(() => setSelection(null), []);

  const rawTab = searchParams.get('tab');
  const tab: VaultTab = isVaultTab(rawTab) ? rawTab : 'all';
  const rawSort = searchParams.get('sort');
  const sort: SortKey = isSortKey(rawSort) ? rawSort : 'newest';
  const parsedPage = Number(searchParams.get('page') ?? '1');
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.floor(parsedPage) : 1;

  const loading = status === 'loading';
  const ready = status === 'ready';

  function updateParams(patch: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === '') next.delete(key);
      else next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  }

  function changeTab(nextTab: VaultTab) {
    setQuery('');
    updateParams({ tab: nextTab === 'all' ? null : nextTab, page: null });
  }

  function changeSort(nextSort: string) {
    updateParams({ sort: nextSort === 'newest' ? null : nextSort, page: null });
  }

  function changeQuery(value: string) {
    setQuery(value);
    if (page !== 1) updateParams({ page: null });
  }

  function clearQuery() {
    setQuery('');
    updateParams({ page: null });
  }

  function goToPage(nextPage: number) {
    updateParams({ page: nextPage <= 1 ? null : String(nextPage) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const source = lists[tab] ?? [];
    const matched = needle
      ? source.filter((cert) => {
          const haystack = [
            cert.name,
            cert.nickname ?? '',
            cert.folder_name,
            String(cert.id),
            `#${cert.id}`,
            cert.status,
          ]
            .join(' ')
            .toLowerCase();
          return haystack.includes(needle);
        })
      : source;

    const sorted = [...matched];
    sorted.sort((a, b) => {
      if (sort === 'expiry') {
        return (
          (parseDate(a.valid_to)?.getTime() ?? Number.MAX_SAFE_INTEGER) -
          (parseDate(b.valid_to)?.getTime() ?? Number.MAX_SAFE_INTEGER)
        );
      }
      if (sort === 'name') return certTitle(a).localeCompare(certTitle(b), 'en');
      if (sort === 'id') return b.id - a.id;
      return (
        (parseDate(b.valid_from)?.getTime() ?? 0) - (parseDate(a.valid_from)?.getTime() ?? 0) ||
        b.id - a.id
      );
    });
    return sorted;
  }, [lists, tab, query, sort]);

  const totalResults = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalResults / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const visible = filtered.slice(startIndex, startIndex + PAGE_SIZE);
  const rangeStart = totalResults === 0 ? 0 : startIndex + 1;
  const rangeEnd = Math.min(startIndex + PAGE_SIZE, totalResults);

  function openCert(cert: Certificate, sourceTab: VaultTab) {
    setSelection({ cert, tab: sourceTab });
  }

  return (
    <div className="page certificates-page">
      <header className="page-top">
        <div>
          <h1>
            Vault<span className="accent-dot">.</span>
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
            Download all .zip
          </a>
        </div>
      </header>

      {error && ready && (
        <div className="inline-alert" role="status">
          <TriangleAlert size={17} aria-hidden="true" />
          <span>Could not refresh the vault. You are looking at the last loaded records.</span>
          <button type="button" onClick={() => void refresh()}>
            Try again
          </button>
        </div>
      )}

      <div className="vault-tabs" role="group" aria-label="Filter certificates">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`vault-tab${active ? ' active' : ''}`}
              aria-pressed={active}
              onClick={() => changeTab(item.id)}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="vault-toolbar">
        <label className="search-field">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search certificates</span>
          <input
            type="search"
            value={query}
            onChange={(event) => changeQuery(event.target.value)}
            placeholder="Search by name, nickname, or vault ID…"
            autoComplete="off"
          />
          {query && (
            <button type="button" onClick={clearQuery} aria-label="Clear search">
              <X size={16} />
            </button>
          )}
        </label>

        <label className="sort-field">
          <span className="sr-only">Sort certificates</span>
          <select value={sort} onChange={(event) => changeSort(event.target.value)}>
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <div className="vault-grid" aria-label="Loading certificates">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="cert-skeleton" />
          ))}
        </div>
      ) : status === 'error' ? (
        <div className="state-panel">
          <span className="state-icon state-icon-error" aria-hidden="true">
            <TriangleAlert size={28} />
          </span>
          <h2>Could not load the vault.</h2>
          <p>{error ?? 'The API did not answer.'}</p>
          <button type="button" className="btn btn-dark" onClick={() => void refresh()}>
            <RefreshCw size={16} className={refreshing ? 'spin' : undefined} aria-hidden="true" />
            {refreshing ? 'Trying again…' : 'Try again'}
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="state-panel">
          <span className="state-icon" aria-hidden="true">
            <Inbox size={28} />
          </span>
          <h2>{query.trim() ? 'No records match that search.' : 'Nothing here yet.'}</h2>
          {query.trim() ? (
            <button type="button" className="btn btn-ghost" onClick={clearQuery}>
              Clear search
            </button>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={() => void refresh()}>
              Refresh vault
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="results-line">
            <span>
              Showing <strong>{rangeStart}–{rangeEnd}</strong> of <strong>{totalResults}</strong>{' '}
              {totalResults === 1 ? 'record' : 'records'}
            </span>
            {query.trim() && (
              <button type="button" className="text-link as-button" onClick={clearQuery}>
                Clear “{query.trim()}”
              </button>
            )}
          </div>

          <div className="vault-grid">
            {visible.map((cert) => (
              <CertificateCard key={`${tab}-${cert.id}`} cert={cert} tab={tab} onOpen={openCert} />
            ))}
          </div>

          {totalPages > 1 && (
            <nav className="pagination" aria-label="Certificate pages">
              <button
                type="button"
                className="page-button page-arrow"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                aria-label="Previous page"
              >
                <ChevronLeft size={18} />
              </button>

              {pageItems(currentPage, totalPages).map((item) =>
                typeof item === 'number' ? (
                  <button
                    key={item}
                    type="button"
                    className={`page-button${item === currentPage ? ' active' : ''}`}
                    onClick={() => goToPage(item)}
                    aria-label={`Page ${item}`}
                    aria-current={item === currentPage ? 'page' : undefined}
                  >
                    {item}
                  </button>
                ) : (
                  <span key={item} className="page-dots" aria-hidden="true">
                    …
                  </span>
                ),
              )}

              <button
                type="button"
                className="page-button page-arrow"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                aria-label="Next page"
              >
                <ChevronRight size={18} />
              </button>
            </nav>
          )}
        </>
      )}

      <CertificateDrawer
        cert={selection?.cert ?? null}
        tab={selection?.tab ?? 'all'}
        onClose={closeDrawer}
      />
    </div>
  );
}
