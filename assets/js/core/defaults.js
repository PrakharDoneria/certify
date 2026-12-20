(function (root) {
  const Certify = root.Certify = root.Certify || {};

  const today = new Date().toISOString().slice(0, 10);

  Certify.defaults = {
    DEFAULTS: {
      heading: 'Certificate of Achievement',
      presented: 'This certificate is proudly presented to',
      reason:
        'for outstanding work and dedication in completing the Advanced Web Development program with distinction.',
      org: 'Northwind Academy',
      signer1: 'Meera Nair',
      role1: 'Program Director',
      signer2: '',
      role2: '',
      date: today,
    },
    DEFAULT_EMAIL_SUBJECT: 'Your certificate from {{org}}',
    DEFAULT_EMAIL_MESSAGE: `Dear {{name}},

Congratulations! Attached is your certificate from {{org}} (ID: {{id}}).

You can verify its credibility anytime with this link: {{verifyUrl}}

Thank you for your commitment.`,
  };
})(window);