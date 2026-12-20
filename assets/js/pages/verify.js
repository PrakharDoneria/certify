(function () {
  const { $ } = window.Certify.dom;
  const { prepareFonts } = window.Certify.fonts;
  const { drawCertificate } = window.Certify.renderer;
  const { verifyToken } = window.Certify.token;
  const { TEMPLATES } = window.Certify.config;
  const { prettyDate } = window.Certify.format;

  const token = new URLSearchParams(window.location.search).get('token');
  const statusEl = $('status');
  const resultEl = $('result');
  const errorEl = $('error');
  const errorTextEl = $('error-text');
  const detailsEl = $('details');
  const canvas = $('preview');
  const ctx = canvas?.getContext('2d');

  function addDetail(label, value, fullWidth = false) {
    const item = document.createElement('div');
    if (fullWidth) item.style.gridColumn = '1 / -1';

    const term = document.createElement('dt');
    term.textContent = label;

    const description = document.createElement('dd');
    description.textContent = value;

    item.append(term, description);
    detailsEl.appendChild(item);
  }

  function clearDetails() {
    detailsEl.replaceChildren();
  }

  function showError(message) {
    resultEl.hidden = true;
    errorEl.hidden = false;
    statusEl.textContent = 'Verification failed';
    errorTextEl.textContent = message;
  }

  function renderCertificate(certificate) {
    clearDetails();

    addDetail('Certificate ID', certificate.id);
    addDetail('Recipient', certificate.name);
    addDetail('Organisation', certificate.org);
    addDetail('Issue date', certificate.date ? prettyDate(certificate.date) : 'Not provided');
    addDetail('Template', TEMPLATES[certificate.template]?.label || 'Classic');
    if (certificate.reason) addDetail('Reason', certificate.reason, true);

    if (ctx) {
      drawCertificate(ctx, {
        name: certificate.name,
        id: certificate.id,
        org: certificate.org,
        date: certificate.date,
        reason: certificate.reason || '',
        template: certificate.template,
        accent: certificate.accent,
        heading: certificate.heading || 'Certificate of Achievement',
        presented: certificate.presented || 'This certificate is proudly presented to',
        signer1: certificate.signer1,
        role1: certificate.role1,
        signer2: certificate.signer2,
        role2: certificate.role2,
      });
    }

    $('logo-note').hidden = !certificate.hasLogo;
    resultEl.hidden = false;
    statusEl.textContent = 'Verified';
  }

  async function init() {
    if (!token) {
      showError('No verification token was found in the link. Please open the link from the email you received, or contact the certificate organiser.');
      return;
    }

    statusEl.textContent = 'Checking certificate…';

    let certificate;
    try {
      certificate = await verifyToken(token);
    } catch (error) {
      showError(error.message || 'This verification link is invalid or has been tampered with.');
      return;
    }

    try {
      await prepareFonts();
    } catch {}

    renderCertificate(certificate);
  }

  init();
})();