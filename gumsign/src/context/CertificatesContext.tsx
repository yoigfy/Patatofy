import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { fetchCertificates } from '../lib/api';
import type { CertLists } from '../types';

type LoadStatus = 'loading' | 'ready' | 'error';

interface CertificatesContextValue {
  lists: CertLists;
  status: LoadStatus;
  error: string | null;
  refreshing: boolean;
  lastSynced: number | null;
  refresh: () => Promise<void>;
}

const EMPTY_LISTS: CertLists = { all: [], signed: [], revoked: [], missingP12: [] };

const CertificatesContext = createContext<CertificatesContextValue | null>(null);

export function CertificatesProvider({ children }: { children: ReactNode }) {
  const [lists, setLists] = useState<CertLists>(EMPTY_LISTS);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState<number | null>(null);
  const hasLoaded = useRef(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    if (!hasLoaded.current) setStatus('loading');

    try {
      const data = await fetchCertificates();
      setLists(data);
      hasLoaded.current = true;
      setLastSynced(Date.now());
      setStatus('ready');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load certificates.');
      if (!hasLoaded.current) setStatus('error');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({ lists, status, error, refreshing, lastSynced, refresh }),
    [lists, status, error, refreshing, lastSynced, refresh],
  );

  return <CertificatesContext.Provider value={value}>{children}</CertificatesContext.Provider>;
}

export function useCertificates(): CertificatesContextValue {
  const context = useContext(CertificatesContext);
  if (!context) throw new Error('useCertificates must be used inside CertificatesProvider');
  return context;
}
