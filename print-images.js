// ── Print images: smaller copies of the art for Save PDF ──
// On screen the art is the full-resolution PNG from psd-import.js. Chrome puts
// PNGs into the PDF losslessly, which is what pushed proofs past the 20 MB
// email limit. Just before printing, each image in #print-pages is swapped
// for a JPEG sized to where it actually prints:
//   • resampled to PRINT_PPI at its printed size (the "Shown at X%" size),
//     never enlarged
//   • the sheen painted in when the page's data-polish is on (on screen it's
//     a CSS overlay, .proof-image__sheen)
//   • transparent areas filled white (the page is white)
// Only the pixels change. The printed size still comes from the --img-w /
// --img-h values fitImages() set in inches, so "Shown at X%" stays exact.
// The on-screen images are untouched.
//
// In Angular: a small service called by the Save PDF handler.

(function () {
  'use strict';

  const PRINT_PPI = 200;       // pixels per printed inch
  const JPEG_QUALITY = 0.85;   // 0–1

  // Same as .proof-image__sheen in bindery-proofing.css: [position, rgba]
  const SHEEN_STOPS = [
    [0, 'rgba(255, 255, 255, 0.14)'],
    [0.4, 'rgba(255, 255, 255, 0)'],
    [0.55, 'rgba(0, 0, 0, 0)'],
    [1, 'rgba(0, 0, 0, 0.14)'],
  ];

  const cache = new Map();     // "url|w×h|polish" → print copy URL, reused between saves

  async function printCopy(url, widthIn, heightIn, polish) {
    const img = new Image();
    img.src = url;
    await img.decode();

    // Scale down to PRINT_PPI at the printed size; never up
    const s = Math.min(1, (widthIn * PRINT_PPI) / img.naturalWidth, (heightIn * PRINT_PPI) / img.naturalHeight);
    const w = Math.max(1, Math.round(img.naturalWidth * s));
    const h = Math.max(1, Math.round(img.naturalHeight * s));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);

    // Sheen, only where the art is
    if (polish) {
      const sheen = ctx.createLinearGradient(0, 0, 0, h);
      SHEEN_STOPS.forEach(([at, color]) => sheen.addColorStop(at, color));
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, w, h);
    }

    // White behind (JPEG has no transparency; the page is white)
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    const jpeg = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
    if (!jpeg) return url;
    return URL.createObjectURL(jpeg);
  }

  // Swap every image inside `container` for its print copy
  async function prepare(container) {
    const imgs = [...container.querySelectorAll('.proof-image__img')];
    await Promise.all(imgs.map(async img => {
      const fig = img.closest('.proof-image');
      const widthIn = parseFloat(fig.style.getPropertyValue('--img-w'));
      const heightIn = parseFloat(fig.style.getPropertyValue('--img-h'));
      const url = img.getAttribute('src');
      if (!url || !widthIn || !heightIn) return;

      const page = img.closest('.proof-page');
      const polish = !page || page.dataset.polish !== 'off';
      const key = url + '|' + widthIn + '×' + heightIn + '|' + polish;
      if (!cache.has(key)) cache.set(key, printCopy(url, widthIn, heightIn, polish).catch(() => url));
      img.src = await cache.get(key);
    }));
  }

  window.PrintImages = { prepare };
})();
