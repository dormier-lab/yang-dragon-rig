/**
 * node export-psd.mjs layersFolder outfile.psd
 *
 * layersFolder/manifest.json describes straight, 8-bit sRGB RGBA buffers.
 * { "width": 500, "height": 600, "composite": "merged.rgba",
 *   "layers": [{ "name": "Back", "file": "back.rgba", "x": 4, "y": 2,
 *                "width": 300, "height": 500 }] }
 * Layers are in painter's order (bottom first). No packages required.
 */
import { closeSync, existsSync, openSync, readFileSync, realpathSync,
         renameSync, statSync, unlinkSync, writeSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { randomUUID } from 'node:crypto';

const check = (condition, message) => { if (!condition) throw Error(message); };
const ascii = s => Buffer.from(s, 'ascii');
const u16 = n => { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; };
const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
const zeros = n => Buffer.alloc(n);
const pad = (b, multiple) => Buffer.concat([b, zeros((-b.length + multiple * Math.ceil(b.length / multiple)))]);

function resources() {
  const resources = [];
  function add(id, payload) {
    resources.push(ascii('8BIM'), u16(id), zeros(2), u32(payload.length), pad(payload, 2));
  }
  const resolution = Buffer.concat([u32(72 * 65536), u16(1), u16(1)]);
  add(1005, Buffer.concat([resolution, resolution]));
  const profile = [
    join(process.env.SystemRoot || 'C:/Windows', 'System32/spool/drivers/color/sRGB Color Space Profile.icm'),
    '/System/Library/ColorSync/Profiles/sRGB Profile.icc',
    '/usr/share/color/icc/colord/sRGB.icc',
    '/usr/share/color/icc/sRGB.icc'
  ].find(existsSync);
  if (profile) {
    const b = readFileSync(profile);
    if (b.length >= 128 && b.readUInt32BE() === b.length &&
        b.toString('ascii', 36, 40) === 'acsp' && b.toString('ascii', 16, 20) === 'RGB ') add(1039, b);
  }
  return Buffer.concat(resources);
}

// PackBits encodes each row separately. Pack runs of 3+ into repeat packets.
function pack(row, output, start) {
  let x = 0, pos = start;
  while (x < row.length) {
    const stop = Math.min(row.length, x + 128);
    const begin = x;
    if (row[x] === row[x+1] && row[x] === row[x+2]) {
      x += 3;
      while (x < stop && row[x] === row[begin]) x++;
      output[pos++] = 257 - (x - begin);
      output[pos++] = row[begin];
    } else {
      x++;
      while (x < stop && !(row[x] === row[x+1] && row[x] === row[x+2])) x++;
      output[pos++] = x - begin - 1;
      output.set(row.subarray(begin, x), pos);
      pos += x - begin;
    }
  }
  return pos;
}

function encodePlane(rgba, width, height, index) {
  const sizes = Buffer.allocUnsafe(height * 2);
  const data = Buffer.allocUnsafe((width + Math.ceil(width / 128)) * height);
  const row = Buffer.allocUnsafe(width);
  let pos = 0, source = index;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++, source += 4) row[x] = rgba[source];
    const end = pack(row, data, pos);
    sizes.writeUInt16BE(end - pos, 2 * y);
    pos = end;
  }
  return { sizes, data: data.subarray(0, pos) };
}

function loadManifest(folder) {
  const root = realpathSync(folder);
  const m = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8').replace(/^\uFEFF/, ''));
  const dim = n => Number.isInteger(n) && n >= 1 && n <= 30000;
  check(dim(m.width) && dim(m.height), 'PSD v1 canvas dimensions must be in [1,30000]');
  check(Array.isArray(m.layers) && m.layers.length > 0 && m.layers.length <= 32767, 'Invalid layer count');
  const names = new Set();
  function input(file, width, height) {
    const path = realpathSync(resolve(root, file));
    const rel = relative(root, path);
    check(!isAbsolute(rel) && !rel.startsWith('..' + sep), 'Input file outside layersFolder');
    const stat = statSync(path);
    check(stat.isFile() && stat.size === width * height * 4, 'Bad RGBA file size for ' + file);
    return path;
  }
  for (const layer of m.layers) {
    const { name, x, y, width, height } = layer;
    check(typeof name === 'string' && /^[ -~]{1,255}$/.test(name) && !names.has(name), 'Invalid or duplicate layer name: ' + name);
    names.add(name);
    check([x,y].every(Number.isInteger) && x >= 0 && y >= 0 && dim(width) && dim(height) &&
          x + width <= m.width && y + height <= m.height, 'Invalid rectangle for ' + name);
    layer.file = input(layer.file, width, height);
  }
  m.composite = input(m.composite, m.width, m.height);
  return m;
}

