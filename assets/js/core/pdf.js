(function (root) {
  const Certify = root.Certify = root.Certify || {};

  function assertPdfLibs() {
    if (typeof root.jspdf === 'undefined') {
      throw new Error('The PDF library failed to load. Check your connection and reload the page.');
    }
  }

  function assertZipLibs() {
    if (typeof root.JSZip === 'undefined') {
      throw new Error('The ZIP library failed to load. Check your connection and reload the page.');
    }
  }

  function createPdf() {
    assertPdfLibs();
    return new root.jspdf.jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });
  }

  function addCanvasPage(doc, canvas, first = false) {
    if (!first) doc.addPage();
    doc.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 297, 210, undefined, 'FAST');
  }

  function pdfFromCanvas(canvas) {
    const doc = createPdf();
    addCanvasPage(doc, canvas, true);
    return doc;
  }

  function pdfBase64FromCanvas(canvas) {
    const buffer = pdfFromCanvas(canvas).output('arraybuffer');
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunk = 0x8000;

    for (let index = 0; index < bytes.length; index += chunk) {
      binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
    }

    return btoa(binary);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function downloadPdf(canvas, filename) {
    downloadBlob(pdfFromCanvas(canvas).output('blob'), filename);
  }

  async function downloadPng(canvas, filename) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Could not create the PNG.');
    downloadBlob(blob, filename);
  }

  async function downloadZip(docs, zipName = 'certificates.zip') {
    assertZipLibs();
    const zip = new root.JSZip();

    for (const { filename, doc } of docs) {
      zip.file(filename, doc.output('arraybuffer'));
    }

    downloadBlob(await zip.generateAsync({ type: 'blob' }), zipName);
  }

  function downloadMerged(canvases, filename = 'certificates.pdf') {
    const doc = createPdf();
    canvases.forEach((canvas, index) => addCanvasPage(doc, canvas, index === 0));
    doc.save(filename);
  }

  Certify.pdf = {
    createPdf,
    addCanvasPage,
    pdfFromCanvas,
    pdfBase64FromCanvas,
    downloadBlob,
    downloadPdf,
    downloadPng,
    downloadZip,
    downloadMerged,
  };
})(window);