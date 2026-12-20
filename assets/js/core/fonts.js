(function (root) {
  const Certify = root.Certify = root.Certify || {};

  const FONT_SPECS = [
    "700 40px 'Playfair Display'",
    "600 40px 'Playfair Display'",
    "88px 'Great Vibes'",
    "500 40px 'Cormorant Garamond'",
    "italic 500 40px 'Cormorant Garamond'",
    "600 40px Inter",
    "500 40px Inter",
    "400 40px Inter",
    "700 40px Inter",
    "400 26px Inter",
    "400 32px Inter",
    "600 38px Inter",
    "400 38px Inter",
  ];

  async function prepareFonts() {
    await Promise.all(FONT_SPECS.map((font) => document.fonts.load(font)));
    await document.fonts.ready;
  }

  Certify.fonts = { prepareFonts };
})(window);