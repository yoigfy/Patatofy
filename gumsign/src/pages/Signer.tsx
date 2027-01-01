import {
  CircleCheck,
  CloudUpload,
  Download,
  Eye,
  EyeOff,
  FileKey2,
  FileSignature,
  FileText,
  LoaderCircle,
  LockKeyhole,
  Package,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TriangleAlert,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import FileDrop from '../components/FileDrop';
import { useCertificates } from '../context/CertificatesContext';
import { useToast } from '../context/ToastContext';
import { certDownloadUrl, fetchCertificatePassword } from '../lib/api';
import { certNumber, certTitle, daysUntil, formatDate, formatBytes, statusKey } from '../lib/format';
import { prepareInstallLink } from '../lib/install';
import {
  SIGN_STEP_LABELS,
  signIpaInBrowser,
  type SignMeta,
  type SignStep,
} from '../lib/signer';
import type { Certificate } from '../types';

const NO_CERT_MESSAGE = 'There is not a working certificate. Please try again later.';

const QUICK_APPS = [
  { id: 'ksign', name: 'KSign', version: '1.6', file: 'ksign.ipa' },
  { id: 'esign', name: 'ESign', version: '5.0.2', file: 'esign.ipa' },
];

function isWorking(cert: Certificate): boolean {
  if (statusKey(cert.status) !== 'signed') return false;
  const days = daysUntil(cert.valid_to);
  return days === null || days >= 0;
}

type SignSource = 'vault' | 'upload';

type SignOutcome =
  | { kind: 'idle' }
  | { kind: 'signing'; stage: 'fetching' | SignStep }
  | {
      kind: 'success';
      fileName: string;
      size: number;
      url: string;
      data: Uint8Array;
      meta: SignMeta;
    }
  | { kind: 'error'; message: string };

type InstallState =
  | { phase: 'idle' }
  | { phase: 'uploading'; percent: number }
  | { phase: 'ready'; href: string }
  | { phase: 'error'; message: string };

function isIOS(): boolean {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export default function Signer() {
  const { lists, status, error, refreshing, refresh } = useCertificates();
  const { notify } = useToast();

  const working = useMemo(
    () =>
      lists.signed
        .filter(isWorking)
        .sort((a, b) => (daysUntil(b.valid_to) ?? 0) - (daysUntil(a.valid_to) ?? 0)),
    [lists.signed],
  );

  const [source, setSource] = useState<SignSource>('vault');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [p12File, setP12File] = useState<File | null>(null);
  const [provFile, setProvFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [ipaFile, setIpaFile] = useState<File | null>(null);
  const [outcome, setOutcome] = useState<SignOutcome>({ kind: 'idle' });
  const [install, setInstall] = useState<InstallState>({ phase: 'idle' });
  const [quickName, setQuickName] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const autoPicked = useRef(false);
  const resultUrl = useRef<string | null>(null);

  const signing = outcome.kind === 'signing';
  const loadingList = status === 'loading';
  const vaultReady = status === 'ready';
  const noWorkingCert = vaultReady && working.length === 0;
  const selected = working.find((cert) => cert.id === selectedId) ?? null;

  useEffect(() => {
    if (autoPicked.current || status !== 'ready') return;
    autoPicked.current = true;
    if (working.length > 0) setSelectedId(working[0].id);
    else setSource('upload');
  }, [status, working]);

  useEffect(() => {
    return () => {
      if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
    };
  }, []);

  function releaseResult() {
    if (resultUrl.current) {
      URL.revokeObjectURL(resultUrl.current);
      resultUrl.current = null;
    }
  }

  function changeSource(next: SignSource) {
    if (signing) return;
    setSource(next);
    if (outcome.kind === 'error') setOutcome({ kind: 'idle' });
  }

  function chooseCert(cert: Certificate) {
    setSelectedId(cert.id);
    if (outcome.kind === 'error') setOutcome({ kind: 'idle' });
  }

  function signAnother() {
    releaseResult();
    setIpaFile(null);
    setInstall({ phase: 'idle' });
    setOutcome({ kind: 'idle' });
  }

  function fail(message: string) {
    setOutcome({ kind: 'error', message });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (signing) return;

    if (!ipaFile) {
      fail('Add an .ipa file first.');
      return;
    }

    await runSign(ipaFile, false);
  }

  async function handleQuick(app: (typeof QUICK_APPS)[number]) {
    if (signing) return;
    setQuickName(app.name);
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}apps/${app.file}`);
      if (!response.ok) {
        throw new Error(`Could not download ${app.name} (HTTP ${response.status}).`);
      }
      const blob = await response.blob();
      const file = new File([blob], app.file, { type: 'application/octet-stream' });
      setIpaFile(file);
      await runSign(file, true);
    } catch (caught) {
      setQuickName(null);
      fail(caught instanceof Error ? caught.message : `Could not download ${app.name}.`);
    }
  }

  async function runSign(file: File, autoInstall: boolean) {
    releaseResult();
    setInstall({ phase: 'idle' });
    setOutcome({ kind: 'signing', stage: 'fetching' });

    try {
      const ipa = await file.arrayBuffer();
      let p12: ArrayBuffer;
      let prov: ArrayBuffer;
      let p12Password: string;

      if (source === 'vault') {
        if (!vaultReady) {
          throw new Error('The vault is not ready yet. Wait a moment, or upload your own P12.');
        }
        if (!selected) {
          throw new Error(NO_CERT_MESSAGE);
        }
        const [p12Response, provResponse, vaultPassword] = await Promise.all([
          fetch(certDownloadUrl(selected.id, 'cert.p12')),
          fetch(certDownloadUrl(selected.id, 'cert.mobileprovision')),
          fetchCertificatePassword(selected.id),
        ]);
        if (!p12Response.ok) {
          throw new Error(`Could not download the certificate P12 (HTTP ${p12Response.status}).`);
        }
        if (!provResponse.ok) {
          throw new Error(`Could not download the provisioning profile (HTTP ${provResponse.status}).`);
        }
        [p12, prov] = await Promise.all([p12Response.arrayBuffer(), provResponse.arrayBuffer()]);
        p12Password = vaultPassword;
      } else {
        if (!p12File) throw new Error('Add a .p12 or .pfx file.');
        if (!provFile) throw new Error('Add a .mobileprovision file.');
        if (!password) throw new Error('Enter the P12 password.');
        [p12, prov] = await Promise.all([p12File.arrayBuffer(), provFile.arrayBuffer()]);
        p12Password = password;
      }

      const result = await signIpaInBrowser({ ipa, p12, prov, password: p12Password }, (step) => {
        setOutcome({ kind: 'signing', stage: step });
      });

      const fileName = `${file.name.replace(/\.ipa$/i, '') || 'app'}-signed.ipa`;
      const url = URL.createObjectURL(
        new Blob([result.data as unknown as BlobPart], { type: 'application/octet-stream' }),
      );
      resultUrl.current = url;
      setOutcome({
        kind: 'success',
        fileName,
        size: result.data.byteLength,
        url,
        data: result.data,
        meta: result.meta,
      });
      notify('IPA signed on this device', 'success');
      if (autoInstall) {
        await startInstall(result.data, fileName, result.meta);
      }
    } catch (caught) {
      fail(caught instanceof Error ? caught.message : 'Signing failed. Try again.');
    } finally {
      setQuickName(null);
    }
  }

  async function handleInstall() {
    if (outcome.kind !== 'success' || install.phase === 'uploading') return;
    await startInstall(outcome.data, outcome.fileName, outcome.meta);
  }

  async function startInstall(data: Uint8Array, fileName: string, meta: SignMeta) {
    setInstall({ phase: 'uploading', percent: 0 });
    try {
      const blob = new Blob([data as unknown as BlobPart], { type: 'application/octet-stream' });
      const href = await prepareInstallLink(blob, fileName, meta, (percent) => {
        setInstall({ phase: 'uploading', percent });
      });
      setInstall({ phase: 'ready', href });
      if (isIOS()) window.location.href = href;
    } catch (caught) {
      setInstall({
        phase: 'error',
        message: caught instanceof Error ? caught.message : 'Could not prepare the install link.',
      });
    }
  }

  const submitDisabled =
    signing || !ipaFile || (source === 'vault' && (!vaultReady || working.length === 0));

  return (
    <div className="page signer-page">
      <header className="page-top">
        <div>
          <h1>
            IPA signer<span className="accent-dot">.</span>
          </h1>
        </div>
      </header>

      <div className="tool-single">
        <section className="panel device-card quick-install" aria-labelledby="quick-install-title">
          <div className="device-head">
            <span className="device-icon" aria-hidden="true">
              <Smartphone size={21} />
            </span>
            <div>
              <h2 id="quick-install-title">KSign and ESign</h2>
              <p>Install these apps directly. They get signed with your certificate choice below.</p>
            </div>
          </div>

          <div className="device-actions">
            {QUICK_APPS.map((app) => (
              <button
                key={app.id}
                type="button"
                className="btn btn-dark"
                onClick={() => void handleQuick(app)}
                disabled={signing}
              >
                {signing ? (
                  <LoaderCircle size={16} className="spin" aria-hidden="true" />
                ) : (
                  <Smartphone size={16} aria-hidden="true" />
                )}
                {quickName === app.name ? `Preparing ${app.name}…` : `Install ${app.name}`}
              </button>
            ))}
          </div>
        </section>

        <form ref={formRef} className="tool-form-card" onSubmit={handleSubmit} noValidate>
          <div className="form-head">
            <h2>Sign an IPA</h2>
          </div>

          <div className="source-toggle" role="group" aria-label="Certificate source">
            <button
              type="button"
              className={source === 'vault' ? 'active' : ''}
              aria-pressed={source === 'vault'}
              onClick={() => changeSource('vault')}
              disabled={signing}
            >
              <ShieldCheck size={13} aria-hidden="true" />
              From vault
            </button>
            <button
              type="button"
              className={source === 'upload' ? 'active' : ''}
              aria-pressed={source === 'upload'}
              onClick={() => changeSource('upload')}
              disabled={signing}
            >
              <CloudUpload size={13} aria-hidden="true" />
              Upload files
            </button>
          </div>

          {source === 'vault' ? (
            <div className="form-block">
              <div className="form-block-head">
                <span className="field-label">Working certificates</span>
                {status === 'error' && (
                  <button
                    type="button"
                    className="text-link as-button"
                    onClick={() => void refresh()}
                    disabled={refreshing}
                  >
                    <RefreshCw size={13} className={refreshing ? 'spin' : undefined} aria-hidden="true" />
                    {refreshing ? 'Refreshing…' : 'Refresh'}
                  </button>
                )}
              </div>

              {loadingList ? (
                <div className="cert-options" aria-label="Loading certificates">
                  <div className="table-skeleton-row" />
                </div>
              ) : status === 'error' ? (
                <div className="inline-alert" role="alert">
                  <TriangleAlert size={16} aria-hidden="true" />
                  <span>Could not load the vault. {error ?? 'The API did not answer.'}</span>
                </div>
              ) : noWorkingCert ? (
                <div className="inline-alert" role="alert">
                  <TriangleAlert size={16} aria-hidden="true" />
                  <span>
                    {NO_CERT_MESSAGE}{' '}
                    <button type="button" className="text-link as-button" onClick={() => changeSource('upload')}>
                      Upload files
                    </button>
                  </span>
                </div>
              ) : (
                <div className="cert-options" role="radiogroup" aria-label="Working certificates">
                  {working.map((cert) => {
                    const active = cert.id === selectedId;
                    return (
                      <button
                        key={cert.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`cert-option${active ? ' active' : ''}`}
                        onClick={() => chooseCert(cert)}
                        disabled={signing}
                      >
                        <span className="cert-option-icon" aria-hidden="true">
                          <ShieldCheck size={17} />
                        </span>
                        <span className="cert-option-copy">
                          <strong>{certTitle(cert)}</strong>
                          <span>
                            {certNumber(cert.id)} · {formatDate(cert.valid_to)}
                          </span>
                        </span>
                        <span className="cert-option-radio" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="form-block">
                <div className="form-block-head">
                  <span className="field-label">P12 certificate</span>
                </div>
                <FileDrop
                  id="signer-p12"
                  accept=".p12,.pfx"
                  file={p12File}
                  onFile={(file) => {
                    setP12File(file);
                    if (outcome.kind === 'error') setOutcome({ kind: 'idle' });
                  }}
                  label="Drop a .p12 or .pfx here"
                  hint="or browse your files"
                  icon={<FileKey2 size={21} />}
                  disabled={signing}
                />
              </div>

              <div className="form-block">
                <div className="form-block-head">
                  <span className="field-label">Provisioning profile</span>
                </div>
                <FileDrop
                  id="signer-prov"
                  accept=".mobileprovision,.provisionprofile"
                  file={provFile}
                  onFile={(file) => {
                    setProvFile(file);
                    if (outcome.kind === 'error') setOutcome({ kind: 'idle' });
                  }}
                  label="Drop a .mobileprovision here"
                  hint="or browse your files"
                  icon={<FileText size={21} />}
                  disabled={signing}
                />
              </div>

              <div className="form-block">
                <div className="form-block-head">
                  <label className="field-label" htmlFor="signer-password">
                    P12 password
                  </label>
                </div>
                <div className="password-input">
                  <LockKeyhole size={17} aria-hidden="true" />
                  <input
                    id="signer-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Certificate password"
                    autoComplete="off"
                    disabled={signing}
                  />
                  <button
                    type="button"
                    className="reveal-button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    disabled={signing}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>
            </>
          )}

          <div className="form-block">
            <div className="form-block-head">
              <span className="field-label">IPA file</span>
            </div>
            <FileDrop
              id="signer-ipa"
              accept=".ipa,.tipa,application/octet-stream,application/zip"
              file={ipaFile}
              onFile={(file) => {
                setIpaFile(file);
                if (outcome.kind === 'error') setOutcome({ kind: 'idle' });
              }}
              label="Drop an .ipa here"
              hint="or browse your files"
              icon={<Package size={21} />}
              disabled={signing}
            />
          </div>

          <button type="submit" className="btn btn-dark btn-block btn-lg form-submit" disabled={submitDisabled}>
            {signing ? (
              <LoaderCircle size={19} className="spin" aria-hidden="true" />
            ) : (
              <FileSignature size={19} aria-hidden="true" />
            )}
            {signing ? 'Signing IPA…' : 'Sign IPA'}
          </button>
        </form>

        <section aria-label="Signing result">
          <div className="sr-only" role="status" aria-live="polite">
            {outcome.kind === 'signing'
              ? 'Signing IPA'
              : outcome.kind === 'success'
                ? 'IPA signed'
                : outcome.kind === 'error'
                  ? 'Signing failed'
                  : ''}
          </div>

          {outcome.kind === 'signing' && (
            <div className="result-state result-loading" role="status">
              <span className="result-state-icon result-state-loading-icon" aria-hidden="true">
                <FileSignature size={26} />
              </span>
              <LoaderCircle size={20} className="spin result-spinner" aria-hidden="true" />
              <h2>
                {outcome.stage === 'fetching' ? 'Preparing…' : SIGN_STEP_LABELS[outcome.stage]}
              </h2>
            </div>
          )}

          {outcome.kind === 'success' && (
            <div className="crack-success">
              <div className="crack-success-head">
                <span className="success-burst" aria-hidden="true">
                  <Sparkles size={26} />
                </span>
                <div>
                  <h2>Signed.</h2>
                  <p>{outcome.fileName}</p>
                </div>
              </div>

              <div className="crack-password-box">
                <div className="crack-password-row">
                  <code>{formatBytes(outcome.size)}</code>
                  <div className="crack-actions">
                    {install.phase === 'ready' ? (
                      <a className="btn btn-dark crack-copy-button" href={install.href}>
                        <Smartphone size={16} aria-hidden="true" />
                        Install now
                      </a>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-dark crack-copy-button"
                        onClick={() => void handleInstall()}
                        disabled={install.phase === 'uploading'}
                      >
                        {install.phase === 'uploading' ? (
                          <LoaderCircle size={16} className="spin" aria-hidden="true" />
                        ) : (
                          <Smartphone size={16} aria-hidden="true" />
                        )}
                        {install.phase === 'uploading'
                          ? `Preparing… ${install.percent}%`
                          : 'Install on iPhone'}
                      </button>
                    )}
                    <a
                      className="btn btn-ghost crack-copy-button"
                      href={outcome.url}
                      download={outcome.fileName}
                    >
                      <Download size={16} aria-hidden="true" />
                      Download .ipa
                    </a>
                  </div>
                </div>
                {install.phase === 'uploading' && (
                  <p className="install-status">Uploading the IPA for the install link…</p>
                )}
                {install.phase === 'ready' && (
                  <p className="install-status">Tap "Install now" on your iPhone. The link works for 1 hour.</p>
                )}
                {install.phase === 'error' && (
                  <p className="install-status install-status-error">
                    {install.message} Use Download .ipa instead.
                  </p>
                )}
              </div>

              <div className="crack-next">
                <span>
                  <CircleCheck size={18} aria-hidden="true" />
                  {outcome.fileName}
                </span>
                <button type="button" className="text-link as-button" onClick={signAnother}>
                  <RefreshCw size={14} aria-hidden="true" />
                  Sign another
                </button>
              </div>
            </div>
          )}

          {outcome.kind === 'error' && (
            <div className="result-state result-error" role="alert">
              <span className="result-state-icon" aria-hidden="true">
                <TriangleAlert size={28} />
              </span>
              <h2>Signing failed.</h2>
              <p>{outcome.message}</p>
              <div className="error-actions">
                <button
                  type="button"
                  className="btn btn-dark"
                  onClick={() => formRef.current?.requestSubmit()}
                  disabled={signing}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  Try again
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
