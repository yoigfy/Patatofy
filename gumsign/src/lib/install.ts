/**
 * Install a signed IPA straight from the browser on an iPhone.
 *
 * iOS installs apps over the air with an itms-services link that points at a
 * manifest.plist, and the manifest points at the IPA. Both files must be on
 * public HTTPS URLs, so the signed IPA and a small manifest go to tmpfiles.org
 * (anonymous, files are deleted after one hour). Nothing is uploaded until the
 * user taps "Install on iPhone".
 */

export interface InstallMeta {
  bundleId: string;
  version: string;
  title: string;
}

const TMPFILES_UPLOAD = 'https://tmpfiles.org/api/v1/upload';
const TMPFILES_DIRECT_LINK =
  /(?:https?:\/\/)?tmpfiles\.org\/dl\/\d+\.[0-9a-f]+\/[A-Za-z0-9]+\/[^"'\s<)\]}]+/;

/** Small CORS relays used only to read the tmpfiles page and its download link. */
const PAGE_RELAYS = [
  (pageUrl: string) => `https://r.jina.ai/${pageUrl}`,
  (pageUrl: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(pageUrl)}`,
  (pageUrl: string) => `https://cors.eu.org/${pageUrl}`,
  (pageUrl: string) => `https://test.cors.workers.dev/?${pageUrl}`,
];

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** OTA install manifest for iOS (itms-services). */
export function buildInstallManifest(options: {
  ipaUrl: string;
  bundleId: string;
  version: string;
  title: string;
}): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>items</key>
  <array>
    <dict>
      <key>assets</key>
      <array>
        <dict>
          <key>kind</key>
          <string>software-package</string>
          <key>url</key>
          <string>${xmlEscape(options.ipaUrl)}</string>
        </dict>
      </array>
      <key>metadata</key>
      <dict>
        <key>bundle-identifier</key>
        <string>${xmlEscape(options.bundleId)}</string>
        <key>bundle-version</key>
        <string>${xmlEscape(options.version)}</string>
        <key>kind</key>
        <string>software</string>
        <key>title</key>
        <string>${xmlEscape(options.title)}</string>
      </dict>
    </dict>
  </array>
</dict>
</plist>
`;
}

function uploadToTmpfiles(
  file: Blob,
  fileName: string,
  onProgress: (fraction: number) => void,
): Promise<string> {
  const form = new FormData();
  form.append('file', file, fileName);

  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', TMPFILES_UPLOAD);
    xhr.timeout = 240_000;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.min(1, event.loaded / event.total));
    };

    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(`Upload failed (HTTP ${xhr.status}).`));
        return;
      }
      let pageUrl = '';
      try {
        const parsed = JSON.parse(xhr.responseText) as {
          status?: string;
          data?: { url?: string };
        };
        if (parsed.status === 'success' && typeof parsed.data?.url === 'string') {
          pageUrl = parsed.data.url;
        }
      } catch {
        // The answer was not JSON.
      }
      if (!pageUrl) {
        reject(new Error('Upload was not accepted. The file may be too large.'));
        return;
      }
      resolve(pageUrl);
    };
    xhr.onerror = () => reject(new Error('Upload failed. Check your connection.'));
    xhr.ontimeout = () => reject(new Error('Upload timed out. Try again.'));
    xhr.send(form);
  }).then((pageUrl) => {
    onProgress(1);
    // tmpfiles gives a page link; the page holds the time-limited direct link
    // that iOS needs for the manifest and the IPA.
    return resolveDirectLink(pageUrl);
  });
}

async function resolveDirectLink(pageUrl: string): Promise<string> {
  for (const relay of PAGE_RELAYS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const response = await fetch(relay(pageUrl), { signal: controller.signal, cache: 'no-store' });
      if (!response.ok) continue;
      const html = await response.text();
      const match = html.match(TMPFILES_DIRECT_LINK);
      if (match) {
        return /^https?:\/\//.test(match[0]) ? match[0] : `https://${match[0]}`;
      }
    } catch {
      // Try the next relay.
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error('Could not get the install link.');
}

/**
 * Upload the signed IPA and its manifest, then return the itms-services link.
 * The links are public and expire after about one hour.
 */
export async function prepareInstallLink(
  ipa: Blob,
  fileName: string,
  meta: InstallMeta,
  onProgress: (percent: number) => void,
): Promise<string> {
  onProgress(0);
  const ipaUrl = await uploadToTmpfiles(ipa, fileName, (fraction) => {
    onProgress(Math.min(85, Math.round(fraction * 85)));
  });

  const manifest = buildInstallManifest({
    ipaUrl,
    bundleId: meta.bundleId,
    version: meta.version,
    title: meta.title,
  });
  const plistBlob = new Blob([manifest], { type: 'text/xml' });
  const plistUrl = await uploadToTmpfiles(plistBlob, 'manifest.plist', (fraction) => {
    onProgress(85 + Math.round(fraction * 14));
  });

  onProgress(100);
  return `itms-services://?action=download-manifest&url=${encodeURIComponent(plistUrl)}`;
}
