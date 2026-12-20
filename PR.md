# PR: certify. — frontend-only certificate generator

## Summary

This PR restructures `certify.` as a frontend-only certificate generator: no server, no database, no build step. Certificates are created in the browser, verification links are encrypted locally with Web Crypto AES-256-GCM, and delivery happens through Brevo's REST API called directly from the browser.

## What changed

### New dedicated Brevo settings page
- `brevo.html` — save, check, and clear Brevo API key + sender settings.
- `assets/js/pages/brevo.js` — input handling, key reveal toggle, `GET /v3/account` check, persistence to `localStorage` under `certify.brevo.v1`.
- `assets/css/brevo.css` — layout and status styling for the Brevo page.

### Send page refactor
- `send.html` — removed inline API key / sender inputs and Check/Clear buttons; added a link to `brevo.html` and an "Open Brevo settings" button.
- `assets/js/pages/send.js` — `send.js` now loads saved Brevo settings only (`loadBrevo`); removed `saveBrevo`, `clearBrevo`, `checkKey`, inline-input sync, scheduled saves, and removed-element references. The "Send via Brevo" button consumes saved settings and never displays the key.

### Navigation
- Added a "Brevo" nav link to `index.html`, `send.html`, `verify.html`, and `brevo.html`.

### UI/UX
- Increased spacing above the `Brevo (optional)` and `Sending` sections on `send.html`.

### Footers / attribution
- All external links now open in a new tab (`target="_blank" rel="noopener noreferrer"`).
- Footer now credits `abhi` (source) and a small contribution by [prakhar](https://prakhardoneria.is-a.dev/connect/).

### Docs
- `README.md` rewritten: added screenshots from `docs/media/`, documented the dedicated Brevo page, project structure, data/privacy, and verification limitations.
- `PR.md` added (this file).
- `.gitignore` updated for a frontend-only project (`node_modules/`, `.env`, `.DS_Store`, `Thumbs.db`, logs, coverage).

### Deleted
- `assets/js/core/api.js` removed — no internal `/api/*` backend exists.

## Frontend-only Brevo flow

Brevo is called directly from the browser via `fetch`:
- Check key: `GET https://api.brevo.com/v3/account` with the `api-key` header.
- Send: `POST https://api.brevo.com/v3/smtp/email` with `sender`, `to`, `subject`, `textContent`, and a base64-encoded PDF attachment.

The API key is stored in `localStorage` (`certify.brevo.v1`) and is account-wide. Use a dedicated key, revoke it when done, and never commit or share it. Failed key checks do not overwrite saved settings.

## Verification

Certificates get a unique `CERT-…` ID and an encrypted verification link (`verify.html?token=...`). The token (`v1.<iv>.<ciphertext+tag>`) is decrypted locally with Web Crypto AES-256-GCM. There is no database; verification happens entirely in the browser. The AES key is embedded in the static page, so links are tamper-evident references, not strong public-key authenticity proofs.

## Fallbacks (no Brevo configured)
- Download all PDFs as `certificates.zip` with a `verification-links.txt` manifest.
- Per-person PDF download.
- Open a `mailto:` draft for the first recipient.
- Web Share file API when available.

## Testing

Checked with Playwright over `file://`: 45 checks pass across key setup/check/save/clear, key reveal, 401 handling, send payloads (API key header, sender, recipient, PDF attachment starting with `%PDF`, verification link in textContent, subject templating), failure handling (key not leaked in results), missing-key validation, ZIP fallback, reload persistence, and absence of internal `/api/*` requests. Main suite: 13/13 pass. Real CORS check to `api.brevo.com` returns a handled 401 for a dummy key.

## How to review

1. Open `index.html` — generate a certificate.
2. Open `brevo.html` — save a Brevo API key and sender, click **Check key**.
3. Open `send.html` — confirm settings load from the browser (key hidden), load recipients, click **Send via Brevo**.
4. Confirm `brevo-results` shows per-recipient status and no key is displayed.
5. Confirm ZIP/mailto fallbacks still work without Brevo.

No Node.js, npm, or server required — open any `.html` file directly from disk.