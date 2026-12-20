(function (root) {
  const Certify = root.Certify = root.Certify || {};

  const DESIGN_KEY = 'certify.design.v1';
  const BREVO_KEY = 'certify.brevo.v1';

  function saveDesign(design) {
    try {
      root.localStorage.setItem(DESIGN_KEY, JSON.stringify(design));
      return true;
    } catch {
      return false;
    }
  }

  function loadDesign() {
    try {
      const raw = root.localStorage.getItem(DESIGN_KEY);
      if (!raw) return null;
      const design = JSON.parse(raw);
      return design && typeof design === 'object' ? design : null;
    } catch {
      return null;
    }
  }

  function clearDesign() {
    try {
      root.localStorage.removeItem(DESIGN_KEY);
    } catch {}
  }

  function saveBrevo(settings) {
    try {
      root.localStorage.setItem(BREVO_KEY, JSON.stringify(settings));
      return true;
    } catch {
      return false;
    }
  }

  function loadBrevo() {
    try {
      const raw = root.localStorage.getItem(BREVO_KEY);
      if (!raw) return null;
      const settings = JSON.parse(raw);
      return settings && typeof settings === 'object' ? settings : null;
    } catch {
      return null;
    }
  }

  function clearBrevo() {
    try {
      root.localStorage.removeItem(BREVO_KEY);
    } catch {}
  }

  Certify.storage = {
    DESIGN_KEY,
    BREVO_KEY,
    saveDesign,
    loadDesign,
    clearDesign,
    saveBrevo,
    loadBrevo,
    clearBrevo,
  };
})(window);