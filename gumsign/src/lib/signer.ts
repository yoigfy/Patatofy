export type SignStep = 'loading' | 'unpacking' | 'signing' | 'packing';

export const SIGN_STEP_LABELS: Record<SignStep, string> = {
  loading: 'Loading the local signer…',
  unpacking: 'Unpacking the IPA…',
  signing: 'Signing with zsign…',
  packing: 'Packing the signed IPA…',
};

export interface SignMeta {
  bundleId: string;
  version: string;
  title: string;
}

export interface SignResult {
  data: Uint8Array;
  meta: SignMeta;
}

export interface SignIpaInput {
  ipa: ArrayBuffer;
  p12: ArrayBuffer;
  prov: ArrayBuffer;
  password: string;
}

type WorkerReply =
  | { id: number; type: 'progress'; step: SignStep }
  | { id: number; type: 'done'; data: Uint8Array; meta: SignMeta }
  | { id: number; type: 'error'; message: string };

/**
 * Signs an IPA on this device. zsign runs as WebAssembly in a Web Worker.
 * No file leaves the browser during signing.
 */
export function signIpaInBrowser(
  input: SignIpaInput,
  onStep: (step: SignStep) => void,
): Promise<SignResult> {
  return new Promise((resolve, reject) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL('../workers/signer.worker.ts', import.meta.url), {
        type: 'module',
      });
    } catch {
      reject(new Error('This browser cannot start the local signer. Try a recent Safari, Chrome, or Firefox.'));
      return;
    }

    const id = Date.now();
    let settled = false;
    const finish = () => {
      settled = true;
      worker.terminate();
    };

    worker.onmessage = (event: MessageEvent<WorkerReply>) => {
      const reply = event.data;
      if (settled || !reply || reply.id !== id) return;
      if (reply.type === 'progress') {
        onStep(reply.step);
      } else if (reply.type === 'done') {
        finish();
        resolve({ data: reply.data, meta: reply.meta });
      } else if (reply.type === 'error') {
        finish();
        reject(new Error(reply.message));
      }
    };

    worker.onerror = (event) => {
      if (settled) return;
      finish();
      reject(new Error(event.message || 'The local signer stopped unexpectedly. Try again.'));
    };

    try {
      worker.postMessage({ id, ...input }, [input.ipa, input.p12, input.prov]);
    } catch {
      finish();
      reject(new Error('Could not start the local signer. Try again.'));
    }
  });
}
