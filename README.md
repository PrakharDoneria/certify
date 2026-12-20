# certify.

**Certificates that look good, made entirely in your browser.**

Pick a template, add names one at a time or from a CSV, and download print-ready PDFs. The Send page prepares a PDF and a verification link for each recipient and can send them through Brevo's API directly from the browser, or prepare them for your mail app. There is no backend of your own, database, or build step.

[Source](https://github.com/abhiramiramadas/certify) · small contribution by [prakhar](https://prakhardoneria.is-a.dev/connect/)

![certify editor](docs/app.png)

## What it does

- **4 templates:** Classic, Minimal, Midnight and Bloom, with 7 accent colours or any colour you pick.
- **One or many:** type a single name, paste a list, or upload a CSV with a `name` column (an optional `reason` column overrides the reason in the form). Download one PDF per person as a ZIP, one merged PDF, or a PNG.
- **Your branding:** organisation name, up to two signers with typed signatures, an optional logo in the seal, and a date.
- **Certificate IDs:** every certificate gets a unique `CERT-…` ID. You can override it for a single certificate; bulk certificates always get unique IDs.
- **Verification links:** each certificate gets a self-contained, encrypted link. The Verify page checks it locally without a database.
- **Send:** upload a CSV with `name,email` (optional `reason`) on the Send page. It generates a PDF and verification link per recipient, optionally sends them through Brevo's REST API from the browser, downloads a ZIP with a `verification-links.txt` manifest, or opens a mail draft. Brevo credentials are configured once on the dedicated Brevo page; the key is not shown on Send.
- **Design handoff:** the Create page saves the certificate design, including the logo, in `localStorage` so Send can restore it.

Output is A4 landscape at print quality, as PDF or PNG.

## Screenshots

![Templates](docs/media/templates.png)

![Brevo setup](docs/media/brevo-setup.png)

![Compose new email](docs/media/compose-new-email.png)

![Credential verification](docs/media/credential-verification.png)

![Mail attachment preview](docs/media/mail-attachment-preview.png)

![Mailbox Gmail](docs/media/mailbox-gmail.png)

![Verification on site](docs/media/verification-on-site.png)

## Run it

No Node.js, npm, or server required. Put the folder anywhere and open `index.html` (double-click it), or serve the folder with any static file server.

- `index.html` — generate and download certificates.
- `send.html` — prepare certificates and verification links for a recipient list.
- `brevo.html` — save and check Brevo API key and sender settings.
- `verify.html?token=...` — verify a certificate.

The pages load jsPDF, JSZip and fonts from CDNs, so an internet connection is needed on first load (or download those files locally for offline use). Everything else runs locally.

The app is written as classic scripts under a single `window.Certify` namespace so it works when opened directly from disk. ES modules are blocked by some browsers for `file://` URLs.

## Sending with Brevo (frontend-only)

The Send page can call Brevo's HTTPS API directly from the browser. No backend of your own is involved; Brevo handles delivery. Configure the API key once on the dedicated Brevo page, and Send uses the saved settings without displaying the key.

1. In Brevo, open **Settings → SMTP & API → API keys** and click **Generate a new API key**. Copy it immediately; it is shown once.
2. Make sure the sender address is verified under **Settings → Senders & IPs → Senders**.
3. Open `brevo.html`, paste the key and sender email/name, and click **Check key** to validate it with `GET /v3/account`. **Save settings** persists them without a network call. They are stored in this browser's `localStorage` under `certify.brevo.v1`, and **Clear settings** removes them.
4. Return to `send.html`, load recipients, and click **Send via Brevo**. Each person gets one request to `POST /v3/smtp/email` with the `api-key` header, a PDF attachment, and their verification link in the message.

The browser sends the `api-key` and `content-type` headers; Brevo's API allows these cross-origin requests, so no proxy is required. Requests are sequential, and each recipient's success or failure is shown. If Brevo is not configured or a request fails, use the PDF/ZIP/mail fallback for that person. A failed key check does not overwrite saved settings.

**Security:** a Brevo API key is an account-wide secret. Storing it in `localStorage` means any script or person with access to this browser/profile can read and use it. Use a dedicated Brevo account or key, revoke it when done, and do not use a key for a mailbox you cannot afford to have abused. Brevo recommends machine-to-machine/OAuth with scoped, short-lived tokens for server-to-server integrations; those credentials would also have to live in the browser in this frontend-only build, so the trade-off is deliberate. Never commit the key or share it.

## How verification works

1. The app generates a unique ID for the certificate, e.g. `CERT-7K2M9QX4AB`.
2. When you copy a verification link or prepare a recipient, the browser encrypts a payload containing the ID, recipient name, organisation, date, reason, template, signers and other display data with **AES-256-GCM**. GCM provides confidentiality and a message authentication code, so tampering is detected.
3. The link is `verify.html?token=<encrypted-token>`. The token format is `v1.<base64url IV>.<base64url ciphertext+tag>`.
4. The Verify page decrypts the token locally with Web Crypto and renders the certificate details and preview. There is no database and no request to a certificate server. A malformed, tampered, or otherwise invalid token shows an error.

**Important limitation:** the AES key is embedded in the static page. Anyone who views the page source can decrypt a token. This gives confidentiality in transit and at rest, and tamper detection for someone without the key, but it is not strong public-key authenticity and is not proof against someone who has the page code. Treat verification links as bearer URLs and keep them private.

## CSV formats

**Generator:** `name` is required; `reason` is optional.

```csv
name,reason
Ada Lovelace,for writing the first published algorithm.
Alan Turing,for outstanding work in computability.
Grace Hopper,
```

You can also paste one name per line. An empty `reason` falls back to the reason in the form.

**Send:** `name` and `email` are required; `reason` is optional.

```csv
name,email,reason
Ada Lovelace,ada@example.com,for writing the first published algorithm.
Alan Turing,alan@example.com,for outstanding work in computability.
Grace Hopper,grace@example.com,
```

Pasted rows use the same fields: `name,email[,reason]`. For CSV, the first row must be a header with `name` and `email` columns; the parser accepts common aliases such as `full name`, `recipient`, and `e-mail`. Quoted fields, escaped quotes, a BOM, and CRLF/LF line endings are supported. Rows with missing or invalid emails are reported and skipped.

## Data and privacy

- The certificate design, including the logo as a data URL, is saved in `localStorage` under `certify.design.v1` on the Create page so Send can restore it. It stays in the browser. Clearing browser site data removes it.
- The Brevo API key and sender settings are saved in `localStorage` under `certify.brevo.v1` on the Brevo page. They are sent to Brevo only when you check the key or send from Send. **Clear settings** on the Brevo page or clearing browser site data removes them.
- Recipients and generated PDFs are held in memory for the page session; they are not written to `localStorage`.
- No server of your own, database, or analytics code is included. The CDN requests for jsPDF, JSZip and fonts, plus Brevo API requests when you send, are the only network requests (unless you self-host those assets). Google Fonts may log the font request to Google; self-host the fonts for fully offline/private use.
- Verification tokens contain certificate details, not email addresses, and are sent as part of the URL. Anyone with the link can view them.

## Project structure

```text
.
├── index.html                  # generator page
├── send.html                   # recipient list, Brevo sending, PDF/ZIP preparation and mail drafts
├── brevo.html                  # Brevo API key and sender settings
├── verify.html                 # local token decryption page
├── docs/
│   ├── app.png                 # editor screenshot
│   ├── templates.png           # template picker screenshot
│   └── media/
│       ├── brevo-setup.png
│       ├── compose-new-email.png
│       ├── credential-verification.png
│       ├── mail-attachment-preview.png
│       ├── mailbox-gmail.png
│       └── verification-on-site.png
├── assets/
│   ├── css/
│   │   ├── theme.css           # shared variables, header, buttons, forms, footer
│   │   ├── generator.css       # generator layout and template picker
│   │   ├── send.css            # send page layout, results and sending notes
│   │   ├── brevo.css           # Brevo settings page layout and status
│   │   └── verify.css           # verification card and details
│   └── js/
│       ├── core/
│       │   ├── config.js       # canvas size, templates, colours
│       │   ├── defaults.js     # shared default branding and email text
│       │   ├── dom.js          # small DOM helpers
│       │   ├── format.js       # text wrapping, font fitting, dates
│       │   ├── certificate.js  # unique IDs and safe filenames
│       │   ├── fonts.js        # font loading
│       │   ├── renderer.js     # canvas certificate renderer
│       │   ├── pdf.js          # jsPDF/JSZip export helpers
│       │   ├── token.js        # browser-side AES-256-GCM token creation/decryption
│       │   ├── storage.js      # localStorage design/Brevo settings handoff
│       │   └── brevo.js        # Brevo REST client (api-key header, PDF attachments)
│       ├── lib/
│       │   └── csv.js          # CSV parsing for names and contacts
│       └── pages/
│           ├── generator.js
│           ├── send.js
│           ├── brevo.js
│           └── verify.js
└── README.md
```

There is no `server/`, `test/`, `package.json`, or `.env` in this version.

## Browser support

Use a current browser with Canvas 2D, Web Crypto (`crypto.subtle`), and `Blob`/`URL` support. Chrome, Edge, Firefox and Safari current versions are expected to work. The Web Share API and file sharing are optional; the app falls back to downloading the PDF when sharing is unavailable.

## Verification

The app has no build step and no automated test suite committed. It was checked with Playwright over `file://` for: token round-trips and tamper rejection, CSV parsing (quoted fields, commas in reasons, invalid rows), design/logo handoff to Send, verification-link regeneration after certificate edits, per-person PDF downloads, a multi-PDF ZIP with links, a merged multi-page PDF, Brevo key setup/check on the dedicated page (including failed checks not overwriting saved settings), Brevo send payloads with PDF attachments and verification links from Send, Brevo failure handling, ZIP fallback, localStorage persistence/clearing, and absence of internal `/api/*` requests.

## Built with

HTML canvas · jsPDF · JSZip · Brevo Email API (REST, `api-key` header) · Web Crypto AES-256-GCM · CSV parsing · Playfair Display, Cormorant Garamond, Great Vibes and Inter from Google Fonts

## Notes and limitations

- Automatic delivery requires Brevo (or another provider) and an API key stored in the browser. The key is not a server-side secret; anyone with browser access can use it. For server-side secrecy or scoped/short-lived tokens, use a backend.
- Brevo may reject an unverified sender, an invalid key, or a rate limit. The Brevo page reports key-check errors and Send reports per-recipient failures; PDFs/links remain available for the fallback.
- The verification key is public in a static deployment. Use verification links as convenient tamper-evident references, not as strong identity proofs.
- Recipients are not persisted across page reloads. Reload Send and load the CSV again if needed.
- Very large logos can approach browser storage limits; the design save fails silently in that case, but certificate generation still works.

## What I learned

**A browser can make PDFs and ZIP files with no server at all.** Each certificate is drawn on a canvas, turned into a PDF with jsPDF, and a hundred of them are zipped with JSZip, all on your own computer. Nothing is uploaded, which also makes it private by design.

More on [View Source](https://abhiramiramadas.github.io/view-source/projects/certify.html), where I explain the tech behind my projects in plain words.
