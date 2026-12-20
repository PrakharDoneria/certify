(function () {
  const { $ } = window.Certify.dom;
  const { loadBrevo, saveBrevo, clearBrevo } = window.Certify.storage;
  const { checkKey } = window.Certify.brevo;

  function readSettings() {
    return {
      apiKey: $('brevo-key').value.trim(),
      senderEmail: $('brevo-sender-email').value.trim(),
      senderName: $('brevo-sender-name').value.trim(),
    };
  }

  function senderLabel(settings) {
    return settings.senderName
      ? `${settings.senderName} <${settings.senderEmail}>`
      : settings.senderEmail;
  }

  function updateSummary() {
    const saved = loadBrevo();
    const configured = Boolean(
      saved && typeof saved === 'object' && saved.apiKey && saved.senderEmail
    );
    const box = $('brevo-summary');

    box.classList.toggle('configured', configured);
    $('brevo-summary-text').textContent = configured
      ? `Configured in this browser. Sender: ${senderLabel(saved)}.`
      : 'Not configured. Add your API key and sender, then save or check the key.';
  }

  function validateInputs() {
    const settings = readSettings();

    if (!settings.apiKey) {
      $('brevo-status').textContent = 'Add your Brevo API key first.';
      $('brevo-key').focus();
      return null;
    }

    if (!settings.senderEmail) {
      $('brevo-status').textContent = 'Add your sender email first.';
      $('brevo-sender-email').focus();
      return null;
    }

    return settings;
  }

  function persist(settings) {
    if (!saveBrevo(settings)) {
      $('brevo-status').textContent =
        'Could not save Brevo settings. Browser storage may be full or blocked.';
      return false;
    }

    updateSummary();
    return true;
  }

  function handleSave() {
    const settings = validateInputs();

    if (!settings) return;

    if (persist(settings)) {
      $('brevo-status').textContent = 'Brevo settings saved in this browser.';
    }
  }

  async function handleCheck() {
    const settings = validateInputs();
    if (!settings) return;

    $('check-brevo').disabled = true;
    $('brevo-status').textContent = 'Checking Brevo key…';

    try {
      const data = await checkKey(settings.apiKey);
      if (!persist(settings)) return;

      const email = data?.account?.email || data?.email || '';
      $('brevo-status').textContent = email
        ? `Brevo key is valid for ${email}. Settings saved.`
        : 'Brevo key is valid. Settings saved.';
    } catch (error) {
      const saved = loadBrevo();
      const unchanged = Boolean(
        saved && typeof saved === 'object' && saved.apiKey && saved.senderEmail
      );
      $('brevo-status').textContent =
        (error.message || 'Could not check the Brevo key.') +
        (unchanged ? ' Saved settings were not changed.' : '');
    } finally {
      $('check-brevo').disabled = false;
    }
  }

  function handleClear() {
    $('brevo-key').value = '';
    $('brevo-sender-email').value = '';
    $('brevo-sender-name').value = '';
    $('brevo-key').type = 'password';
    $('toggle-brevo-key').textContent = 'Show';
    $('toggle-brevo-key').setAttribute('aria-pressed', 'false');
    clearBrevo();
    updateSummary();
    $('brevo-status').textContent = 'Brevo settings cleared.';
    $('brevo-key').focus();
  }

  function bindToggle() {
    const input = $('brevo-key');
    const button = $('toggle-brevo-key');

    button.addEventListener('click', () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.textContent = show ? 'Hide' : 'Show';
      button.setAttribute('aria-pressed', String(show));
      input.focus();
    });
  }

  function bindEvents() {
    $('save-brevo').addEventListener('click', handleSave);
    $('check-brevo').addEventListener('click', handleCheck);
    $('clear-brevo').addEventListener('click', handleClear);
    bindToggle();
  }

  function init() {
    const saved = loadBrevo();

    if (saved && typeof saved === 'object') {
      $('brevo-key').value = saved.apiKey || '';
      $('brevo-sender-email').value = saved.senderEmail || '';
      $('brevo-sender-name').value = saved.senderName || '';
    }

    updateSummary();
    bindEvents();
  }

  init();
})();