/// <reference lib="webworker" />
import JSZip from 'jszip';

type ProgressStep = 'loading' | 'unpacking' | 'signing' | 'packing';

export interface SignMeta {
  bundleId: string;
  version: string;
  title: string;
}

type PlistValue = string | number | boolean | null | PlistValue[] | { [key: string]: PlistValue };

interface SignRequest {
  id: number;
  ipa: ArrayBuffer;
  p12: ArrayBuffer;
  prov: ArrayBuffer;
  password: string;
}

interface EmscriptenFS {
  mkdirTree(path: string): void;
  writeFile(path: string, data: Uint8Array, options?: { canOwn?: boolean }): void;
  readFile(path: string): Uint8Array;
  readdir(path: string): string[];
  stat(path: string): { mode: number };
  isDir(mode: number): boolean;
  isFile(mode: number): boolean;
  analyzePath(path: string): { exists: boolean };
  rmdir(path: string): void;
  unlink(path: string): void;
}

interface ZsignClient {
  version(): string;
  setLogLevel(level: number): number;
  signBundle(inputFolder: string, options: Record<string, unknown>): number;
  mod: { FS: EmscriptenFS };
}

interface ZsignClientClass {
  create(options?: Record<string, unknown>): Promise<ZsignClient>;
}

const scope = self as unknown as DedicatedWorkerGlobalScope;

let clientInstance: ZsignClient | null = null;
let clientPromise: Promise<ZsignClient> | null = null;

