(function () {
  const { COLOURS, TEMPLATES } = window.Certify.config;
  const { $ } = window.Certify.dom;
  const { certificateFilename, createCertificateId } = window.Certify.certificate;
  const { prepareFonts } = window.Certify.fonts;
  const { drawCertificate } = window.Certify.renderer;
  const {
    addCanvasPage,
    createPdf,
    downloadPdf,
    downloadPng,
    downloadZip,
  } = window.Certify.pdf;
  const { parseNameCsv, parseNameLines } = window.Certify.csv;
  const { createVerificationLink } = window.Certify.token;
  const { saveDesign, loadDesign } = window.Certify.storage;

  const canvas = $('c');
  const ctx = canvas.getContext('2d');

  const state = {
    tpl: 'classic',
    accent: COLOURS[0],
    logo: null,
    logoDataUrl: null,
    mode: 'one',
    list: [],
    idx: 0,
    oneId: createCertificateId(),
    idAuto: true,
  };

  let saveTimer;

  function setAccent(color, element) {
    state.accent = color;
    document.querySelectorAll('.sw').forEach((swatch) => swatch.classList.remove('active'));
    if (element) element.classList.add('active');
    draw();
  }

  function applyTemplate(key) {
    state.tpl = key;
    document.querySelectorAll('.tpl').forEach((tile) => {
      tile.classList.toggle('active', tile.dataset.template === key);
    });
  }

  function syncOneId() {
    state.oneId = createCertificateId();
    $('cid').value = state.oneId;
  }

  function currentPerson() {
    if (state.mode === 'one') {
      return {
        name: $('name').value.trim() || 'Recipient Name',
        id: $('cid').value.trim() || state.oneId,
      };
    }

    return state.list[state.idx] || {
      name: $('name').value.trim() || 'Recipient Name',
      id: state.oneId,
    };
  }

  function certificateOptions(person) {
    return {
      name: person.name,
      id: person.id,
      template: state.tpl,
      accent: state.accent,
      logo: state.logo,
      heading: $('heading').value,
      presented: $('presented').value,
      reason: person.reason ?? $('reason').value,
      date: $('date').value,
      org: $('org').value,
      signer1: $('s1').value,
      role1: $('r1').value,
      signer2: $('s2').value,
      role2: $('r2').value,
    };
  }

  function currentDesign() {
    return {
      template: state.tpl,
      accent: state.accent,
      logo: state.logoDataUrl,
      heading: $('heading').value,
      presented: $('presented').value,
      reason: $('reason').value,
      date: $('date').value,
      org: $('org').value,
      signer1: $('s1').value,
      role1: $('r1').value,
      signer2: $('s2').value,
      role2: $('r2').value,
      mode: state.mode,
      names: state.list.map((person) => ({
        name: person.name,
        reason: person.reason,
        id: person.id,
      })),
      idx: state.idx,
      oneId: state.oneId,
      idAuto: state.idAuto,
      cid: $('cid').value.trim(),
    };
  }

  function scheduleSave() {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      saveDesign(currentDesign());
    }, 250);
  }

  function applyDesign(design) {
    if (design.template && TEMPLATES[design.template]) applyTemplate(design.template);
    setAccent(design.accent || COLOURS[0], null);

    $('heading').value = design.heading ?? $('heading').value;
    $('presented').value = design.presented ?? $('presented').value;
    $('reason').value = design.reason ?? $('reason').value;
    $('org').value = design.org ?? $('org').value;
    $('s1').value = design.signer1 ?? $('s1').value;
    $('r1').value = design.role1 ?? $('r1').value;
    $('s2').value = design.signer2 ?? $('s2').value;
    $('r2').value = design.role2 ?? $('r2').value;

    if (design.date) $('date').value = design.date;
    if (typeof design.idAuto === 'boolean') state.idAuto = design.idAuto;
    if (design.oneId) state.oneId = design.oneId;
    if (design.cid) $('cid').value = design.cid;
    if (state.idAuto) state.oneId = $('cid').value || state.oneId;

    if (design.mode === 'bulk' && Array.isArray(design.names) && design.names.length > 0) {
      state.list = design.names.map((person) => ({
        name: person.name,
        reason: person.reason,
        id: person.id || createCertificateId(),
      }));
      state.idx = Math.min(design.idx || 0, state.list.length - 1);
      $('names').value = state.list.map((person) => person.name).join('\n');
      setMode('bulk');
    } else {
      state.list = [];
      state.idx = 0;
      setMode('one');
    }

    state.logoDataUrl = design.logo || null;
    if (state.logoDataUrl) {
      const image = new Image();
      image.onload = () => {
        state.logo = image;
        $('logo-label').textContent = 'Logo restored from this browser';
        draw();
      };
      image.onerror = () => {
        state.logo = null;
        $('logo-label').textContent = 'Add a logo (optional)';
      };
      image.src = state.logoDataUrl;
    } else {
      state.logo = null;
      $('logo-label').textContent = 'Add a logo (optional)';
    }
  }

  function draw() {
    drawCertificate(ctx, certificateOptions(currentPerson()));

    const count = state.list.length;
    $('count').textContent = count ? `${state.idx + 1} of ${count}` : 'Add some names';
    $('dl-zip').disabled = $('dl-merged').disabled = count === 0;
    $('copy-link').disabled = !currentPerson().name;
    $('prepare-send').disabled = !currentPerson().name;
    scheduleSave();
  }

  async function eachPerson(callback) {
    const list = state.list;
    const previous = state.idx;

    for (let index = 0; index < list.length; index += 1) {
      state.idx = index;
      drawCertificate(ctx, certificateOptions(list[index]));
      await callback(list[index]);
      $('progress').textContent = `Making ${index + 1} of ${list.length}…`;

      if (index % 5 === 4) await new Promise((resolve) => setTimeout(resolve, 0));
    }

    state.idx = previous;
    draw();
  }

  function loadNames() {
    state.list = parseNameLines($('names').value).map((person) => ({
      ...person,
      id: createCertificateId(),
    }));
    state.idx = 0;
    draw();
  }

  function setMode(mode) {
    state.mode = mode;
    $('tab-one').classList.toggle('on', mode === 'one');
    $('tab-bulk').classList.toggle('on', mode === 'bulk');
    $('one').hidden = mode !== 'one';
    $('bulk').hidden = mode !== 'bulk';
    $('one-actions').hidden = mode !== 'one';
    $('bulk-actions').hidden = mode !== 'bulk';
    $('bulk-nav').hidden = mode !== 'bulk';
    state.idx = 0;
    draw();
  }

  for (const [key, template] of Object.entries(TEMPLATES)) {
    const tile = document.createElement('div');
    tile.className = 'tpl' + (key === state.tpl ? ' active' : '');
    tile.dataset.template = key;
    tile.style.background = template.bg;
    tile.style.boxShadow = `inset 0 0 0 4px ${template.bg}, inset 0 0 0 5px ${key === 'minimal' ? '#ddd' : '#b08d4a'}`;
    tile.innerHTML = `<small style="color:${template.ink}">${template.label}</small>`;
    tile.addEventListener('click', () => {
      applyTemplate(key);
      draw();
    });
    $('templates').appendChild(tile);
  }

  COLOURS.forEach((color, index) => {
    const swatch = document.createElement('div');
    swatch.className = 'sw' + (index === 0 ? ' active' : '');
    swatch.style.background = color;
    swatch.addEventListener('click', () => setAccent(color, swatch));
    $('swatches').appendChild(swatch);
  });

  const customColor = document.createElement('input');
  customColor.type = 'color';
  customColor.value = COLOURS[0];
  customColor.addEventListener('input', () => setAccent(customColor.value, null));
  $('swatches').appendChild(customColor);

  $('date').valueAsDate = new Date();
  $('cid').value = state.oneId;

  $('name').addEventListener('input', () => {
    if (state.idAuto) syncOneId();
    draw();
  });

  $('heading').addEventListener('input', () => {
    if (state.idAuto) syncOneId();
    draw();
  });

  $('date').addEventListener('input', () => {
    if (state.idAuto) syncOneId();
    draw();
  });

  $('cid').addEventListener('input', () => {
    state.idAuto = $('cid').value.trim() === '';
    if (state.idAuto) syncOneId();
    draw();
  });

  ['heading', 'presented', 'org', 's1', 'r1', 's2', 'r2'].forEach((id) => {
    $(id).addEventListener('input', draw);
  });

  $('reason').addEventListener('input', draw);

  $('names').addEventListener('input', loadNames);

  $('csv').addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const { people, errors } = parseNameCsv(text);

      if (people.length === 0) {
        $('progress').textContent = errors[0] || 'No names found in that CSV.';
        return;
      }

      state.list = people.map((person) => ({ ...person, id: createCertificateId() }));
      state.idx = 0;
      $('names').value = state.list.map((person) => person.name).join('\n');
      draw();
      $('progress').textContent = `Loaded ${state.list.length} names from ${file.name}.`;
    } catch (error) {
      $('progress').textContent = error.message || 'Could not read that CSV.';
    } finally {
      event.target.value = '';
    }
  });

  $('tab-one').addEventListener('click', () => setMode('one'));
  $('tab-bulk').addEventListener('click', () => setMode('bulk'));

  $('prev').addEventListener('click', () => {
    if (!state.list.length) return;
    state.idx = (state.idx - 1 + state.list.length) % state.list.length;
    draw();
  });

  $('next').addEventListener('click', () => {
    if (!state.list.length) return;
    state.idx = (state.idx + 1) % state.list.length;
    draw();
  });

  $('logo').addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const image = new Image();
      image.onload = () => {
        state.logo = image;
        state.logoDataUrl = dataUrl;
        $('logo-label').textContent = `Logo: ${file.name}`;
        draw();
      };
      image.onerror = () => {
        state.logo = null;
        state.logoDataUrl = null;
        $('logo-label').textContent = 'Add a logo (optional)';
        $('progress').textContent = 'That image could not be loaded.';
      };
      image.src = dataUrl;
    };
    reader.onerror = () => {
      $('progress').textContent = 'That image could not be read.';
    };
    reader.readAsDataURL(file);
  });

  $('dl-pdf').addEventListener('click', () => {
    const person = currentPerson();
    drawCertificate(ctx, certificateOptions(person));
    downloadPdf(canvas, certificateFilename(person.name, person.id, 'pdf'));
  });

  $('dl-png').addEventListener('click', async () => {
    const person = currentPerson();
    drawCertificate(ctx, certificateOptions(person));
    try {
      await downloadPng(canvas, certificateFilename(person.name, person.id, 'png'));
    } catch (error) {
      $('progress').textContent = error.message || 'Could not create the PNG.';
    }
  });

  $('dl-zip').addEventListener('click', async () => {
    if (!state.list.length) return;

    $('dl-zip').disabled = true;
    $('progress').textContent = 'Preparing certificates…';

    try {
      const docs = [];
      await eachPerson((person) => {
        const doc = createPdf();
        addCanvasPage(doc, canvas, true);
        docs.push({
          filename: certificateFilename(person.name, person.id, 'pdf'),
          doc,
        });
      });

      await downloadZip(docs, 'certificates.zip');
      $('progress').textContent = `Done. ${docs.length} certificates.`;
    } catch (error) {
      $('progress').textContent = error.message || 'Could not create the ZIP.';
    } finally {
      $('dl-zip').disabled = false;
    }
  });

  $('dl-merged').addEventListener('click', async () => {
    if (!state.list.length) return;

    $('dl-merged').disabled = true;
    $('progress').textContent = 'Preparing certificates…';

    try {
      const doc = createPdf();
      let first = true;

      await eachPerson(() => {
        addCanvasPage(doc, canvas, first);
        first = false;
      });

      doc.save('certificates.pdf');
      $('progress').textContent = `Done. ${state.list.length} pages.`;
    } catch (error) {
      $('progress').textContent = error.message || 'Could not create the PDF.';
    } finally {
      $('dl-merged').disabled = false;
    }
  });

  $('copy-link').addEventListener('click', async () => {
    const person = currentPerson();
    if (!person.name) return;

    const { logo, ...payload } = certificateOptions(person);
    payload.hasLogo = Boolean(logo);
    $('copy-link').disabled = true;
    $('link-status').textContent = 'Creating verification link…';

    try {
      const url = await createVerificationLink(payload);

      try {
        await navigator.clipboard.writeText(url);
        $('link-status').textContent =
          'Verification link copied. It opens the verification page and checks the certificate locally.';
      } catch {
        window.prompt('Copy this verification link:', url);
      }
    } catch (error) {
      $('link-status').textContent = error.message || 'Could not create the verification link.';
    } finally {
      $('copy-link').disabled = false;
    }
  });

  $('prepare-send').addEventListener('click', () => {
    saveDesign(currentDesign());
    window.location.href = 'send.html';
  });

  const design = loadDesign();
  if (design) applyDesign(design);

  draw();
  prepareFonts().catch(() => {}).finally(draw);
})();