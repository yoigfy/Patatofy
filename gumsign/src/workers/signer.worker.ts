/// <reference lib="webworker" />
import JSZip from 'jszip';

type ProgressStep = 'loading' | 'unpacking' | 'signing' | 'packing';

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

async function runSign(request: SignRequest, progress: (step: ProgressStep) => void): Promise<Uint8Array> {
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

    return await output.generateAsync({
      type: 'uint8array',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });
  } finally {
    removeTree(fs, workspace);
  }
}

scope.onmessage = (event: MessageEvent<SignRequest>) => {
  const request = event.data;
  if (!request || typeof request.id !== 'number') return;

  void (async () => {
    try {
      const data = await runSign(request, (step) => {
        scope.postMessage({ id: request.id, type: 'progress', step });
      });
      scope.postMessage({ id: request.id, type: 'done', data }, [data.buffer]);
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
