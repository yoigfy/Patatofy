/**
 * Configuration profile builders for Gumsign.
 *
 * RevokeDNS uses one encrypted DNS (DNS over HTTPS) setting for Apple's
 * certificate, OCSP and PPQ domains, served by sideloading.net's resolver.
 * It points at the resolver rules that allow PPQ, so installs and first
 * launches work, while Apple's OCSP, CRL and appattest checks are blocked.
 * Gumsign does not run a resolver.
 */

export const REVOKE_DOH_URL = 'https://dns.sideloading.net/dns-query';
export const DNS_CHECK_URL = 'https://dns-check.novadev.vip/checkDNS';

/** Apple domains that take part in certificate revocation, OCSP and PPQ checks. */
export const REVOKE_BLOCKED_DOMAINS = [
  'appattest.apple.com',
  'certs.apple.com',
  'crl.apple.com',
  'ocsp.apple.com',
  'ocsp2.apple.com',
  'ocsp3.apple.com',
  'ocsp4.apple.com',
  'valid.apple.com',
  'vpp.itunes.apple.com',
  'ppq.apple.com',
  'ppq-ext.apple.com',
  'use1-ppq-ext-prod.apple.com',
  'usw2-ppq-ext-prod.apple.com',
  'ppq-ext.v.aaplimg.com',
  'ppq-st-ext.itunes.apple.com',
  'dns-check.novadev.vip',
  'ppq-check.novadev.vip',
  'app.localhost.direct',
  'register.appattest.apple.com',
  'backloop.dev',
];

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const UUID_PATTERN = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

/** Fill in fresh UUIDs each time the profile is generated. */
function withFreshUuids(xml: string): string {
  return xml.replace(UUID_PATTERN, () => createUuid());
}

function dnsPayload(options: {
  displayName: string;
  identifier: string;
  serverUrl: string;
  description: string;
}): string {
  const domains = REVOKE_BLOCKED_DOMAINS.map((domain) => `          <string>${xmlEscape(domain)}</string>`).join('\n');
  return `    <dict>
      <key>DNSSettings</key>
      <dict>
        <key>AllowFailover</key>
        <false/>
        <key>DNSProtocol</key>
        <string>HTTPS</string>
        <key>ServerURL</key>
        <string>${xmlEscape(options.serverUrl)}</string>
        <key>SupplementalMatchDomains</key>
        <array>
${domains}
        </array>
      </dict>
      <key>PayloadDescription</key>
      <string>${xmlEscape(options.description)}</string>
      <key>PayloadDisplayName</key>
      <string>${xmlEscape(options.displayName)}</string>
      <key>PayloadIdentifier</key>
      <string>${xmlEscape(options.identifier)}</string>
      <key>PayloadOrganization</key>
      <string>Gumsign RevokeDNS</string>
      <key>PayloadType</key>
      <string>com.apple.dnsSettings.managed</string>
      <key>PayloadUUID</key>
      <string>00000000-0000-4000-8000-000000000001</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
    </dict>`;
}

export function buildRevokeDnsProfile(): string {
  const dns = dnsPayload({
    displayName: 'Gumsign RevokeDNS',
    identifier: 'com.gumsign.revokedns.dns',
    serverUrl: REVOKE_DOH_URL,
    description:
      'Encrypted DNS that blocks Apple OCSP, CRL and appattest checks and keeps app installs working.',
  });

  return withFreshUuids(`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
${dns}
  </array>
  <key>PayloadDescription</key>
  <string>Gumsign RevokeDNS uses encrypted DNS (DNS over HTTPS) to block Apple certificate revoke checks.</string>
  <key>PayloadDisplayName</key>
  <string>Gumsign RevokeDNS</string>
  <key>PayloadIdentifier</key>
  <string>com.gumsign.revokedns</string>
  <key>PayloadOrganization</key>
  <string>Gumsign</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadScope</key>
  <string>User</string>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>00000000-0000-4000-8000-000000000002</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
`);
}

const LOGO_G_PATH =
  'M35.5 18.5C33.1 15.2 29.5 13.5 25.3 13.5C18 13.5 12.5 18.8 12.5 25C12.5 31.2 18 36.5 25.3 36.5C29.1 36.5 32.5 35 34.8 32.5V24H24.5V28.4H29.7V30.4C28.5 31.3 27 31.8 25.4 31.8C21.4 31.8 18.2 29 18.2 25C18.2 21 21.4 18.2 25.4 18.2C27.4 18.2 29.2 19 30.5 20.4L35.5 18.5Z';