function emit(fd, { width, height, layers, composite }) {
  let pos = 0;
  function at(offset, bytes) {
    check(offset + bytes.length < 0x80000000, 'PSD v1 exceeds 2 GiB');
    for (let n = 0; n < bytes.length;) {
      const written = writeSync(fd, bytes, n, bytes.length - n, offset + n);
      check(written > 0, 'Short write');
      n += written;
    }
  }
  function write(...parts) {
    for (const b of parts) { at(pos, b); pos += b.length; }
  }
  function lengthField() {
    const offset = pos;
    write(zeros(4));
    return () => at(offset, u32(pos - offset - 4));
  }

  const res = resources();
  write(ascii('8BPS'), u16(1), zeros(6), u16(4), u32(height), u32(width), u16(8), u16(3),
        u32(0), u32(res.length), res);
  const endSection = lengthField();
  const endLayers = lengthField();
  // A negative layer count marks channel four as merged transparency.
  write(u16(65536 - layers.length));
  const channels = [3,0,1,2];
  const offsets = [];
  for (const [i, layer] of layers.entries()) {
    const { x, y, name, width: w, height: h } = layer;
    write(u32(y), u32(x), u32(y+h), u32(x+w), u16(channels.length));
    offsets.push(pos);
    for (const c of channels) write(u16(c === 3 ? 65535 : c), u32(0));
    write(ascii('8BIMnorm'), Buffer.from([255,0,8,0]));
    const endExtra = lengthField();
    const pascal = pad(Buffer.concat([Buffer.from([name.length]), ascii(name)]), 4);
    write(u32(0), u32(0), pascal, ascii('8BIMlyid'), u32(4), u32(i+1));
    endExtra();
  }
  for (const [i, layer] of layers.entries()) {
    const rgba = readFileSync(layer.file);
    for (const [k, c] of channels.entries()) {
      const { sizes, data } = encodePlane(rgba, layer.width, layer.height, c);
      at(offsets[i] + 6*k + 2, u32(2 + sizes.length + data.length));
      write(u16(1), sizes, data);
    }
  }
  if (pos % 2) write(zeros(1));
  endLayers();
  write(u32(0)); // No global layer mask.
  endSection();

  const rgba = readFileSync(composite);
  // Photoshop's flattened RGB preview uses a white matte. Individual layers
  // above keep their original, unassociated colors, even at soft edges.
  for (let i = 0; i < rgba.length; i += 4) {
    const a = rgba[i+3];
    if (a !== 255) for (let c = i; c < i+3; c++) rgba[c] = 255 - a + Math.round(rgba[c]*a/255);
  }
  write(u16(1));
  const table = pos;
  write(zeros(8*height));
  for (let c = 0; c < 4; c++) {
    const { sizes, data } = encodePlane(rgba, width, height, c);
    at(table + 2*height*c, sizes);
    write(data);
  }
  return pos;
}

const [, , folder, output] = process.argv;
check(folder && output, 'Usage: node export-psd.mjs layersFolder outfile.psd');
const manifest = loadManifest(folder);
const tmp = output + '.' + randomUUID() + '.tmp';
const fd = openSync(tmp, 'wx');
try {
  let size;
  try { size = emit(fd, manifest); }
  finally { closeSync(fd); }
  renameSync(tmp, output);
  console.log(output, manifest.width + 'x' + manifest.height, manifest.layers.length, 'layers,', size, 'bytes');
} catch (error) {
  if (existsSync(tmp)) unlinkSync(tmp);
  throw error;
}
