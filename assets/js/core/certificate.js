(function (root) {
  const Certify = root.Certify = root.Certify || {};

  const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  function createCertificateId(length = 10) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    const id = Array.from(bytes, (byte) => ID_ALPHABET[byte % ID_ALPHABET.length]).join('');
    return `CERT-${id}`;
  }

  function slugify(value) {
    return (
      String(value || 'certificate')
        .normalize('NFKD')
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-+|-+$/g, '')
        .toLowerCase() || 'certificate'
    );
  }

  function certificateFilename(name, id, extension = 'pdf') {
    return `${slugify(name)}-${id}.${extension}`;
  }

  Certify.certificate = { ID_ALPHABET, createCertificateId, slugify, certificateFilename };
})(window);