function drawRoundedSquare(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.arcTo(x + width, y, x + width, y + r, r);
  ctx.lineTo(x + width, y + height - r);
  ctx.arcTo(x + width, y + height, x + width - r, y + height, r);
  ctx.lineTo(x + r, y + height);
  ctx.arcTo(x, y + height, x, y + height - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

/** Draw the Gumsign app icon as a 180x180 PNG and return its base64 data. */
function buildHomeScreenIconBase64(): string | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 180;
    canvas.height = 180;
    const ctx = canvas.getContext('2d');
    if (!ctx || typeof Path2D === 'undefined') return null;

    ctx.fillStyle = '#0A0A0B';
    ctx.fillRect(0, 0, 180, 180);

    const scale = 180 / 48;
    ctx.save();
    ctx.scale(scale, scale);
    ctx.fillStyle = '#F5F5F4';
    drawRoundedSquare(ctx, 5, 5, 38, 38, 12);
    ctx.fill();
    ctx.fillStyle = '#0A0A0B';
    ctx.fill(new Path2D(LOGO_G_PATH));
    ctx.fillStyle = '#FF7AA8';
    ctx.beginPath();
    ctx.arc(38, 11, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const dataUrl = canvas.toDataURL('image/png');
    const comma = dataUrl.indexOf(',');
    return comma >= 0 ? dataUrl.slice(comma + 1) : null;
  } catch {
    return null;
  }
}

export function currentAppUrl(): string {
  return `${window.location.origin}${window.location.pathname}#/`;
}

export function buildWebClipProfile(appUrl = currentAppUrl()): string {
  const icon = buildHomeScreenIconBase64();
  const iconBlock = icon ? `\n      <key>Icon</key>\n      <data>${icon}</data>` : '';

  return withFreshUuids(`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>FullScreen</key>
      <false/>
      <key>IsRemovable</key>
      <true/>
      <key>Label</key>
      <string>Gumsign</string>
      <key>PayloadDescription</key>
      <string>A Gumsign bookmark that opens like an app.</string>
      <key>PayloadDisplayName</key>
      <string>Gumsign</string>
      <key>PayloadIdentifier</key>
      <string>com.gumsign.webclip</string>
      <key>PayloadOrganization</key>
      <string>Gumsign</string>
      <key>PayloadType</key>
      <string>com.apple.webClip.managed</string>
      <key>PayloadUUID</key>
      <string>00000000-0000-4000-8000-000000000003</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>Precomposed</key>
      <true/>
      <key>URL</key>
      <string>${xmlEscape(appUrl)}</string>${iconBlock}
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>Adds Gumsign to your Home screen as an app icon. It works like a Safari bookmark that opens like an app.</string>
  <key>PayloadDisplayName</key>
  <string>Gumsign Home Screen</string>
  <key>PayloadIdentifier</key>
  <string>com.gumsign.webclip.profile</string>
  <key>PayloadOrganization</key>
  <string>Gumsign</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadScope</key>
  <string>User</string>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>00000000-0000-4000-8000-000000000004</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
`);
}

/** Save a configuration profile to the device. */
export function downloadProfile(xml: string, fileName: string): void {
  const blob = new Blob([xml], { type: 'application/x-apple-aspen-config' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export type ProbeResult = 'json' | 'failed' | 'http-error';

async function probeJson(url: string): Promise<ProbeResult> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await fetch(url, { cache: 'no-store', signal: controller.signal });
    if (!response.ok) return 'http-error';
    await response.json();
    return 'json';
  } catch {
    return 'failed';
  } finally {
    window.clearTimeout(timeout);
  }
}

export type DnsStatus = 'active' | 'not-installed' | 'unknown';

/**
 * Same check idea as sideloading.net: the check host resolves through the
 * custom DNS resolver when the profile is active, so the request fails.
 */
export async function checkRevokeDnsStatus(): Promise<DnsStatus> {
  const dns = await probeJson(DNS_CHECK_URL);
  if (dns === 'json') return 'not-installed';
  if (dns === 'http-error') return 'unknown';
  return 'active';
}
