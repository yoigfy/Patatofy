import type {
  CertLists,
  Certificate,
  CheckerResult,
  CrackerResult,
  VaultTab,
  WordlistMode,
} from '../types';

export const API_BASE = 'https://api.sideloading.net';
export const SITE_URL = 'https://sideloading.net';

export class ApiError extends Error {
  status: number | null;
  detail?: string;

  constructor(message: string, status: number | null = null, detail?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

async function readJson<T>(response: Response): Promise<T | null> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

function messageFromPayload(payload: unknown, fallback: string): string {
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    if (typeof record.error === 'string' && record.error.trim()) return record.error;
    if (typeof record.message === 'string' && record.message.trim()) return record.message;
  }
  return fallback;
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('Could not reach the sideloading.net API. Check your connection and try again.');
  }

  const payload = await readJson<T>(response);
  if (!response.ok) {
    throw new ApiError(
      messageFromPayload(payload, `The API returned HTTP ${response.status}.`),
      response.status,
    );
  }
  if (payload === null) {
    throw new ApiError('The API returned an unexpected response.');
  }
  return payload;
}

const LIST_PATHS: Record<VaultTab, string> = {
  all: '/api/certificates/list/all',
  signed: '/api/certificates/list/signed',
  revoked: '/api/certificates/list/revoked',
  missingP12: '/api/certificates/list/missingP12',
};

export async function fetchCertificates(signal?: AbortSignal): Promise<CertLists> {
  const [all, signed, revoked, missingP12] = await Promise.all([
    getJson<Certificate[]>(LIST_PATHS.all, signal),
    getJson<Certificate[]>(LIST_PATHS.signed, signal),
    getJson<Certificate[]>(LIST_PATHS.revoked, signal),
    getJson<Certificate[]>(LIST_PATHS.missingP12, signal),
  ]);

  return {
    all: Array.isArray(all) ? all : [],
    signed: Array.isArray(signed) ? signed : [],
    revoked: Array.isArray(revoked) ? revoked : [],
    missingP12: Array.isArray(missingP12) ? missingP12 : [],
  };
}

export type CertFile =
  | 'cert.zip'
  | 'cert.p12'
  | 'cert.mobileprovision'
  | 'password.txt'
  | 'password';

export function certDownloadUrl(certId: number, file: CertFile, missingP12 = false): string {
  const scope = missingP12 ? `missingP12/${certId}` : `${certId}`;
  return `${API_BASE}/api/certificates/download/${scope}/${file}`;
}

export const allCertificatesUrl = `${API_BASE}/api/certificates/download/all.zip`;

export async function fetchCertificatePassword(certId: number, signal?: AbortSignal): Promise<string> {
  let response: Response;
  try {
    response = await fetch(certDownloadUrl(certId, 'password'), {
      headers: { Accept: 'text/plain' },
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('Could not load the password. Check your connection.');
  }
  if (!response.ok) {
    throw new ApiError(`Could not load the password (HTTP ${response.status}).`, response.status);
  }
  return (await response.text()).trim();
}

export async function checkCertificate(form: FormData, signal?: AbortSignal): Promise<CheckerResult> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api/certchecker/checkCert`, {
      method: 'POST',
      body: form,
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('Could not reach the certificate checker. Check your connection and try again.');
  }

  const payload = await readJson<CheckerResult>(response);
  if (!response.ok || !payload || payload.error) {
    throw new ApiError(
      messageFromPayload(payload, `The checker returned HTTP ${response.status}.`),
      response.status,
      payload?.detail,
    );
  }
  return payload;
}

export function buildCrackerForm(
  file: File,
  mode: WordlistMode,
  wordlistFile: File | null,
  wordlistText: string,
): FormData {
  const form = new FormData();
  form.append('p12file', file, file.name);
  form.append('wordlist_mode', mode);
  if (mode === 'custom_file' && wordlistFile) {
    form.append('wordlist_file', wordlistFile, wordlistFile.name);
  }
  if (mode === 'custom_text') {
    form.append('wordlist_text', wordlistText);
  }
  return form;
}

export async function crackP12(form: FormData, signal?: AbortSignal): Promise<CrackerResult> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api/crackp12/crack`, {
      method: 'POST',
      body: form,
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('Could not reach the cracker service. Check your connection and try again.');
  }

  const payload = await readJson<CrackerResult>(response);
  if (!response.ok) {
    const fallback =
      response.status >= 500
        ? 'The cracker service returned an error. It may be temporarily unavailable — try again in a little while.'
        : `The cracker returned HTTP ${response.status}.`;
    throw new ApiError(messageFromPayload(payload, fallback), response.status, payload?.detail ?? undefined);
  }
  if (!payload) {
    throw new ApiError('The cracker returned an empty response. Try again in a little while.');
  }
  if (payload.error) {
    throw new ApiError(payload.error, response.status);
  }
  return payload;
}
