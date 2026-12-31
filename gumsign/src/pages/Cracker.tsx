import {
  Check,
  CircleX,
  Copy,
  Eye,
  EyeOff,
  FileKey2,
  FileText,
  KeyRound,
  LoaderCircle,
  RefreshCw,
  Sparkles,
  Terminal,
  TriangleAlert,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import FileDrop from '../components/FileDrop';
import { useToast } from '../context/ToastContext';
import { ApiError, buildCrackerForm, crackP12 } from '../lib/api';
import { copyText } from '../lib/clipboard';
import type { WordlistMode } from '../types';

interface ModeOption {
  id: WordlistMode;
  label: string;
  icon: LucideIcon;
}

const MODES: ModeOption[] = [
  { id: 'default', label: 'Default list', icon: Sparkles },
  { id: 'custom_file', label: 'Wordlist file', icon: FileText },
  { id: 'custom_text', label: 'Paste passwords', icon: Terminal },
];

type CrackOutcome =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'success'; password: string }
  | { kind: 'failure'; message: string }
  | { kind: 'error'; message: string; detail?: string; status?: number | null };

export default function Cracker() {
  const { notify } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<WordlistMode>('default');
  const [wordlistFile, setWordlistFile] = useState<File | null>(null);
  const [wordlistText, setWordlistText] = useState('');
  const [outcome, setOutcome] = useState<CrackOutcome>({ kind: 'idle' });
  const [revealed, setRevealed] = useState(true);
  const [copied, setCopied] = useState(false);

  const loading = outcome.kind === 'loading';
  const lineCount = wordlistText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean).length;

  function chooseMode(nextMode: WordlistMode) {
    setMode(nextMode);
    if (outcome.kind !== 'idle' && outcome.kind !== 'loading') setOutcome({ kind: 'idle' });
  }

  function resetCracker() {
    setFile(null);
    setMode('default');
    setWordlistFile(null);
    setWordlistText('');
    setOutcome({ kind: 'idle' });
    setRevealed(true);
    setCopied(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    if (!file) {
      setOutcome({ kind: 'error', message: 'Add the locked P12 file first.' });
      return;
    }
    if (mode === 'custom_file' && !wordlistFile) {
      setOutcome({ kind: 'error', message: 'Upload a wordlist file, or switch to another password source.' });
      return;
    }
    if (mode === 'custom_text' && !wordlistText.trim()) {
      setOutcome({ kind: 'error', message: 'Paste at least one password, one per line.' });
      return;
    }

    const form = buildCrackerForm(
      file,
      mode,
      mode === 'custom_file' ? wordlistFile : null,
      mode === 'custom_text' ? wordlistText : '',
    );

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 180_000);

    setCopied(false);
    setRevealed(true);
    setOutcome({ kind: 'loading' });

    try {
      const data = await crackP12(form, controller.signal);
      if (data.success === true && typeof data.password === 'string') {
        setOutcome({ kind: 'success', password: data.password });
      } else if (data.success === false && data.message) {
        setOutcome({ kind: 'failure', message: data.message });
      } else {
        setOutcome({
          kind: 'failure',
          message: 'No correct password was found in this wordlist.',
        });
      }
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === 'AbortError') {
        setOutcome({
          kind: 'error',
          message: 'The cracker took too long to answer. Try a smaller custom list.',
        });
      } else if (caught instanceof ApiError) {
        setOutcome({
          kind: 'error',
          message: caught.message,
          detail: caught.detail,
          status: caught.status,
        });
      } else {
        setOutcome({
          kind: 'error',
          message: caught instanceof Error ? caught.message : 'The cracker failed. Try again.',
        });
      }
    } finally {
      window.clearTimeout(timeout);
    }
  }

  async function copyPassword(value: string) {
    const ok = await copyText(value);
    if (!ok) {
      notify('Could not copy the password. Select it and copy it manually.', 'error');
      return;
    }
    setCopied(true);
    notify('Password copied to clipboard', 'success');
    window.setTimeout(() => setCopied(false), 1800);
  }

  function scrollToForm() {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="page cracker-page">
      <header className="page-top">
        <div>
          <h1>
            P12 cracker<span className="accent-dot">.</span>
          </h1>
        </div>
      </header>

      <div className="tool-single">
        <form ref={formRef} className="tool-form-card cracker-form" onSubmit={handleSubmit} noValidate>
          <div className="form-head">
            <h2>Unlock a P12</h2>
          </div>

          <div className="form-block">
            <div className="form-block-head">
              <span className="field-label">P12 file</span>
            </div>
            <FileDrop
              id="crack-file"
              accept=".p12,.pfx"
              file={file}
              onFile={(nextFile) => {
                setFile(nextFile);
                if (outcome.kind === 'error' || outcome.kind === 'failure') setOutcome({ kind: 'idle' });
              }}
              label="Drop a .p12 or .pfx here"
              hint="or browse your files"
              icon={<FileKey2 size={21} />}
              disabled={loading}
            />
          </div>

          <div className="form-block">
            <div className="form-block-head">
              <span className="field-label">Password source</span>
            </div>

            <div className="mode-grid" role="group" aria-label="Wordlist mode">
              {MODES.map((option) => {
                const Icon = option.icon;
                const active = mode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`mode-card${active ? ' active' : ''}`}
                    aria-pressed={active}
                    onClick={() => chooseMode(option.id)}
                    disabled={loading}
                  >
                    <span className="mode-icon" aria-hidden="true">
                      <Icon size={19} />
                    </span>
                    <span className="mode-copy">
                      <strong>{option.label}</strong>
                    </span>
                    <span className="mode-radio" aria-hidden="true" />
                  </button>
                );
              })}
            </div>

            {mode === 'custom_file' && (
              <div className="mode-extra">
                <FileDrop
                  id="wordlist-file"
                  accept=".txt,.lst,.dic,text/plain"
                  file={wordlistFile}
                  onFile={setWordlistFile}
                  label="Drop a wordlist .txt here"
                  hint="Plain text, one password per line"
                  icon={<FileText size={21} />}
                  disabled={loading}
                />
              </div>
            )}

            {mode === 'custom_text' && (
              <div className="mode-extra">
                <div className="textarea-head">
                  <label htmlFor="wordlist-text">Passwords</label>
                  <span>
                    {lineCount} {lineCount === 1 ? 'password' : 'passwords'}
                  </span>
                </div>
                <textarea
                  id="wordlist-text"
                  rows={5}
                  value={wordlistText}
                  onChange={(event) => setWordlistText(event.target.value)}
                  placeholder={'NexCerts\npassword123\nsummer2026'}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  disabled={loading}
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-pink btn-block btn-lg form-submit"
            disabled={loading}
          >
            {loading ? (
              <LoaderCircle size={19} className="spin" aria-hidden="true" />
            ) : (
              <Zap size={19} aria-hidden="true" />
            )}
            {loading ? 'Trying passwords…' : 'Crack P12 password'}
          </button>
        </form>

        <section className="cracker-result-column" aria-label="Cracker result">
          <div className="sr-only" role="status" aria-live="polite">
            {outcome.kind === 'loading'
              ? 'Trying passwords'
              : outcome.kind === 'success'
                ? 'Password found'
                : outcome.kind === 'failure'
                  ? 'No password matched'
                  : outcome.kind === 'error'
                    ? 'Cracker error'
                    : ''}
          </div>

          {outcome.kind === 'loading' && (
            <div className="result-state result-loading cracker-loading" role="status">
              <span className="result-state-icon result-state-loading-icon" aria-hidden="true">
                <KeyRound size={26} />
              </span>
              <LoaderCircle size={20} className="spin result-spinner" aria-hidden="true" />
              <h2>Trying passwords…</h2>
            </div>
          )}

          {outcome.kind === 'success' && (
            <div className="crack-success">
              <div className="crack-success-head">
                <span className="success-burst" aria-hidden="true">
                  <Sparkles size={26} />
                </span>
                <div>
                  <h2>Password found.</h2>
                </div>
              </div>

              <div className="crack-password-box">
                <span className="crack-password-label">P12 password</span>
                <div className="crack-password-row">
                  <code>
                    {outcome.password.length === 0
                      ? '(empty password)'
                      : revealed
                        ? outcome.password
                        : '•'.repeat(Math.max(8, outcome.password.length))}
                  </code>
                  {outcome.password.length > 0 && (
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => setRevealed((value) => !value)}
                      aria-label={revealed ? 'Hide password' : 'Show password'}
                    >
                      {revealed ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-pink crack-copy-button"
                    onClick={() => void copyPassword(outcome.password)}
                  >
                    {copied ? <Check size={17} /> : <Copy size={17} />}
                    {copied ? 'Copied' : 'Copy password'}
                  </button>
                </div>
              </div>

              <div className="crack-next">
                <button type="button" className="text-link as-button" onClick={resetCracker}>
                  <RefreshCw size={14} aria-hidden="true" />
                  Crack another
                </button>
              </div>
            </div>
          )}

          {outcome.kind === 'failure' && (
            <div className="result-state crack-failure" role="status">
              <span className="result-state-icon icon-amber" aria-hidden="true">
                <CircleX size={28} />
              </span>
              <h2>No password matched.</h2>
              <p>{outcome.message}</p>
              <div className="error-actions">
                <button type="button" className="btn btn-dark" onClick={() => formRef.current?.requestSubmit()}>
                  Try again
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setOutcome({ kind: 'idle' });
                    scrollToForm();
                  }}
                >
                  Change the list
                </button>
              </div>
            </div>
          )}

          {outcome.kind === 'error' && (
            <div className="result-state result-error" role="alert">
              <span className="result-state-icon" aria-hidden="true">
                <TriangleAlert size={28} />
              </span>
              <h2>{outcome.status ? 'Cracker unavailable.' : 'Check the form.'}</h2>
              <p>{outcome.message}</p>
              {outcome.detail && (
                <details className="error-detail">
                  <summary>Technical detail</summary>
                  <pre>{outcome.detail}</pre>
                </details>
              )}
              <div className="error-actions">
                <button
                  type="button"
                  className="btn btn-dark"
                  onClick={() => formRef.current?.requestSubmit()}
                  disabled={loading}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  Try again
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setOutcome({ kind: 'idle' });
                    scrollToForm();
                  }}
                >
                  Back to the form
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
