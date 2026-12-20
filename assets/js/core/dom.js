(function (root) {
  const Certify = root.Certify = root.Certify || {};

  Certify.dom = {
    $: (id) => document.getElementById(id),
    $$: (selector) => Array.from(document.querySelectorAll(selector)),
    setStatus(element, message) {
      if (element) element.textContent = message;
    },
  };
})(window);