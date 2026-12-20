(function (root) {
  const Certify = root.Certify = root.Certify || {};

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function parseCsv(text) {
    const source = String(text).replace(/^\uFEFF/, '');
    const rows = [];
    let row = [];
    let cell = '';
    let quoted = false;

    for (let index = 0; index < source.length; index += 1) {
      const char = source[index];

      if (quoted) {
        if (char === '"') {
          if (source[index + 1] === '"') {
            cell += '"';
            index += 1;
          } else {
            quoted = false;
          }
        } else {
          cell += char;
        }
      } else if (char === '"') {
        quoted = true;
      } else if (char === ',') {
        row.push(cell);
        cell = '';
      } else if (char === '\n' || char === '\r') {
        if (char === '\r' && source[index + 1] === '\n') index += 1;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += char;
      }
    }

    if (cell !== '' || row.length) {
      row.push(cell);
      rows.push(row);
    }

    return rows.filter((rowCells) => rowCells.some((cellValue) => cellValue.trim() !== ''));
  }

  function findColumn(header, aliases) {
    return header.findIndex((column) => aliases.includes(column.trim().toLowerCase()));
  }

  function validEmail(email) {
    return EMAIL_RE.test(email);
  }

  function parseNameLines(text) {
    return String(text)
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((name) => ({ name }));
  }

  function parseNameCsv(text) {
    const rows = parseCsv(text);
    if (rows.length === 0) return { people: [], errors: ['The CSV is empty.'] };

    const header = rows[0].map((cell) => cell.trim().toLowerCase());
    const nameIndex = findColumn(header, ['name', 'full name', 'recipient', 'certificate name']);
    const reasonIndex = header.indexOf('reason');

    if (nameIndex >= 0) {
      const people = [];
      const errors = [];
      rows.slice(1).forEach((row, index) => {
        const name = (row[nameIndex] || '').trim();
        if (!name) return;
        const reason = reasonIndex >= 0 ? (row[reasonIndex] || '').trim() : '';
        people.push(reason ? { name, reason } : { name });
        if (!row[reasonIndex]) errors.push(`Row ${index + 2}: no reason, using the default reason.`);
      });
      return { people, errors };
    }

    const people = rows
      .map((row) => ({ name: (row[0] || '').trim() }))
      .filter((person) => person.name);
    return { people, errors: [] };
  }

  function parseContactsCsv(text) {
    const rows = parseCsv(text);
    if (rows.length === 0) return { people: [], errors: ['The CSV is empty.'] };

    const header = rows[0].map((cell) => cell.trim().toLowerCase());
    const nameIndex = findColumn(header, ['name', 'full name', 'recipient']);
    const emailIndex = findColumn(header, ['email', 'e-mail', 'email address']);
    const reasonIndex = header.indexOf('reason');

    if (nameIndex < 0 || emailIndex < 0) {
      return {
        people: [],
        errors: ['The CSV must include a header row with name and email columns.'],
      };
    }

    const people = [];
    const errors = [];

    rows.slice(1).forEach((row, index) => {
      const lineNumber = index + 2;
      const name = (row[nameIndex] || '').trim();
      const email = (row[emailIndex] || '').trim();
      const reason = reasonIndex >= 0 ? (row[reasonIndex] || '').trim() : '';

      if (!name && !email) return;

      if (!name) {
        errors.push(`Row ${lineNumber}: missing name.`);
        return;
      }
      if (!email) {
        errors.push(`Row ${lineNumber}: missing email for ${name}.`);
        return;
      }
      if (!validEmail(email)) {
        errors.push(`Row ${lineNumber}: invalid email for ${name}.`);
        return;
      }

      people.push({ name, email, reason: reason || undefined });
    });

    return { people, errors };
  }

  function parseContactLines(text) {
    const lines = String(text)
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const people = [];
    const errors = [];

    lines.forEach((line, index) => {
      const parts = line.split(',').map((part) => part.trim());
      const name = parts[0] || '';
      const email = parts[1] || '';
      const reason = parts.slice(2).join(',').trim() || undefined;

      if (!name && !email) return;

      if (!name) {
        errors.push(`Line ${index + 1}: missing name.`);
        return;
      }
      if (!email) {
        errors.push(`Line ${index + 1}: missing email for ${name}.`);
        return;
      }
      if (!validEmail(email)) {
        errors.push(`Line ${index + 1}: invalid email for ${name}.`);
        return;
      }

      people.push({ name, email, reason });
    });

    return { people, errors };
  }

  Certify.csv = {
    parseCsv,
    parseNameLines,
    parseNameCsv,
    parseContactsCsv,
    parseContactLines,
  };
})(window);