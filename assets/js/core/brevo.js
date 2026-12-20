(function (root) {
  const Certify = root.Certify = root.Certify || {};

  const BASE = 'https://api.brevo.com/v3';

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const comma = result.indexOf(',');
        resolve(comma >= 0 ? result.slice(comma + 1) : result);
      };
      reader.onerror = () => reject(new Error('Could not read the PDF for Brevo.'));
      reader.readAsDataURL(blob);
    });
  }

  async function request(path, options, apiKey) {
    let response;
    try {
      response = await fetch(`${BASE}${path}`, {
        ...options,
        headers: {
          accept: 'application/json',
          'api-key': apiKey,
          'content-type': 'application/json',
          ...(options.headers || {}),
        },
      });
    } catch {
      throw new Error('Could not reach Brevo. Check your connection and try again.');
    }

    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Brevo rejected the API key. Check the key and try again.');
      }
      if (response.status === 403) {
        throw new Error('Brevo denied this request. Check the API key permissions and try again.');
      }
      if (response.status === 429) {
        throw new Error('Brevo rate limited the request. Wait a moment and try again.');
      }

      const message = data?.message || data?.errors?.[0]?.message || text;
      throw new Error(`Brevo request failed (${response.status})${message ? `: ${message}` : '.'}`);
    }

    return data;
  }

  function checkKey(apiKey) {
    return request('/account', { method: 'GET' }, apiKey);
  }

  async function send({ apiKey, sender, person, subject, text, pdfBlob, filename }) {
    const content = await blobToBase64(pdfBlob);

    return request('/smtp/email', {
      method: 'POST',
      body: JSON.stringify({
        sender: { name: sender.name, email: sender.email },
        to: [{ email: person.email, name: person.name }],
        subject,
        textContent: text,
        attachment: [{ name: filename, content }],
      }),
    }, apiKey);
  }

  Certify.brevo = { checkKey, send, blobToBase64 };
})(window);