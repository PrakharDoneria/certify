(function (root) {
  const Certify = root.Certify = root.Certify || {};
  const { CANVAS, TEMPLATES } = Certify.config;
  const { fitFont, hexA, prettyDate, wrap } = Certify.format;

  function frame(ctx, key, template, accent, width, height) {
    ctx.fillStyle = template.bg;
    ctx.fillRect(0, 0, width, height);

    if (key === 'classic' || key === 'midnight') {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 10;
      ctx.strokeRect(70, 70, width - 140, height - 140);
      ctx.lineWidth = 3;
      ctx.strokeRect(100, 100, width - 200, height - 200);

      for (const [x, y, sx, sy] of [
        [100, 100, 1, 1],
        [width - 100, 100, -1, 1],
        [100, height - 100, 1, -1],
        [width - 100, height - 100, -1, -1],
      ]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(sx, sy);
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(150, 0);
        ctx.lineTo(0, 150);
        ctx.closePath();
        ctx.globalAlpha = 0.12;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(0, 0, 60, 0, Math.PI / 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = accent;
        ctx.stroke();
        ctx.restore();
      }
    } else if (key === 'minimal') {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 40, height);
      ctx.fillStyle = hexA(accent, 0.06);
      ctx.fillRect(40, 0, width - 40, 260);
    } else if (key === 'bloom') {
      const blob = (x, y, radius, alpha) => {
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, hexA(accent, alpha));
        gradient.addColorStop(1, hexA(accent, 0));
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 7);
        ctx.fill();
      };

      blob(0, 0, 900, 0.35);
      blob(width, height, 1000, 0.3);
      blob(width, 0, 500, 0.15);
      ctx.strokeStyle = hexA(accent, 0.5);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(120, 120, width - 240, height - 240, 60);
      ctx.stroke();
    }
  }

  function emblem(ctx, color) {
    ctx.fillStyle = color;
    ctx.strokeStyle = color;

    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 ? 20 : 46;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius - 8);
    }
    ctx.closePath();
    ctx.fill();

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 86, Math.PI * 0.6, Math.PI * 1.36);
      ctx.stroke();

      for (let k = 0; k < 7; k += 1) {
        const angle = Math.PI * (0.66 + k * 0.105);
        const x = Math.cos(angle) * 86;
        const y = Math.sin(angle) * 86;

        for (const offset of [-1, 1]) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(angle + Math.PI + offset * 0.55);
          ctx.beginPath();
          ctx.ellipse(0, -13, 5.5, 13, 0, 0, 7);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(0, 86, 5, 0, 7);
    ctx.fill();
  }

  function seal(ctx, template, accent, x, y, logo, width, height) {
    const radius = 150;
    ctx.save();
    ctx.translate(x, y);

    for (let i = 0; i < 36; i += 1) {
      ctx.rotate((Math.PI * 2) / 36);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(radius + 18, 0);
      ctx.lineTo(radius - 8, -14);
      ctx.lineTo(radius - 8, 14);
      ctx.fill();
    }

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, 7);
    ctx.fill();
    ctx.strokeStyle = template.bg;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, radius - 22, 0, 7);
    ctx.stroke();

    if (logo) {
      const size = (radius - 40) * 2;
      const scale = Math.min(size / logo.width, size / logo.height);
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, radius - 30, 0, 7);
      ctx.clip();
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.drawImage(
        logo,
        -logo.width * scale / 2,
        -logo.height * scale / 2,
        logo.width * scale,
        logo.height * scale
      );
      ctx.restore();
    } else {
      emblem(ctx, template.bg);
    }

    ctx.restore();
  }

  function signature(ctx, name, role, x, y, template, accent) {
    if (!name) return;

    ctx.textAlign = 'center';
    ctx.fillStyle = template.ink;
    ctx.font = "88px 'Great Vibes'";
    ctx.fillText(name, x, y - 30);

    ctx.strokeStyle = hexA(template.ink, 0.5);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 260, y);
    ctx.lineTo(x + 260, y);
    ctx.stroke();

    ctx.fillStyle = template.ink;
    ctx.font = '600 38px Inter';
    ctx.fillText(name, x, y + 60);

    if (role) {
      ctx.fillStyle = template.soft;
      ctx.font = '400 32px Inter';
      ctx.fillText(role, x, y + 104);
    }
  }

  function drawCertificate(ctx, data) {
    const width = CANVAS.width;
    const height = CANVAS.height;
    const template = TEMPLATES[data.template] || TEMPLATES.classic;
    const accent = data.accent || '#b08d4a';
    const logo = data.logo || null;
    const serifFamily = template.serif ? "'Cormorant Garamond'" : 'Inter';
    const left = data.template === 'minimal';
    const cx = left ? 260 : width / 2;
    const align = left ? 'left' : 'center';
    const maxWidth = left ? width - 560 : width - 700;

    ctx.clearRect(0, 0, width, height);
    frame(ctx, data.template, template, accent, width, height);
    ctx.textAlign = align;

    const org = (data.org || '').trim();
    ctx.fillStyle = accent;
    ctx.font = '600 40px Inter';
    ctx.letterSpacing = '12px';
    ctx.fillText((org || 'CERTIFICATE').toUpperCase(), cx, left ? 170 : 300);
    ctx.letterSpacing = '0px';

    const heading = data.heading || 'Certificate of Achievement';
    ctx.fillStyle = template.ink;
    const headingSize = fitFont(
      heading,
      template.serif ? "'Playfair Display'" : 'Inter',
      700,
      128,
      maxWidth,
      ctx,
      70
    );
    ctx.font = `700 ${headingSize}px ${template.serif ? "'Playfair Display'" : 'Inter'}`;
    ctx.fillText(heading, cx, left ? 420 : 470);

    ctx.fillStyle = template.soft;
    ctx.font = `${template.serif ? 'italic 500' : '400'} 52px ${serifFamily}`;
    ctx.fillText(data.presented || 'This certificate is proudly presented to', cx, left ? 560 : 610);

    const name = data.name || 'Recipient Name';
    ctx.fillStyle = template.ink;
    const nameFamily = left ? 'Inter' : "'Great Vibes'";
    const nameSize = fitFont(
      name,
      nameFamily,
      left ? 700 : 400,
      left ? 190 : 230,
      maxWidth,
      ctx,
      90
    );
    ctx.font = `${left ? 700 : 400} ${nameSize}px ${nameFamily}`;
    ctx.fillText(name, cx, left ? 780 : 850);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (left) {
      ctx.moveTo(cx, 830);
      ctx.lineTo(cx + 700, 830);
    } else {
      ctx.moveTo(width / 2 - 650, 900);
      ctx.lineTo(width / 2 + 650, 900);
    }
    ctx.stroke();

    ctx.fillStyle = template.soft;
    ctx.font = '500 50px ' + serifFamily;
    const reason = data.reason ?? data.defaultReason ?? '';
    const lines = wrap(reason, left ? 1500 : 1600, ctx).slice(0, 4);
    lines.forEach((line, index) => ctx.fillText(line, cx, (left ? 940 : 1000) + index * 70));

    const footerY = height - 330;
    const signer1 = (data.signer1 || '').trim();
    const signer2 = (data.signer2 || '').trim();
    let dateInId = false;

    ctx.textAlign = 'center';

    if (left) {
      signature(ctx, signer1, data.role1, width - 1100, footerY, template, accent);
      signature(ctx, signer2, data.role2, width - 500, footerY, template, accent);
      ctx.textAlign = 'left';
      ctx.fillStyle = template.ink;
      ctx.font = '600 38px Inter';
      ctx.fillText(prettyDate(data.date), cx, footerY + 60);
      ctx.fillStyle = template.soft;
      ctx.font = '400 32px Inter';
      ctx.fillText('Date', cx, footerY + 104);
    } else {
      seal(ctx, template, accent, width / 2, footerY - 10, logo, width, height);

      if (signer2) {
        signature(ctx, signer1, data.role1, 620, footerY, template, accent);
        signature(ctx, signer2, data.role2, width - 620, footerY, template, accent);
        dateInId = true;
      } else {
        const dateX = 620;
        ctx.fillStyle = template.ink;
        ctx.font = '600 40px Inter';
        ctx.fillText(prettyDate(data.date), dateX, footerY + 60);
        ctx.strokeStyle = hexA(template.ink, 0.5);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(dateX - 260, footerY);
        ctx.lineTo(dateX + 260, footerY);
        ctx.stroke();
        ctx.fillStyle = template.soft;
        ctx.font = '400 32px Inter';
        ctx.fillText('Date', dateX, footerY + 104);
        signature(ctx, signer1, data.role1, width - 620, footerY, template, accent);
      }
    }

    if (left && logo) {
      const scale = Math.min(220 / logo.width, 220 / logo.height);
      ctx.drawImage(
        logo,
        width - 200 - logo.width * scale,
        90,
        logo.width * scale,
        logo.height * scale
      );
    }

    const id = data.id || 'CERT-UNKNOWN';
    ctx.textAlign = 'center';
    ctx.fillStyle = hexA(template.soft, 0.8);
    ctx.font = '400 26px Inter';
    ctx.letterSpacing = '3px';
    const prefix = dateInId ? `${prettyDate(data.date).toUpperCase()}  ·  ` : '';
    ctx.fillText(prefix + id, width / 2, height - (data.template === 'minimal' ? 70 : 140));
    ctx.letterSpacing = '0px';
  }

  Certify.renderer = { drawCertificate };
})(window);