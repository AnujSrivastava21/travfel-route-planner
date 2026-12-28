/**
 * Turns an on-screen element (the View Itinerary card) into a PNG, so the download and share picture
 * looks exactly like the screen. The element's computed styles are copied onto a copy of it, which is
 * drawn into an SVG <foreignObject> and then onto a canvas.
 * Returns a Promise<Blob>.
 */
function copyStyles(src, dst) {
  const cs = getComputedStyle(src);
  let css = '';
  for (const prop of cs) css += `${prop}:${cs.getPropertyValue(prop)};`;
  dst.setAttribute('style', css);
  Array.from(src.children).forEach((child, i) => {
    if (dst.children[i]) copyStyles(child, dst.children[i]);
  });
}

export async function elementToPng(el, { scale = 2, pad = 24, bg = '#eef1f6' } = {}) {
  if (!el) throw new Error('Nothing to draw');
  const rect = el.getBoundingClientRect();
  const w = Math.ceil(rect.width);
  const h = Math.ceil(rect.height);
  const W = w + pad * 2;
  const H = h + pad * 2;

  const clone = el.cloneNode(true);
  copyStyles(el, clone);
  // The copy shows the whole card: no scrolling, no outside margin, and the same width as on screen.
  clone.style.margin = '0';
  clone.style.maxHeight = 'none';
  clone.style.overflow = 'hidden'; // for the round corners
  clone.style.position = 'static';
  clone.style.width = `${w}px`;
  clone.style.boxSizing = 'border-box';

  const xhtml = new XMLSerializer().serializeToString(clone);
  const font = getComputedStyle(el).fontFamily.replaceAll('"', "'"); // a " would end the style text too early
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">` +
    `<foreignObject x="0" y="0" width="${W}" height="${H}">` +
    `<div xmlns="http://www.w3.org/1999/xhtml" style="width:${W}px;height:${H}px;padding:${pad}px;box-sizing:border-box;background:${bg};font-family:${font};">` +
    xhtml +
    `</div></foreignObject></svg>`;

  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  if (clone.querySelector('img')) await new Promise((next) => setTimeout(next, 120)); // Safari is not done with pictures inside a picture

  const canvas = document.createElement('canvas');
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.drawImage(img, 0, 0, W, H);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not make the image'))), 'image/png');
  });
}
