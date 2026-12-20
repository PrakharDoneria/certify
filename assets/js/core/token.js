(function (root) {
  const Certify = root.Certify = root.Certify || {};

  const KEY_MATERIAL =
    'certify.verify.v1|9f4c1d7e-2b6a-4f8d-9c3e-7a1d5b8e2f60|frontend-only-verification';
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  function toBase64Url(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunk = 0x8000;

    for (let index = 0; index < bytes.length; index += chunk) {
      binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
    }

    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromBase64Url(text) {
    const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);

    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }

    return bytes;
  }

  async function getKey() {
    const digest = await crypto.subtle.digest('SHA-256', encoder.encode(KEY_MATERIAL));
    return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt']);
  }

  async function createVerificationLink(payload) {
    const key = await getKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      encoder.encode(JSON.stringify(payload))
    );
    const token = `v1.${toBase64Url(iv)}.${toBase64Url(ciphertext)}`;
    const url = new URL('verify.html', root.location.href);
    url.searchParams.set('token', token);
    return url.toString();
  }

  async function verifyToken(token) {
    if (typeof token !== 'string') {
      throw new Error('This verification link is invalid or has been tampered with.');
    }

    const parts = token.split('.');
    if (parts.length !== 3 || parts[0] !== 'v1') {
      throw new Error('This verification link is invalid or has been tampered with.');
    }

    try {
      const key = await getKey();
      const plaintext = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: fromBase64Url(parts[1]) },
        key,
        fromBase64Url(parts[2])
      );
      return JSON.parse(decoder.decode(plaintext));
    } catch {
      throw new Error('This verification link is invalid or has been tampered with.');
    }
  }

  Certify.token = { createVerificationLink, verifyToken };
})(window);