# Gumsign

A dark, simple web app for NexCerts certificates, built on the public sideloading.net API.

- Browse the vault: signed, revoked, and profile-only certificates.
- Check a P12 certificate or a provisioning profile.
- Recover a forgotten P12 password with the default list, a wordlist file, or pasted passwords.
- Sign in with a working certificate, or upload your own P12.
- Sign an IPA in your browser with zsign in WebAssembly. Use a working vault certificate or upload your own P12, provisioning profile, and password. The signing happens on your device.
- Install the signed IPA straight from Safari on an iPhone: **Install on iPhone** uploads the signed IPA and a small manifest to tmpfiles.org (files expire after one hour) and opens an `itms-services` install link. Desktop browsers keep the link and the **Download .ipa** button.
- Download device profiles: RevokeDNS (one encrypted DNS setting for Apple's certificate, OCSP and PPQ domains, used both during install and after install) and a Gumsign Home Screen web clip.

![Overview](screenshots/overview.png)
![IPA signer](screenshots/signer-upload.png)
![Signed result](screenshots/signer-success.png)
![RevokeDNS profiles](screenshots/profiles.png)

## Run locally

Requires Node.js 22 or newer.

```bash
cd gumsign
npm install
npm run dev
```

Open http://localhost:3001. `npm run build` writes the production site to `gumsign/dist`.

## Deploy on Vercel

No environment variables are needed.

1. Push this repository to GitHub.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Set **Root Directory** to `gumsign`.
4. Keep **Framework Preset** on Vite. Build Command is `npm run build`, Output Directory is `dist`.
5. Click **Deploy**.

The app uses hash routing (`#/signer`, `#/profiles`), so no rewrite rules are needed. Host it at the domain root; the IPA signer loads `/zsign/zsign-wasm.min.js` from the root path.

## Notes

- The RevokeDNS profile has one DNS payload and points Apple's check domains to sideloading.net's encrypted DNS resolver (`https://dns.sideloading.net/dns-query`). Gumsign does not run its own DNS server. The profile is unsigned, so install it from Settings → Profile Downloaded.
- That resolver blocks OCSP, CRL and appattest checks but allows PPQ, so installs and first launches work. sideloading.net's separate after-install resolver (`/ppq/dns-query`) also blocks PPQ; Gumsign does not use it, so Apple can still revoke an app through PPQ after install.
- OTA install needs a certificate trusted on the iPhone (enterprise or ad hoc with the device UDID in the profile) and the signed IPA plus `manifest.plist` on public HTTPS. tmpfiles.org serves the manifest as `text/xml` and the IPA as an app binary, and deletes both after one hour. If the upload fails (for example a file over 100 MB), use **Download .ipa**.
- Certificates, status, and passwords come from the public sideloading.net API. Gumsign is not affiliated with Apple or sideloading.net.
- The IPA signer vendors the MIT-licensed zsign build in `public/zsign/`; see `public/zsign/LICENSE.txt`.
