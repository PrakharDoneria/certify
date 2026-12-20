(function (root) {
  const Certify = root.Certify = root.Certify || {};

  Certify.config = Object.freeze({
    CANVAS: Object.freeze({ width: 2480, height: 1754 }),
    TEMPLATES: {
      classic: { label: 'Classic', bg: '#fbf7ee', ink: '#2b2620', soft: '#7a6e5f', serif: true },
      minimal: { label: 'Minimal', bg: '#ffffff', ink: '#16161a', soft: '#70707a', serif: false },
      midnight: { label: 'Midnight', bg: '#101727', ink: '#f3efe6', soft: '#a7adbd', serif: true },
      bloom: { label: 'Bloom', bg: '#fff6f3', ink: '#2a1f24', soft: '#8a7279', serif: true },
    },
    COLOURS: ['#b08d4a', '#1f4e79', '#7b2d3b', '#2f6b4f', '#5b3fd1', '#d0603a', '#111111'],
  });
})(window);