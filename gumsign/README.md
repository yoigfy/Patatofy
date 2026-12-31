# Gumsign

A dark, simple web app for NexCerts certificates, built on the public sideloading.net API.

- Browse the vault: signed, revoked, and profile-only certificates.
- Check a P12 certificate or a provisioning profile.
- Recover a forgotten P12 password with the default list, a wordlist file, or pasted passwords.
- Sign in with a working certificate, or upload your own P12.
- Sign an IPA in your browser with zsign in WebAssembly. Use a working vault certificate or upload your own P12, provisioning profile, and password. The IPA is never uploaded.
- Download device profiles: RevokeDNS (encrypted DNS that stops Apple revoke and PPQ checks) and a Gumsign Home Screen web clip.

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

- The RevokeDNS profile points Apple's check domains to sideloading.net's encrypted DNS resolver (`dns.sideloading.net`). Gumsign does not run its own DNS server. The profile is unsigned, so install it from Settings → Profile Downloaded.
- Certificates, status, and passwords come from the public sideloading.net API. Gumsign is not affiliated with Apple or sideloading.net.
- The IPA signer vendors the MIT-licensed zsign build in `public/zsign/`; see `public/zsign/LICENSE.txt`.
