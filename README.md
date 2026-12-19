# certify.

**Certificates that actually look good, made in your browser.** Pick a template, type a name (or paste a hundred), and download print-ready PDFs.

### → [Make one now](https://abhiramiramadas.github.io/certify/)

[![The four templates: Classic, Minimal, Midnight and Bloom](docs/templates.png)](https://abhiramiramadas.github.io/certify/)

## What it does

- **4 templates:** Classic, Minimal, Midnight and Bloom, with 7 accent colours or any colour you pick.
- **One or many:** type a single name, or paste a list or upload a CSV and get one PDF per person as a ZIP. You can also get everything as a single multi-page PDF for printing.
- **Per-person reasons:** add a `reason` column to the CSV to give each person their own line.
- **Your branding:** organisation name, up to two signers with typed signatures, an optional logo in the seal, and the date.
- **Certificate IDs:** each certificate gets a short ID made from its details, or you can type your own.
- **Private:** everything runs on your computer. Names never get uploaded anywhere.

Output is A4 landscape at print quality, as PDF or PNG.

![certify editor](docs/app.png)

## CSV format

```csv
name,reason
Ada Lovelace,for writing the first published algorithm.
Alan Turing,for outstanding work in computability.
Grace Hopper,
```

Only `name` is required. An empty `reason` falls back to the one in the form.

## Run it locally

It's a single `index.html` with no build step:

```bash
git clone https://github.com/abhiramiramadas/certify.git
cd certify
open index.html
```

## Built with

HTML canvas · [jsPDF](https://github.com/parallax/jsPDF) · [JSZip](https://github.com/Stuk/jszip) · Playfair Display, Cormorant Garamond, Great Vibes and Inter from Google Fonts

## What I learned

**A browser can make PDFs and ZIP files with no server at all.** Each certificate is drawn on a canvas, turned into a PDF with jsPDF, and a hundred of them are zipped with JSZip, all on your own computer. Nothing is uploaded, which also makes it private by design.

More on [View Source](https://abhiramiramadas.github.io/view-source/projects/certify.html), where I explain the tech behind my projects in plain words.
