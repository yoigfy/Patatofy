import {
  ArrowRight,
  CloudUpload,
  Eye,
  EyeOff,
  FileKey2,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  LogIn,
  LogOut,
  ShieldCheck,
  TriangleAlert,
  UserCheck,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import FileDrop from '../components/FileDrop';
import { useAuth } from '../context/AuthContext';
import { useCertificates } from '../context/CertificatesContext';
import { useToast } from '../context/ToastContext';
import {
  ApiError,
  certDownloadUrl,
  checkCertificate,
  fetchCertificatePassword,
} from '../lib/api';
import { certNumber, certTitle, daysUntil, formatDate, statusKey } from '../lib/format';
import type { Certificate } from '../types';

type SignInSource = 'vault' | 'upload';

function isWorking(cert: Certificate): boolean {
  if (statusKey(cert.status) !== 'signed') return false;
  const days = daysUntil(cert.valid_to);
  return days === null || days >= 0;
}

export default function SignIn() {
  const { lists, status } = useCertificates();
  const { session, signIn, signOut } = useAuth();
  const { notify } = useToast();

  const working = useMemo(
    () =>
      lists.signed
        .filter(isWorking)
        .sort((a, b) => (daysUntil(b.valid_to) ?? 0) - (daysUntil(a.valid_to) ?? 0)),
    [lists.signed],
  );

  const [source, setSource] = useState<SignInSource>('vault');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [p12File, setP12File] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [filling, setFilling] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoPicked = useRef(false);

  useEffect(() => {
    if (autoPicked.current || status !== 'ready') return;
    autoPicked.current = true;
    if (working.length > 0) setSelectedId(working[0].id);
    else setSource('upload');
  }, [status, working]);

  const selected = working.find((cert) => cert.id === selectedId) ?? null;
  const loadingList = status === 'loading';

  function changeSource(next: SignInSource) {
    if (signingIn) return;
    setSource(next);
    setError(null);
  }

  function chooseCert(cert: Certificate) {
    setSelectedId(cert.id);
    setPassword('');
    setShowPassword(false);
    setError(null);
  }

  function chooseFile(file: File | null) {
    setP12File(file);
    setError(null);
  }

  async function fillVaultPassword() {
    if (!selected || filling || signingIn) return;
    setFilling(true);
    setError(null);
    try {
      const value = await fetchCertificatePassword(selected.id);
      setPassword(value);
      setShowPassword(true);
      notify('Password filled from the vault', 'success');
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Could not load the vault password. Enter it by hand instead.',
      );
    } finally {
      setFilling(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (signingIn) return;

    if (source === 'vault' && !selected) {
      setError('Pick a working certificate first, or upload your own P12.');
      return;
    }
    if (source === 'upload' && !p12File) {
      setError('Add your .p12 or .pfx file first.');
      return;
    }
    if (!password) {
      setError('Enter the P12 password, or fill it from the vault.');
      return;
    }

    const form = new FormData();
    if (source === 'vault' && selected) {
      form.append('p12_url', certDownloadUrl(selected.id, 'cert.p12'));
    } else if (p12File) {
      form.append('p12', p12File, p12File.name);
    }
    form.append('password', password);

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 90_000);

    setSigningIn(true);
    setError(null);

    try {
      const result = await checkCertificate(form, controller.signal);
      const certificates = result.certificates ?? [];
      const revoked = certificates.some(
        (cert) => typeof cert.Status === 'string' && statusKey(cert.Status) === 'revoked',
      );

      if (revoked) {
        setError('That certificate is revoked. Use a working certificate instead.');
        return;
      }
      if (certificates.length === 0 && !result.provisioning_profile) {
        setError('The checker could not read a certificate with that password. Check the password and try again.');
        return;
      }

      const best = certificates[0];
      const title =
        source === 'vault' && selected
          ? certTitle(selected)
          : typeof best?.['Common Name'] === 'string' && best['Common Name'].trim()
            ? best['Common Name']
            : p12File?.name ?? 'Uploaded certificate';
      const name =
        source === 'vault' && selected
          ? selected.name
          : typeof best?.Organization === 'string' && best.Organization.trim()
            ? best.Organization
            : p12File?.name ?? 'Uploaded P12';

      signIn({
        certId: source === 'vault' && selected ? selected.id : null,
        title,
        name,
        signedInAt: Date.now(),
      });
      notify('Signed in with a working certificate', 'success');
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === 'AbortError') {
        setError('The check took too long to answer. Try again in a moment.');
      } else if (caught instanceof ApiError) {
        setError(caught.message);
      } else {
        setError(caught instanceof Error ? caught.message : 'Sign in failed. Try again.');
      }
    } finally {
      window.clearTimeout(timeout);
      setSigningIn(false);
    }
  }

  function handleSignOut() {
    signOut();
    setPassword('');
    setShowPassword(false);
    setError(null);
    notify('Signed out', 'default');
  }

  const sessionSource = session ? (session.certId !== null ? 'Vault' : 'Upload') : '';

  return (
    <div className="page signin-page">
      <header className="page-top">
        <div>
          <h1>
            Sign in<span className="accent-dot">.</span>
          </h1>
        </div>
      </header>

      <div className="tool-single">
        {session ? (
          <section className="signin-session panel" aria-label="Current session">
            <span className="signin-session-icon" aria-hidden="true">
              <UserCheck size={28} />
            </span>
            <h2>Signed in.</h2>
            <p className="signin-session-meta">
              {session.certId !== null ? `${certNumber(session.certId)} · ` : `${sessionSource} · `}
              {session.title} · {formatDate(new Date(session.signedInAt).toISOString())}
            </p>
            <div className="signin-session-actions">
              <Link to="/" className="btn btn-dark">
                Overview <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <button type="button" className="btn btn-ghost" onClick={handleSignOut}>
                <LogOut size={16} aria-hidden="true" />
                Sign out
              </button>
            </div>
          </section>
        ) : (
          <form className="tool-form-card" onSubmit={handleSubmit} noValidate>
            <div className="form-head">
              <h2>Choose your certificate</h2>
            </div>

            <div className="source-toggle" role="group" aria-label="Certificate source">
              <button
                type="button"
                className={source === 'vault' ? 'active' : ''}
                aria-pressed={source === 'vault'}
                onClick={() => changeSource('vault')}
                disabled={signingIn}
              >
                <ShieldCheck size={13} aria-hidden="true" />
                From vault
              </button>
              <button
                type="button"
                className={source === 'upload' ? 'active' : ''}
                aria-pressed={source === 'upload'}
                onClick={() => changeSource('upload')}
                disabled={signingIn}
              >
                <CloudUpload size={13} aria-hidden="true" />
                Upload P12
              </button>
            </div>

            {source === 'vault' ? (
              <div className="form-block">
                <div className="form-block-head">
                  <span className="field-label">Working certificates</span>
                </div>

                {loadingList ? (
                  <div className="cert-options" aria-label="Loading certificates">
                    <div className="table-skeleton-row" />
                  </div>
                ) : working.length === 0 ? (
                  <div className="inline-alert" role="alert">
                    <TriangleAlert size={16} aria-hidden="true" />
                    <span>
                      There is not a working certificate. Please try again later.{' '}
                      <button type="button" className="text-link as-button" onClick={() => changeSource('upload')}>
                        Upload P12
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
                          disabled={signingIn}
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
              <div className="form-block">
                <div className="form-block-head">
                  <span className="field-label">P12 certificate</span>
                </div>
                <FileDrop
                  id="signin-p12"
                  accept=".p12,.pfx"
                  file={p12File}
                  onFile={chooseFile}
                  label="Drop a .p12 or .pfx here"
                  hint="or browse your files"
                  icon={<FileKey2 size={21} />}
                  disabled={signingIn}
                />
              </div>
            )}

            <div className="form-block">
              <div className="form-block-head">
                <label className="field-label" htmlFor="signin-password">
                  P12 password
                </label>
                {source === 'vault' && (
                  <button
                    type="button"
                    className="text-link as-button"
                    onClick={() => void fillVaultPassword()}
                    disabled={!selected || filling || signingIn}
                  >
                    {filling ? (
                      <LoaderCircle size={13} className="spin" aria-hidden="true" />
                    ) : (
                      <KeyRound size={13} aria-hidden="true" />
                    )}
                    {filling ? 'Fetching…' : 'Use vault password'}
                  </button>
                )}
              </div>
              <div className="password-input">
                <LockKeyhole size={17} aria-hidden="true" />
                <input
                  id="signin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Certificate password"
                  autoComplete="off"
                  disabled={signingIn || (source === 'vault' && !selected)}
                />
                <button
                  type="button"
                  className="reveal-button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  disabled={signingIn || (source === 'vault' && !selected)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="inline-alert" role="alert">
                <TriangleAlert size={16} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-dark btn-block btn-lg"
              disabled={signingIn || (source === 'vault' && !selected)}
            >
              {signingIn ? (
                <LoaderCircle size={19} className="spin" aria-hidden="true" />
              ) : (
                <LogIn size={19} aria-hidden="true" />
              )}
              {signingIn ? 'Checking certificate…' : 'Sign in'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
