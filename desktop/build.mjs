// Install dependencies from ../package.json first, then run node desktop/build.mjs.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, writeFileSync, readdirSync, unlinkSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { initializeCanvas, readPsd } from 'ag-psd';
import { parts, svg, pose } from './rig.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = 'Yang-Desktop.psd';
const width = 1600, height = 1800;
const still = pose(0, 0, 0, 'still');
const tmp = mkdtempSync(join(root, '.yang-'));
const merged = Buffer.alloc(width * height * 4);

function render(name, scale = 1) {
  const image = new Resvg(svg(still, name), {
    fitTo: { mode: 'width', value: width * scale },
    font: { loadSystemFonts: false }
  }).render();
  assert.equal(image.width, width * scale);
  assert.equal(image.height, height * scale);
  return image;
}

// resvg-js 2.6.2 returns premultiplied RGBA. Keep that representation while
// compositing and only convert to straight alpha when writing the PSD inputs.
function straight(rgba) {
  for (let i = 0; i < rgba.length; i += 4) {
    const a = rgba[i+3];
    if (a && a < 255) {
      for (let c = i; c < i+3; c++) rgba[c] = Math.min(255, Math.round(rgba[c] * 255 / a));
    }
  }
  return rgba;
}

function layer({name, group}, index) {
  const pixels = render(name).pixels;
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      const a = pixels[i+3];
      if (!a) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      bottom = y;
      for (let c = i; c < i+4; c++) {
        merged[c] = pixels[c] + Math.round(merged[c] * (255 - a) / 255);
      }
    }
  }
  assert(right >= left, 'Layer has no visible pixels in the still pose: ' + name);
  const w = right - left + 1, h = bottom - top + 1;
  const crop = Buffer.allocUnsafe(w * h * 4);
  for (let y = 0; y < h; y++) {
    const from = 4 * ((y + top) * width + left);
    pixels.copy(crop, y * w * 4, from, from + w * 4);
  }
  const file = index + '.rgba';
  writeFileSync(join(tmp, file), straight(crop));
  return { name, group, file, x: left, y: top, width: w, height: h };
}

function verify(layers) {
  // ag-psd can return pixels directly, without a platform Canvas dependency.
  initializeCanvas(() => { throw Error('Unexpected Canvas request'); },
    (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }));
  const psd = readPsd(readFileSync(join(tmp, output)), { useImageData: true, strict: true });
  assert.deepEqual([psd.width, psd.height, psd.bitsPerChannel, psd.colorMode, psd.channels],
                   [width, height, 8, 3, 4]);
  assert.equal(psd.children.length, layers.length);
  for (const [i, layer] of layers.entries()) {
    const {name, x, y, width: w, height: h, file} = layer;
    const child = psd.children[i];
    assert.deepEqual([child.name, child.left, child.top, child.right, child.bottom],
                     [name, x, y, x + w, y + h]);
    assert(child.blendMode === 'normal' && child.opacity === 1 && !child.hidden, name);
    assert(readFileSync(join(tmp, file)).equals(Buffer.from(child.imageData.data)),
           'PSD layer pixel mismatch: ' + name);
  }
  // The merged preview has a white matte in the PSD. Compare in premultiplied
  // space to ignore the undefined color of transparent pixels.
  const preview = psd.imageData.data;
  assert.equal(preview.length, merged.length);
  for (let i = 0; i < preview.length; i += 4) {
    const a = merged[i+3];
    if (preview[i+3] !== a) throw Error('PSD preview alpha mismatch at pixel ' + i/4);
    for (let c = i; c < i+3; c++) {
      if (Math.round(preview[c] * a / 255) !== Math.round(merged[c] * a / 255))
        throw Error('PSD preview color mismatch at pixel ' + i/4);
    }
  }
  console.log('Verified PSD canvas, stack order, bounds, layer RGBA and merged preview.');
}

try {
  assert(parts.length && new Set(parts.map(p => p.name)).size === parts.length, 'Invalid layer list');
  const layers = parts.map(layer);
  const whole = render().pixels;
  let diff = 0;
  for (let i = 0; i < merged.length; i++) diff += Math.abs(whole[i] - merged[i]);
  const mae = diff / merged.length;
  console.log('Full SVG vs. reassembled layers, mean absolute channel error out of 255:', mae.toFixed(5));
  assert(mae < 0.5, 'Check for missing, incorrectly clipped, or misordered artwork');
  const composite = 'merged.rgba';
  writeFileSync(join(tmp, composite), straight(merged));
  writeFileSync(join(tmp, 'manifest.json'), JSON.stringify({ width, height, layers, composite }));
  execFileSync(process.execPath, [join(root, '..', 'export-psd.mjs'), tmp, join(tmp, output)], {stdio: 'inherit'});
  verify(layers);
  writeFileSync(join(tmp, 'portrait.png'), render(undefined, 0.5).asPng());
  const inventory = { width, height, order: 'bottom-to-top', origin: 'top-left',
    layers: layers.map(({file, ...part}) => part) };
  writeFileSync(join(tmp, 'parts.json'), JSON.stringify(inventory, null, 2) + '\n');
  for (const file of [output, 'parts.json', 'portrait.png']) {
    const bytes = readFileSync(join(tmp, file)), target = join(root, file);
    if (!existsSync(target) || !bytes.equals(readFileSync(target))) writeFileSync(target, bytes);
  }
} finally {
  for (const file of readdirSync(tmp)) unlinkSync(join(tmp, file));
  rmdirSync(tmp);
}
