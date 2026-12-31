import {
  CloudUpload,
  Eye,
  EyeOff,
  FileKey2,
  FileText,
  Link2,
  LoaderCircle,
  LockKeyhole,
  ScanSearch,
  TriangleAlert,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import CheckerReport from '../components/CheckerReport';
import FileDrop from '../components/FileDrop';
import { ApiError, checkCertificate } from '../lib/api';
import type { CheckerResult } from '../types';

type SourceMode = 'file' | 'url';

interface CheckerErrorState {
  message: string;
  detail?: string;
  status?: number | null;
  validation?: boolean;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function SourceToggle({
  mode,
  onChange,
  label,
  disabled,
}: {
  mode: SourceMode;
  onChange: (mode: SourceMode) => void;
  label: string;
  disabled: boolean;
}) {
  return (
    <div className="source-toggle" role="group" aria-label={`${label} source`}>
      <button
        type="button"
        className={mode === 'file' ? 'active' : ''}
        aria-pressed={mode === 'file'}
        onClick={() => onChange('file')}
        disabled={disabled}
      >
        <CloudUpload size={13} aria-hidden="true" />
        Upload
      </button>
      <button
        type="button"
        className={mode === 'url' ? 'active' : ''}
        aria-pressed={mode === 'url'}
        onClick={() => onChange('url')}
        disabled={disabled}
      >
        <Link2 size={13} aria-hidden="true" />
        URL
      </button>
    </div>
  );
}

function CheckerLoading() {
  return (
    <div className="result-state result-loading" role="status">
      <span className="result-state-icon result-state-loading-icon" aria-hidden="true">
        <FileKey2 size={26} />
      </span>
      <LoaderCircle size={20} className="spin result-spinner" aria-hidden="true" />
      <h2>Checking…</h2>
    </div>
  );
}

function CheckerError({
  error,
  onEdit,
}: {
  error: CheckerErrorState;
  onEdit: () => void;
}) {
  return (
    <div className="result-state result-error" role="alert">
      <span className="result-state-icon" aria-hidden="true">
        <TriangleAlert size={28} />
      </span>
      <h2>{error.validation ? 'Check the form.' : 'Check failed.'}</h2>
      <p>{error.message}</p>
      {error.detail && (
        <details className="error-detail">
          <summary>Technical detail</summary>
          <pre>{error.detail}</pre>
        </details>
      )}
      <button type="button" className="btn btn-ghost" onClick={onEdit}>
        Back to the form
      </button>
    </div>
  );
}

export default function Checker() {
  const [p12Mode, setP12Mode] = useState<SourceMode>('file');
  const [p12File, setP12File] = useState<File | null>(null);
  const [p12Url, setP12Url] = useState('');

  const [profileMode, setProfileMode] = useState<SourceMode>('file');
  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [profileUrl, setProfileUrl] = useState('');

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<CheckerResult | null>(null);
  const [error, setError] = useState<CheckerErrorState | null>(null);

  const p12Provided = p12Mode === 'file' ? Boolean(p12File) : p12Url.trim().length > 0;
  const profileProvided = profileMode === 'file' ? Boolean(profileFile) : profileUrl.trim().length > 0;

  function resetCheck() {
    setP12Mode('file');
    setP12File(null);
    setP12Url('');
    setProfileMode('file');
    setProfileFile(null);
    setProfileUrl('');
    setPassword('');
    setShowPassword(false);
    setResult(null);
    setError(null);
    setChecking(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (checking) return;

    if (!p12Provided && !profileProvided) {
      setResult(null);
      setError({
        validation: true,
        message: 'Add a P12, a profile, or both.',
      });
      return;
    }

    if (p12Provided) {
      if (p12Mode === 'url' && !isHttpUrl(p12Url.trim())) {
        setResult(null);
        setError({ validation: true, message: 'Enter a full link that starts with http:// or https://.' });
        return;
      }
      if (!password) {
        setResult(null);
        setError({
          validation: true,
          message: 'Enter the P12 password.',
        });
        return;
      }
    }

    if (profileProvided && profileMode === 'url' && !isHttpUrl(profileUrl.trim())) {
      setResult(null);
      setError({ validation: true, message: 'Enter a full link that starts with http:// or https://.' });
      return;
    }

    const form = new FormData();
    if (p12Provided) {
      if (p12Mode === 'file' && p12File) form.append('p12', p12File, p12File.name);
      else form.append('p12_url', p12Url.trim());
      form.append('password', password);
    }
    if (profileProvided) {
      if (profileMode === 'file' && profileFile) form.append('mobileprovision', profileFile, profileFile.name);
      else form.append('mobileprovision_url', profileUrl.trim());
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 90_000);

    setChecking(true);
    setResult(null);
    setError(null);

    try {
      const data = await checkCertificate(form, controller.signal);
      setResult(data);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === 'AbortError') {
        setError({ message: 'The check timed out. Try again.' });
      } else if (caught instanceof ApiError) {
        setError({ message: caught.message, detail: caught.detail, status: caught.status });
      } else {
        setError({ message: caught instanceof Error ? caught.message : 'The check failed. Try again.' });
      }
    } finally {
      window.clearTimeout(timeout);
      setChecking(false);
    }
  }

  return (
    <div className="page checker-page">
      <header className="page-top">
        <div>
          <h1>
            Certificate checker<span className="accent-dot">.</span>
          </h1>
        </div>
      </header>

      <div className="tool-single">
        <form className="tool-form-card" onSubmit={handleSubmit} noValidate>
          <div className="form-head">
            <h2>Check a certificate</h2>
          </div>

          <div className="form-block">
            <div className="form-block-head">
              <span className="field-label">P12 certificate</span>
              <SourceToggle
                mode={p12Mode}
                onChange={setP12Mode}
                label="P12 certificate"
                disabled={checking}
              />
            </div>
            {p12Mode === 'file' ? (
              <FileDrop
                id="p12-file"
                accept=".p12,.pfx"
                file={p12File}
                onFile={setP12File}
                label="Drop a .p12 or .pfx here"
                hint="or browse your files"
                icon={<FileKey2 size={21} />}
                disabled={checking}
              />
            ) : (
              <div className="url-field">
                <Link2 size={17} aria-hidden="true" />
                <input
                  type="url"
                  value={p12Url}
                  onChange={(event) => setP12Url(event.target.value)}
                  placeholder="https://example.com/certificate.p12"
                  aria-label="P12 certificate URL"
                  autoComplete="off"
                  disabled={checking}
                />
              </div>
            )}
          </div>

          <div className="form-block">
            <div className="form-block-head">
              <label className="field-label" htmlFor="p12-password">
                P12 password
              </label>
            </div>
            <div className="password-input">
              <LockKeyhole size={17} aria-hidden="true" />
              <input
                id="p12-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter the certificate password"
                autoComplete="off"
                disabled={checking}
              />
              <button
                type="button"
                className="reveal-button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                disabled={checking}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div className="form-block">
            <div className="form-block-head">
              <span className="field-label">Provisioning profile</span>
              <SourceToggle
                mode={profileMode}
                onChange={setProfileMode}
                label="Provisioning profile"
                disabled={checking}
              />
            </div>
            {profileMode === 'file' ? (
              <FileDrop
                id="profile-file"
                accept=".mobileprovision,.provisionprofile"
                file={profileFile}
                onFile={setProfileFile}
                label="Drop a .mobileprovision here"
                hint="or browse your files"
                icon={<FileText size={21} />}
                disabled={checking}
              />
            ) : (
              <div className="url-field">
                <Link2 size={17} aria-hidden="true" />
                <input
                  type="url"
                  value={profileUrl}
                  onChange={(event) => setProfileUrl(event.target.value)}
                  placeholder="https://example.com/profile.mobileprovision"
                  aria-label="Provisioning profile URL"
                  autoComplete="off"
                  disabled={checking}
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-pink btn-block btn-lg form-submit"
            disabled={checking}
          >
            {checking ? (
              <LoaderCircle size={19} className="spin" aria-hidden="true" />
            ) : (
              <ScanSearch size={19} aria-hidden="true" />
            )}
            {checking ? 'Checking…' : 'Check certificate'}
          </button>
        </form>

        <section className="checker-result-column" aria-label="Check result">
          <div className="sr-only" role="status" aria-live="polite">
            {checking
              ? 'Checking certificate'
              : result
                ? 'Certificate check complete'
                : error
                  ? 'Certificate check failed'
                  : ''}
          </div>
          {checking ? (
            <CheckerLoading />
          ) : error ? (
            <CheckerError error={error} onEdit={() => setError(null)} />
          ) : result ? (
            <CheckerReport result={result} onReset={resetCheck} />
          ) : null}
        </section>
      </div>
    </div>
  );
}
