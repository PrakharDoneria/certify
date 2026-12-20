(function (root) {
  const Certify = root.Certify = root.Certify || {};

  function wrap(text, maxWidth, ctx) {
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let current = '';

    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (ctx.measureText(next).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = next;
      }
    }

    if (current) lines.push(current);
    return lines;
  }

  function fitFont(text, family, weight, start, maxWidth, ctx, min = 60) {
    let size = start;
    do {
      ctx.font = `${weight} ${size}px ${family}`;
      size -= 4;
    } while (ctx.measureText(text).width > maxWidth && size > min);
    return size + 4;
  }

  function prettyDate(value) {
    if (!value) return '';
    const date = new Date(`${value}T00:00`);
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  function hexA(hex, alpha) {
    const value = parseInt(hex.slice(1), 16);
    return `rgba(${value >> 16 & 255},${value >> 8 & 255},${value & 255},${alpha})`;
  }

  Certify.format = { wrap, fitFont, prettyDate, hexA };
})(window);