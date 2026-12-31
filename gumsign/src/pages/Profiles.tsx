import {
  CircleCheck,
  Download,
  GlobeLock,
  Info,
  LoaderCircle,
  RefreshCw,
  Smartphone,
  TriangleAlert,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useToast } from '../context/ToastContext';
import {
  buildRevokeDnsProfile,
  buildWebClipProfile,
  checkRevokeDnsStatus,
  currentAppUrl,
  downloadProfile,
  type DnsStatus,
} from '../lib/profiles';

type DnsCheckState = 'idle' | 'checking' | DnsStatus;

const DNS_STATUS_LABEL: Record<DnsStatus, { tone: 'good' | 'warn' | 'neutral'; text: string }> = {
  protected: { tone: 'good', text: 'Protected' },
  'install-mode': { tone: 'warn', text: 'Install mode' },
  'not-installed': { tone: 'warn', text: 'Not active' },
  unknown: { tone: 'neutral', text: 'Could not check' },
};

export default function Profiles() {
  const { notify } = useToast();
  const [dnsCheck, setDnsCheck] = useState<DnsCheckState>('idle');
  const appUrl = useMemo(() => currentAppUrl(), []);

  function handleDownloadDns() {
    downloadProfile(buildRevokeDnsProfile(), 'gumsign-revokedns.mobileconfig');
    notify('RevokeDNS profile downloaded', 'success');
  }

  function handleDownloadClip() {
    downloadProfile(buildWebClipProfile(appUrl), 'gumsign-home-screen.mobileconfig');
    notify('Home Screen profile downloaded', 'success');
  }

  async function handleCheckDns() {
    if (dnsCheck === 'checking') return;
    setDnsCheck('checking');
    try {
      setDnsCheck(await checkRevokeDnsStatus());
    } catch {
      setDnsCheck('unknown');
    }
  }

  const status = dnsCheck !== 'idle' && dnsCheck !== 'checking' ? DNS_STATUS_LABEL[dnsCheck] : null;
  const StatusIcon =
    status?.tone === 'good' ? CircleCheck : status?.tone === 'warn' ? TriangleAlert : Info;

  return (
    <div className="page profiles-page">
      <header className="page-top">
        <div>
          <h1>
            RevokeDNS<span className="accent-dot">.</span>
          </h1>
        </div>
      </header>

      <div className="profiles-layout">
        <section className="panel device-card" aria-labelledby="revokedns-title">
          <div className="device-head">
            <span className="device-icon" aria-hidden="true">
              <GlobeLock size={21} />
            </span>
            <h2 id="revokedns-title">RevokeDNS</h2>
          </div>

          <div className="device-actions">
            <button type="button" className="btn btn-dark" onClick={handleDownloadDns}>
              <Download size={16} aria-hidden="true" />
              Download profile
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => void handleCheckDns()}
              disabled={dnsCheck === 'checking'}
            >
              {dnsCheck === 'checking' ? (
                <LoaderCircle size={16} className="spin" aria-hidden="true" />
              ) : (
                <RefreshCw size={16} aria-hidden="true" />
              )}
              {dnsCheck === 'checking' ? 'Checking…' : 'Check status'}
            </button>
          </div>

          {status && (
            <div className={`dns-status dns-status-${status.tone}`} role="status">
              <StatusIcon size={17} aria-hidden="true" />
              <strong>{status.text}</strong>
            </div>
          )}
        </section>

        <section className="panel device-card" aria-labelledby="webclip-title">
          <div className="device-head">
            <span className="device-icon device-icon-pink" aria-hidden="true">
              <Smartphone size={21} />
            </span>
            <h2 id="webclip-title">Home screen app</h2>
          </div>

          <div className="webclip-preview">
            <span className="webclip-icon">
              <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={52} height={52} />
            </span>
            <strong>Gumsign</strong>
          </div>

          <div className="device-actions">
            <button type="button" className="btn btn-dark" onClick={handleDownloadClip}>
              <Download size={16} aria-hidden="true" />
              Download profile
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