async function loadClient(): Promise<ZsignClient> {
  if (clientInstance) return clientInstance;
  if (!clientPromise) {
    clientPromise = (async () => {
      const url = new URL('/zsign/zsign-wasm.min.js', scope.location.origin).href;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Could not load the local signer (HTTP ${response.status}).`);
      }
      const source = await response.text();
      const cjs: { exports: unknown } = { exports: {} };
      const evaluate = new Function(
        'module',
        'exports',
        'require',
        '__filename',
        '__dirname',
        'globalThis',
        source,
      );
      evaluate(cjs, cjs.exports, undefined, url, '', globalThis);

      let bundle = cjs.exports as Record<string, unknown> | undefined;
      while (
        bundle &&
        typeof bundle.ZsignWasmClient !== 'function' &&
        bundle.default &&
        typeof bundle.default === 'object'
      ) {
        bundle = bundle.default as Record<string, unknown>;
      }
      const clientClass = bundle?.ZsignWasmClient as ZsignClientClass | undefined;
      if (!clientClass || typeof clientClass.create !== 'function') {
        throw new Error('The local signer did not load correctly.');
      }
      return clientClass.create({});
    })();
  }
  try {
    clientInstance = await clientPromise;
    return clientInstance;
  } catch (error) {
    clientPromise = null;
    throw error;
  }
}

function removeTree(fs: EmscriptenFS, path: string): void {
  const info = fs.analyzePath(path);
  if (!info.exists) return;
  const stat = fs.stat(path);
  if (fs.isDir(stat.mode)) {
    for (const name of fs.readdir(path)) {
      if (name === '.' || name === '..') continue;
      removeTree(fs, `${path}/${name}`);
    }
    fs.rmdir(path);
  } else {
    fs.unlink(path);
  }
}

function mapSignError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const code = raw.match(/failed: (-?\d+)/)?.[1];

  if (code === '-2' || code === '-202') {
    return 'The signer needs both the certificate and the provisioning profile.';
  }
  if (code === '-5' || code === '-203') {
    return 'Could not open the certificate. Check the P12 password, or try another working certificate.';
  }
  if (code === '-4') {
    return 'That IPA has an invalid app binary, so zsign could not sign it.';
  }
  if (code === '-6' || code === '-204') {
    return 'Signing failed. The certificate may not match the provisioning profile, or it has no private key.';
  }
  return `Signing failed: ${raw}`;
}

/** Read the few Info.plist values that the iOS install manifest needs. */
function parseBinaryPlist(bytes: Uint8Array): PlistValue | null {
  if (bytes.length < 40) return null;
  const magic = String.fromCharCode(...bytes.slice(0, 8));
  if (magic !== 'bplist00') return null;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const trailer = bytes.length - 32;
  const offsetSize = bytes[trailer + 6];
  const refSize = bytes[trailer + 7];
  const numObjects = Number(view.getBigUint64(trailer + 8));
  const topObject = Number(view.getBigUint64(trailer + 16));
  const offsetTable = Number(view.getBigUint64(trailer + 24));
  if (!offsetSize || !refSize || numObjects === 0 || numObjects > 500_000) return null;
  if (offsetTable + numObjects * offsetSize > bytes.length) return null;

  const readUInt = (pos: number, size: number): number => {
    let value = 0;
    for (let i = 0; i < size; i++) value = value * 256 + bytes[pos + i];
    return value;
  };
  const offsets: number[] = [];
  for (let i = 0; i < numObjects; i++) {
    offsets.push(readUInt(offsetTable + i * offsetSize, offsetSize));
  }

  const parseObject = (index: number, depth: number): PlistValue => {
    if (depth > 32 || index < 0 || index >= numObjects) return null;
    const pos = offsets[index];
    if (pos >= bytes.length) return null;
    const marker = bytes[pos];
    const type = marker >> 4;
    const info = marker & 0x0f;
    const lengthInfo = (): { length: number; start: number } | null => {
      if (info !== 0x0f) return { length: info, start: pos + 1 };
      const intMarker = bytes[pos + 1];
      if ((intMarker >> 4) !== 0x1) return null;
      const size = 1 << (intMarker & 0x0f);
      if (pos + 2 + size > bytes.length) return null;
      const length = readUInt(pos + 2, size);
      return length <= bytes.length ? { length, start: pos + 2 + size } : null;
    };

    if (type === 0x0) return info === 0x09 ? true : info === 0x08 ? false : null;
    if (type === 0x1) {
      const size = 1 << info;
      let value = 0;
      for (let i = 0; i < size; i++) value = value * 256 + bytes[pos + 1 + i];
      return value;
    }
    if (type === 0x2) return 0;
    if (type === 0x3) return 0;
    if (type === 0x4) return '';
    if (type === 0x5) {
      const span = lengthInfo();
      if (!span || span.start + span.length > bytes.length) return '';
      let text = '';
      for (let i = 0; i < span.length; i++) text += String.fromCharCode(bytes[span.start + i]);
      return text;
    }
    if (type === 0x6) {
      const span = lengthInfo();
      if (!span || span.start + span.length * 2 > bytes.length) return '';
      let text = '';
      for (let i = 0; i < span.length; i++) {
        text += String.fromCharCode((bytes[span.start + i * 2] << 8) | bytes[span.start + i * 2 + 1]);
      }
      return text;
    }
    if (type === 0xa) {
      const span = lengthInfo();
      if (!span || span.start + span.length * refSize > bytes.length) return [];
      const items: PlistValue[] = [];
      for (let i = 0; i < span.length; i++) {
        items.push(parseObject(readUInt(span.start + i * refSize, refSize), depth + 1));
      }
      return items;
    }
    if (type === 0xd) {
      const span = lengthInfo();
      if (!span || span.start + span.length * 2 * refSize > bytes.length) return {};
      const dict: { [key: string]: PlistValue } = {};
      for (let i = 0; i < span.length; i++) {
        const key = parseObject(readUInt(span.start + i * refSize, refSize), depth + 1);
        const value = parseObject(readUInt(span.start + (span.length + i) * refSize, refSize), depth + 1);
        if (typeof key === 'string') dict[key] = value;
      }
      return dict;
    }
    return null;
  };

  return parseObject(topObject, 0);
}

function parseXmlPlistKeys(bytes: Uint8Array): { [key: string]: PlistValue } | null {
  const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  const dict: { [key: string]: PlistValue } = {};
  const pattern = /<key>([^<]+)<\/key>\s*<string>([^<]*)<\/string>/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    dict[match[1]] = match[2]
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'");
  }
  return Object.keys(dict).length > 0 ? dict : null;
}

function extractMeta(fs: EmscriptenFS, inputRoot: string): SignMeta {
  const fallback: SignMeta = { bundleId: 'com.example.app', version: '1.0', title: 'App' };
  try {
    const payload = `${inputRoot}/Payload`;
    const appName = fs.readdir(payload).find((name) => name.endsWith('.app'));
    if (!appName) return fallback;
    fallback.title = appName.replace(/\.app$/, '');
    const bytes = fs.readFile(`${payload}/${appName}/Info.plist`);
    const parsed = parseBinaryPlist(bytes) ?? parseXmlPlistKeys(bytes);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return fallback;
    const dict = parsed as { [key: string]: PlistValue };
    const text = (key: string): string =>
      typeof dict[key] === 'string' && (dict[key] as string).trim() ? (dict[key] as string).trim() : '';
    return {
      bundleId: text('CFBundleIdentifier') || fallback.bundleId,
      version: text('CFBundleShortVersionString') || text('CFBundleVersion') || fallback.version,
      title: text('CFBundleDisplayName') || text('CFBundleName') || fallback.title,
    };
  } catch {
    return fallback;
  }
}

async function runSign(
  request: SignRequest,
  progress: (step: ProgressStep) => void,
): Promise<{ data: Uint8Array; meta: SignMeta }> {
  progress('loading');
  const client = await loadClient();
  const fs = client.mod.FS;

  progress('unpacking');
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(request.ipa);
  } catch {
    throw new Error('That file is not a valid IPA archive. Choose a different .ipa file.');
  }

  const workspace = `/zsign_ws_${Date.now()}_${Math.floor(Math.random() * 1e9)}`;
  const inputRoot = `${workspace}/input`;
  const assetRoot = `${workspace}/assets`;
  fs.mkdirTree(inputRoot);
  fs.mkdirTree(assetRoot);

  try {
    for (const name of Object.keys(zip.files)) {
      const entry = zip.files[name];
      const clean = name.replace(/\\/g, '/').replace(/^\/+/, '');
      if (!clean || clean.includes('..')) continue;
      const target = `${inputRoot}/${clean}`;
      if (entry.dir) {
        fs.mkdirTree(target);
        continue;
      }
      const data = await entry.async('uint8array');
      const slash = target.lastIndexOf('/');
      if (slash > 0) fs.mkdirTree(target.slice(0, slash));
      fs.writeFile(target, data, { canOwn: true });
    }

    const meta = extractMeta(fs, inputRoot);

    const pkeyFile = `${assetRoot}/pkey.bin`;
    fs.writeFile(pkeyFile, new Uint8Array(request.p12), { canOwn: true });
    const provFile = `${assetRoot}/prov.mobileprovision`;
    fs.writeFile(provFile, new Uint8Array(request.prov), { canOwn: true });

    progress('signing');
    try {
      client.signBundle(inputRoot, {
        pkeyFile,
        provFile,
        password: request.password,
        forceSign: true,
        enableCache: false,
      });
    } catch (error) {
      throw new Error(mapSignError(error));
    }

    progress('packing');
    const output = new JSZip();
    const walk = (folder: string) => {
      for (const name of fs.readdir(folder)) {
        if (name === '.' || name === '..') continue;
        const full = `${folder}/${name}`;
        const stat = fs.stat(full);
        if (fs.isDir(stat.mode)) {
          walk(full);
        } else if (fs.isFile(stat.mode)) {
          output.file(full.slice(inputRoot.length + 1), fs.readFile(full));
        }
      }
    };
    walk(inputRoot);

    const data = await output.generateAsync({
      type: 'uint8array',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });
    return { data, meta };
  } finally {
    removeTree(fs, workspace);
  }
}

scope.onmessage = (event: MessageEvent<SignRequest>) => {
  const request = event.data;
  if (!request || typeof request.id !== 'number') return;

  void (async () => {
    try {
      const { data, meta } = await runSign(request, (step) => {
        scope.postMessage({ id: request.id, type: 'progress', step });
      });
      scope.postMessage({ id: request.id, type: 'done', data, meta }, [data.buffer]);
    } catch (error) {
      scope.postMessage({
        id: request.id,
        type: 'error',
        message: error instanceof Error ? error.message : 'Signing failed.',
      });
    }
  })();
};

export {};
