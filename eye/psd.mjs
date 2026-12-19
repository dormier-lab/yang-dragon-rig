// Synchronous, headless PSD I/O. The input is bottom-to-top straight sRGB RGBA.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { initializeCanvas, readPsd, writePsdBuffer } from 'ag-psd';

initializeCanvas(
  () => { throw Error('Use imageData for headless PSD I/O'); },
  (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) })
);

function resources() {
  const file = [
    join(process.env.SystemRoot || 'C:/Windows', 'System32/spool/drivers/color/sRGB Color Space Profile.icm'),
    '/System/Library/ColorSync/Profiles/sRGB Profile.icc',
    '/usr/share/color/icc/colord/sRGB.icc',
    '/usr/share/color/icc/sRGB.icc'
  ].find(existsSync);
  const profile = file && readFileSync(file);
  const valid = profile && profile.length >= 128 && profile.readUInt32BE() === profile.length &&
    profile.toString('ascii', 36, 40) === 'acsp' && profile.toString('ascii', 16, 20) === 'RGB ';
  return {
    ...(valid ? { iccProfile: profile } : {}),
    resolutionInfo: {
      horizontalResolution: 72, horizontalResolutionUnit: 'PPI', widthUnit: 'Inches',
      verticalResolution: 72, verticalResolutionUnit: 'PPI', heightUnit: 'Inches'
    }
  };
}

function crop({ name, rgba, hidden = false }, id, w, h) {
  assert(typeof name === 'string' && name.trim() && !name.includes('\0'), 'Invalid layer name');
  assert.equal(typeof hidden, 'boolean', 'Invalid visibility for ' + name);
  assert((rgba instanceof Uint8ClampedArray || rgba instanceof Uint8Array) &&
    rgba.length === 4*w*h, 'Expected full-canvas RGBA bytes for ' + name);
  let left = w, top = h, right = 0, bottom = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0, p = 4*y*w+3; x < w; x++, p += 4) {
      if (!rgba[p]) continue;
      left = Math.min(left, x);
      right = Math.max(right, x+1);
      top = Math.min(top, y);
      bottom = y+1;
    }
  }
  // Preserve a completely empty layer as an editable transparent pixel.
  if (!right) { left = top = 0; right = bottom = 1; }
  const width = right-left, height = bottom-top;
  const data = new Uint8ClampedArray(4*width*height);
  for (let y = 0; y < height; y++) {
    const p = 4*((top+y)*w+left);
    data.set(rgba.subarray(p, p+4*width), 4*y*width);
  }
  return { name, id, left, top, right, bottom, hidden, opacity: 1, blendMode: 'normal',
    imageData: { data, width, height } };
}

// Keep just one row of premultiplied accumulators. Quantize once, after all
// visible layers have contributed. The source and exported pixels stay straight.
function composite(width, height, children) {
  const data = new Uint8ClampedArray(4*width*height);
  const row = new Float64Array(4*width);
  const visible = children.filter(l => !l.hidden);
  for (let y = 0; y < height; y++) {
    row.fill(0);
    for (const { top, bottom, left, right, imageData } of visible) {
      if (y < top || y >= bottom) continue;
      const src = imageData.data;
      for (let i = 4*left, j = 4*(y-top)*imageData.width; i < 4*right; i += 4, j += 4) {
        const a = src[j+3]/255;
        if (!a) continue;
        for (let c = 0; c < 3; c++) row[i+c] = src[j+c]*a + row[i+c]*(1-a);
        row[i+3] = a + row[i+3]*(1-a);
      }
    }
    for (let i = 0, p = 4*y*width; i < row.length; i += 4, p += 4) {
      const a = row[i+3];
      if (!a) continue;
      for (let c = 0; c < 3; c++) data[p+c] = Math.round(row[i+c]/a);
      data[p+3] = Math.round(255*a);
    }
  }
  return { width, height, data };
}

function verify(file, original) {
  const doc = readPsd(readFileSync(file), { useImageData: true, throwForMissingFeatures: true });
  assert.deepEqual([doc.width, doc.height, doc.colorMode, doc.bitsPerChannel, doc.children.length],
    [original.width, original.height, 3, 8, original.children.length]);
  for (const [i, layer] of doc.children.entries()) {
    const expected = original.children[i];
    const signature = l => [l.id, l.name, !!l.hidden, l.opacity, l.blendMode,
      l.left, l.top, l.right, l.bottom, l.imageData.width, l.imageData.height];
    assert.deepEqual(signature(layer), signature(expected), 'Layer mismatch at index ' + i);
    const pixels = l => Buffer.from(l.imageData.data.buffer, l.imageData.data.byteOffset, l.imageData.data.byteLength);
    assert(pixels(layer).equals(pixels(expected)), 'RGBA mismatch in ' + layer.name);
  }
  const merged = doc.imageData.data, src = original.imageData.data;
  assert.equal(merged.length, src.length);
  for (let p = 0; p < src.length; p += 4) {
    const a = src[p+3];
    if (merged[p+3] !== a) throw Error('Composite alpha mismatch at pixel ' + p/4);
    // The white-matted PSD preview rounds RGB in premultiplied space.
    // Editable layer pixels and both alpha representations are checked exactly.
    const limit = a === 255 ? 0 : 1.5;
    for (let k = p; k < p+3; k++) {
      if (Math.abs(merged[k]-src[k])*a/255 > limit) throw Error('Preview color mismatch at pixel ' + p/4);
    }
  }
}

/** Write and reread an editable RGB/8 PSD before replacing the target file. */
export function writeEyePSD(file, width, height, layers) {
  assert([width, height].every(v => Number.isInteger(v) && v > 0 && v <= 30000), 'Invalid PSD dimensions');
  assert(Array.isArray(layers) && layers.length > 0 && layers.length <= 32767, 'Invalid PSD layer count');
  const children = layers.map((l, i) => crop(l, i+1, width, height));
  const imageData = composite(width, height, children);
  const doc = { width, height, bitsPerChannel: 8, colorMode: 3, children, imageData, imageResources: resources() };
  const buffer = writePsdBuffer(doc, { noBackground: true, trimImageData: false, compress: false });
  const tmp = file + '.' + randomUUID() + '.tmp';
  writeFileSync(tmp, buffer, { flag: 'wx' });
  try {
    verify(tmp, doc);
    renameSync(tmp, file);
  } finally {
    if (existsSync(tmp)) unlinkSync(tmp);
  }
  return { width, height, layers: children.length, hidden: children.filter(l => l.hidden).length,
    bytes: buffer.length, verified: true };
}
