// Bundles public/ into src/assets.gen.js so the Worker serves the site itself (no separate asset upload).
import fs from 'node:fs'; import path from 'node:path';
const types = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', mp3: 'audio/mpeg' };
const out = {};
(function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) {
  const p = path.join(d, f.name); if (f.isDirectory()) { walk(p); continue; }
  const ext = f.name.split('.').pop().toLowerCase(); if (!types[ext]) continue;
  out['/' + path.relative('public', p).split(path.sep).join('/')] = { type: types[ext], b64: fs.readFileSync(p).toString('base64') };
} })('public');
fs.writeFileSync('src/assets.gen.js', 'export const BUILD = ' + Date.now() + ';\nexport default ' + JSON.stringify(out) + ';\n');
console.log('bundled', Object.keys(out).length, 'files');
