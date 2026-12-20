(function () {
  const { COLOURS, TEMPLATES } = window.Certify.config;
  const { $ } = window.Certify.dom;
  const { certificateFilename, createCertificateId } = window.Certify.certificate;
  const { prepareFonts } = window.Certify.fonts;
  const { drawCertificate } = window.Certify.renderer;
  const { downloadBlob, pdfFromCanvas } = window.Certify.pdf;
  const { parseContactLines, parseContactsCsv } = window.Certify.csv;
  const { createVerificationLink } = window.Certify.token;
  const { loadDesign, loadBrevo } = window.Certify.storage;
  const { send: sendBrevoEmail } = window.Certify.brevo;
  const { DEFAULTS, DEFAULT_EMAIL_SUBJECT, DEFAULT_EMAIL_MESSAGE } = window.Certify.defaults;

  const canvas = $('preview');
  const ctx = canvas.getContext('2d');

  const state = {
    template: 'classic',
    accent: COLOURS[0],
    logo: null,
    logoDataUrl: null,
    people: [],
    errors: [],
    busy: false,
    brevo: { apiKey: '', senderEmail: '', senderName: '' },
    brevoSending: false,
  };

  function recipientKey(person) {
    return `${person.name}\u0000${person.email}`;
  }

  function certificateOptions(person) {
    return {
      name: person.name,
      id: person.id,
      template: state.template,
      accent: state.accent,
      heading: $('heading').value,
      presented: $('presented').value,
      reason: person.reason ?? $('reason').value,
      date: $('date').value,
      org: $('org').value,
      signer1: $('s1').value,
      role1: $('r1').value,
      signer2: $('s2').value,
      role2: $('r2').value,
    };
  }

  function renderOptions(person) {
    return {
      ...certificateOptions(person),
      logo: state.logo,
      hasLogo: Boolean(state.logo),
    };
  }

  function previewPerson() {
    if (state.people[0]) {
      if (!state.people[0].id) state.people[0].id = createCertificateId();
      return state.people[0];
    }
    return { name: 'Recipient Name', id: createCertificateId() };
  }

  function drawPreview() {
    drawCertificate(ctx, renderOptions(previewPerson()));
  }

  let previewFrame;
  let settingsRefreshTimer;

  function schedulePreview() {
    if (previewFrame) return;
    previewFrame = requestAnimationFrame(() => {
      previewFrame = null;
      drawPreview();
    });
  }

  function scheduleSettingsRefresh() {
    window.clearTimeout(settingsRefreshTimer);
    settingsRefreshTimer = window.setTimeout(() => {
      refreshResults();
      drawPreview();
    }, 350);
  }

  function renderErrors() {
    const box = $('recipient-errors');
    box.replaceChildren();

    if (!state.errors.length) {
      box.hidden = true;
      return;
    }

    box.hidden = false;
    for (const message of state.errors) {
      const paragraph = document.createElement('p');
      paragraph.textContent = message;
      box.appendChild(paragraph);
    }
  }

  function updateSummary() {
    const count = state.people.length;
    $('recipient-summary').textContent = count
      ? `${count} recipient${count === 1 ? '' : 's'} ready. PDFs and verification links are prepared locally.`
      : 'No recipients loaded.';
    $('download-all').disabled = count === 0 || (state.busy || state.brevoSending);
    $('open-email').disabled = count === 0 || (state.busy || state.brevoSending);
    updateBrevoUI();
  }

  function updateBrevoUI() {
    const configured = Boolean(state.brevo.apiKey.trim() && state.brevo.senderEmail.trim());
    const busy = state.busy || state.brevoSending;
    $('send-brevo').disabled = !configured || state.people.length === 0 || busy;
  }

  function loadBrevoSettings() {
    const saved = loadBrevo();
    const configured = Boolean(
      saved && typeof saved === 'object' && saved.apiKey && saved.senderEmail
    );

    if (configured) {
      state.brevo = {
        apiKey: String(saved.apiKey),
        senderEmail: String(saved.senderEmail),
        senderName: String(saved.senderName || ''),
      };
      const sender = state.brevo.senderName
        ? `${state.brevo.senderName} <${state.brevo.senderEmail}>`
        : state.brevo.senderEmail;
      $('brevo-status').textContent = `Brevo settings loaded from this browser. Sender: ${sender}.`;
    } else {
      state.brevo = { apiKey: '', senderEmail: '', senderName: '' };
      $('brevo-status').textContent =
        'Brevo is not configured. You can still download PDFs or open a mail draft.';
    }

    updateBrevoUI();
  }

  function renderBrevoResults(results) {
    const box = $('brevo-results');
    box.hidden = false;
    box.replaceChildren();

    for (const result of results) {
      const item = document.createElement('div');
      item.className = `result ${result.ok ? 'ok' : 'fail'}`;

      const head = document.createElement('div');
      head.className = 'result-head';

      const name = document.createElement('span');
      name.textContent = result.name;

      const status = document.createElement('span');
      status.className = 'result-status';
      status.textContent = result.ok ? 'Sent' : 'Failed';

      head.append(name, status);
      item.appendChild(head);

      const detail = document.createElement('div');
      detail.textContent = `${result.email} — ${result.detail}`;
      item.appendChild(detail);

      box.appendChild(item);
    }
  }

  async function sendViaBrevo() {
    if (state.brevoSending || !state.people.length) return;

    if (!state.brevo.apiKey.trim() || !state.brevo.senderEmail.trim()) {
      $('brevo-status').textContent = 'Configure Brevo settings before sending.';
      return;
    }

    state.brevoSending = true;
    updateBrevoUI();
    updateSummary();
    $('brevo-results').hidden = true;
    $('brevo-results').replaceChildren();

    const people = state.people.slice();
    const results = [];

    try {
      $('names').disabled = true;
      $('csv').disabled = true;

      for (let index = 0; index < people.length; index += 1) {
        const person = people[index];
        $('brevo-status').textContent = `Sending ${index + 1} of ${people.length} to ${person.email}…`;

        try {
          await ensurePerson(person);
          const pdfBlob = await ensurePdf(person);
          const filename = certificateFilename(person.name, person.id, 'pdf');
          const subject = fillTemplate($('subject').value || DEFAULT_EMAIL_SUBJECT, person);
          const text = fillTemplate($('message').value || DEFAULT_EMAIL_MESSAGE, person);
          const result = await sendBrevoEmail({
            apiKey: state.brevo.apiKey.trim(),
            sender: {
              name: state.brevo.senderName.trim() || 'certify',
              email: state.brevo.senderEmail.trim(),
            },
            person,
            subject,
            text,
            pdfBlob,
            filename,
          });

          results.push({
            name: person.name,
            email: person.email,
            ok: true,
            detail: result?.messageId ? `Message ID: ${result.messageId}` : 'Sent via Brevo.',
          });
        } catch (error) {
          results.push({
            name: person.name,
            email: person.email,
            ok: false,
            detail: error.message || 'Could not send via Brevo.',
          });
        }

        renderBrevoResults(results);
        await new Promise((resolve) => setTimeout(resolve, 150));
      }
    } finally {
      state.brevoSending = false;
      $('names').disabled = false;
      $('csv').disabled = false;
      updateBrevoUI();
      updateSummary();
    }

    const sent = results.filter((result) => result.ok).length;
    $('brevo-status').textContent = `Done. ${sent} sent via Brevo, ${results.length - sent} failed.`;
  }

  function certificateFingerprint(person) {
    return JSON.stringify({ ...certificateOptions(person), hasLogo: Boolean(state.logo) });
  }

  async function ensurePerson(person) {
    if (!person.id) person.id = createCertificateId();
    const fingerprint = certificateFingerprint(person);

    if (!person.verifyUrl || person.fingerprint !== fingerprint) {
      const payload = certificateOptions(person);
      payload.hasLogo = Boolean(state.logo);
      person.verifyUrl = await createVerificationLink(payload);
      person.fingerprint = fingerprint;
    }

    return person;
  }

  async function refreshResults() {
    if (!state.people.length) {
      $('send-results').hidden = true;
      $('send-results').replaceChildren();
      return;
    }

    try {
      await Promise.all(state.people.map(ensurePerson));
      renderResults();
    } catch (error) {
      $('send-status').textContent = error.message || 'Could not create verification links.';
    }
  }

  function renderResults() {
    const box = $('send-results');
    box.hidden = false;
    box.replaceChildren();

    const note = document.createElement('p');
    note.className = 'hint';
    note.textContent = 'Prepared locally. These PDFs were not sent; attach them in your mail app.';
    box.appendChild(note);

    for (const person of state.people) {
      const item = document.createElement('div');
      item.className = 'result';

      const head = document.createElement('div');
      head.className = 'result-head';

      const name = document.createElement('span');
      name.textContent = person.name;

      const status = document.createElement('span');
      status.className = 'result-status';
      status.textContent = 'Ready';

      head.append(name, status);
      item.appendChild(head);

      const detail = document.createElement('div');
      detail.textContent = person.email;
      item.appendChild(detail);

      const link = document.createElement('a');
      link.href = person.verifyUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Open verification link';
      item.appendChild(link);

      const actions = document.createElement('div');
      actions.className = 'result-actions';

      const pdfButton = document.createElement('button');
      pdfButton.type = 'button';
      pdfButton.className = 'btn small';
      pdfButton.textContent = 'PDF';
      pdfButton.addEventListener('click', () => downloadPerson(person));
      actions.appendChild(pdfButton);

      const emailButton = document.createElement('button');
      emailButton.type = 'button';
      emailButton.className = 'btn small ghost';
      emailButton.textContent = 'Email';
      emailButton.addEventListener('click', () => openEmail(person));
      actions.appendChild(emailButton);

      if (navigator.canShare) {
        const shareButton = document.createElement('button');
        shareButton.type = 'button';
        shareButton.className = 'btn small ghost';
        shareButton.textContent = 'Share';
        shareButton.addEventListener('click', () => sharePerson(person));
        actions.appendChild(shareButton);
      }

      item.appendChild(actions);
      box.appendChild(item);
    }
  }

  function setPeople(people, errors = [], status = '') {
    const previous = new Map(state.people.map((person) => [recipientKey(person), person]));

    state.people = people.map((person) => {
      const old = previous.get(recipientKey(person));
      return {
        ...person,
        id: old?.id || createCertificateId(),
        verifyUrl: old?.verifyUrl,
      };
    });

    state.errors = errors;
    if (!state.brevoSending) {
      $('brevo-results').hidden = true;
      $('brevo-results').replaceChildren();
    }
    renderErrors();
    updateSummary();
    drawPreview();
    refreshResults();

    if (status) $('send-status').textContent = status;
  }

  function handleFile(file) {
    if (!file) return;

    const input = $('csv');

    file
      .text()
      .then((text) => {
        const { people, errors } = parseContactsCsv(text);
        if (!people.length) {
          setPeople([], errors.length ? errors : ['No valid recipients found in that CSV.']);
          return;
        }
        setPeople(
          people,
          errors,
          `Loaded ${people.length} recipient${people.length === 1 ? '' : 's'} from ${file.name}.`
        );
      })
      .catch((error) => {
        setPeople([], [error.message || 'Could not read that CSV file.']);
      })
      .finally(() => {
        input.value = '';
      });
  }

  async function ensurePdf(person) {
    await ensurePerson(person);
    drawCertificate(ctx, renderOptions(person));
    return pdfFromCanvas(canvas).output('blob');
  }

  async function downloadPerson(person) {
    if (state.busy || state.brevoSending) return;
    const blob = await ensurePdf(person);
    downloadBlob(blob, certificateFilename(person.name, person.id, 'pdf'));
  }

  async function sharePerson(person) {
    if (state.busy || state.brevoSending) return;
    const blob = await ensurePdf(person);
    const file = new File([blob], certificateFilename(person.name, person.id, 'pdf'), {
      type: 'application/pdf',
    });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: `Certificate for ${person.name}`,
          text: `Verify: ${person.verifyUrl}`,
        });
      } catch (error) {
        if (error.name !== 'AbortError') {
          $('send-status').textContent = error.message || 'Could not share the PDF.';
        }
      }
    } else {
      downloadBlob(blob, certificateFilename(person.name, person.id, 'pdf'));
      $('send-status').textContent =
        'Sharing is not available here. The PDF was downloaded; attach it in your mail app.';
    }
  }

  function fillTemplate(template, person) {
    return String(template)
      .replace(/{{org}}/g, $('org').value)
      .replace(/{{name}}/g, person.name)
      .replace(/{{id}}/g, person.id)
      .replace(/{{verifyUrl}}/g, person.verifyUrl || '');
  }

  async function openEmail(person) {
    if (state.busy || state.brevoSending) return;
    await ensurePerson(person);
    const subject = fillTemplate($('subject').value || DEFAULT_EMAIL_SUBJECT, person);
    const message = fillTemplate($('message').value || DEFAULT_EMAIL_MESSAGE, person);
    window.location.href = `mailto:${encodeURIComponent(person.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  }

  async function downloadAll() {
    if (state.busy || state.brevoSending || !state.people.length) return;
    if (typeof window.JSZip === 'undefined') {
      $('send-status').textContent = 'The ZIP library failed to load. Check your connection and reload the page.';
      return;
    }

    state.busy = true;
    updateSummary();
    $('send-results').hidden = true;

    try {
      const zip = new window.JSZip();

      for (let index = 0; index < state.people.length; index += 1) {
        const person = state.people[index];
        $('send-status').textContent = `Preparing ${index + 1} of ${state.people.length}…`;
        const blob = await ensurePdf(person);
        zip.file(certificateFilename(person.name, person.id, 'pdf'), blob);
        if (index % 3 === 2) await new Promise((resolve) => setTimeout(resolve, 0));
      }

      const links = state.people
        .map((person) => `${person.name} <${person.email}>\n${person.verifyUrl}\n`)
        .join('\n');
      zip.file('verification-links.txt', links);

      downloadBlob(await zip.generateAsync({ type: 'blob' }), 'certificates.zip');
      renderResults();
      $('send-status').textContent = `Prepared ${state.people.length} PDFs and verification links. Attach them in your mail app.`;
    } catch (error) {
      $('send-status').textContent = error.message || 'Could not prepare the PDFs.';
    } finally {
      state.busy = false;
      updateSummary();
    }
  }

  function buildSwatches() {
    COLOURS.forEach((color) => {
      const swatch = document.createElement('div');
      swatch.className = 'sw' + (color === state.accent ? ' active' : '');
      swatch.style.background = color;
      swatch.addEventListener('click', () => {
        state.accent = color;
        document.querySelectorAll('.sw').forEach((item) => item.classList.remove('active'));
        swatch.classList.add('active');
        drawPreview();
        scheduleSettingsRefresh();
      });
      $('swatches').appendChild(swatch);
    });

    const custom = document.createElement('input');
    custom.type = 'color';
    custom.value = state.accent;
    custom.addEventListener('input', () => {
      state.accent = custom.value;
      document.querySelectorAll('.sw').forEach((item) => item.classList.remove('active'));
      drawPreview();
      scheduleSettingsRefresh();
    });
    $('swatches').appendChild(custom);
  }

  function setLogo(dataUrl, label) {
    state.logoDataUrl = dataUrl;
    scheduleSettingsRefresh();
    if (!dataUrl) {
      state.logo = null;
      $('logo-label').textContent = 'Add a logo (optional)';
      drawPreview();
      return;
    }

    const image = new Image();
    image.onload = () => {
      state.logo = image;
      $('logo-label').textContent = label;
      drawPreview();
    };
    image.onerror = () => {
      state.logo = null;
      state.logoDataUrl = null;
      $('logo-label').textContent = 'Add a logo (optional)';
      drawPreview();
    };
    image.src = dataUrl;
  }

  function bindEvents() {
    $('template').addEventListener('change', (event) => {
      state.template = event.target.value;
      drawPreview();
      scheduleSettingsRefresh();
    });

    $('logo').addEventListener('change', (event) => {
      const file = event.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => setLogo(String(reader.result || ''), `Logo: ${file.name}`);
      reader.onerror = () => {
        $('send-status').textContent = 'That image could not be read.';
      };
      reader.readAsDataURL(file);
    });

    $('csv').addEventListener('change', (event) => handleFile(event.target.files?.[0]));

    const dropzone = $('dropzone');
    ['dragenter', 'dragover'].forEach((type) => {
      dropzone.addEventListener(type, (event) => {
        event.preventDefault();
        dropzone.classList.add('drag');
      });
    });
    ['dragleave', 'drop'].forEach((type) => {
      dropzone.addEventListener(type, (event) => {
        event.preventDefault();
        dropzone.classList.remove('drag');
      });
    });
    dropzone.addEventListener('drop', (event) => {
      handleFile(event.dataTransfer?.files?.[0]);
    });

    dropzone.setAttribute('role', 'button');
    dropzone.setAttribute('tabindex', '0');
    dropzone.setAttribute('aria-label', 'Upload a CSV file');
    dropzone.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        $('csv').click();
      }
    });

    $('names').addEventListener('input', () => {
      const text = $('names').value;
      if (!text.trim()) {
        setPeople([], [], '');
        return;
      }
      const { people, errors } = parseContactLines(text);
      if (!people.length) {
        setPeople([], errors.length ? errors : ['No valid recipients found.']);
        return;
      }
      setPeople(people, errors);
    });

    ['org', 'heading', 'presented', 'reason', 'date', 's1', 'r1', 's2', 'r2'].forEach((id) => {
      $(id).addEventListener('input', () => {
        schedulePreview();
        scheduleSettingsRefresh();
      });
    });

    $('download-all').addEventListener('click', downloadAll);
    $('open-email').addEventListener('click', () => {
      const person = state.people[0];
      if (person) openEmail(person);
    });

    $('send-brevo').addEventListener('click', sendViaBrevo);
  }

  function init() {
    const design = loadDesign();
    const defaults = design || DEFAULTS;

    $('org').value = defaults.org || DEFAULTS.org;
    $('heading').value = defaults.heading || DEFAULTS.heading;
    $('presented').value = defaults.presented || DEFAULTS.presented;
    $('reason').value = defaults.reason || DEFAULTS.reason;
    $('date').value = defaults.date || new Date().toISOString().slice(0, 10);
    $('s1').value = defaults.signer1 || DEFAULTS.signer1;
    $('r1').value = defaults.role1 || DEFAULTS.role1;
    $('s2').value = defaults.signer2 || DEFAULTS.signer2;
    $('r2').value = defaults.role2 || DEFAULTS.role2;
    $('subject').value = DEFAULT_EMAIL_SUBJECT;
    $('message').value = DEFAULT_EMAIL_MESSAGE;

    if (design?.template && TEMPLATES[design.template]) {
      state.template = design.template;
      $('template').value = design.template;
    }
    if (design?.accent) state.accent = design.accent;

    buildSwatches();
    bindEvents();
    loadBrevoSettings();
    updateSummary();
    drawPreview();

    if (design?.logo) setLogo(design.logo, 'Logo restored from this browser');

    prepareFonts().catch(() => {}).finally(drawPreview);
  }

  init();
})();