'use strict';
/* Presenter Christmas village: soft 3D-look SVG (snow-capped houses, pines, baubles, candy canes, reindeer).
   Built once; drawn along the bottom of the presenter screen. Static + very gentle twinkle only (easy on the eyes). */
const SCENE = (() => {
  const r1 = (n) => Math.round(n * 10) / 10;
  const lerp = (a, b, t) => a + (b - a) * t;
  const defs = `<defs>
    <linearGradient id="tg" x1="0" x2="1"><stop offset="0" stop-color="#4d9c7a"/><stop offset="1" stop-color="#1d5844"/></linearGradient>
    <linearGradient id="tg2" x1="0" x2="1"><stop offset="0" stop-color="#6bb08c"/><stop offset="1" stop-color="#2c6e55"/></linearGradient>
    <linearGradient id="sn" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#f3ebd8"/><stop offset="1" stop-color="#d4c8ae"/></linearGradient>
    <linearGradient id="shelf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efe6d2"/><stop offset="1" stop-color="#cfc3a8"/></linearGradient>
    <linearGradient id="wRed" x1="0" x2="1"><stop offset="0" stop-color="#d4574e"/><stop offset="1" stop-color="#8a2a29"/></linearGradient>
    <linearGradient id="wTan" x1="0" x2="1"><stop offset="0" stop-color="#e2b07a"/><stop offset="1" stop-color="#a56f3e"/></linearGradient>
    <linearGradient id="rBrn" x1="0" x2="1"><stop offset="0" stop-color="#9a5532"/><stop offset="1" stop-color="#5e301c"/></linearGradient>
    <linearGradient id="rRed" x1="0" x2="1"><stop offset="0" stop-color="#c4423b"/><stop offset="1" stop-color="#7a2222"/></linearGradient>
    <linearGradient id="rCop" x1="0" x2="1"><stop offset="0" stop-color="#e0875f"/><stop offset="1" stop-color="#a14f33"/></linearGradient>
    <linearGradient id="win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe3a0"/><stop offset="1" stop-color="#f0a24a"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#ffd27a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
    <radialGradient id="bR" cx=".35" cy=".3"><stop offset="0" stop-color="#f08a78"/><stop offset=".55" stop-color="#c4423b"/><stop offset="1" stop-color="#7a2222"/></radialGradient>
    <radialGradient id="bG" cx=".35" cy=".3"><stop offset="0" stop-color="#fbe7a8"/><stop offset=".55" stop-color="#e0b25a"/><stop offset="1" stop-color="#9a6a1f"/></radialGradient>
    <radialGradient id="bC" cx=".35" cy=".3"><stop offset="0" stop-color="#f4b08c"/><stop offset=".55" stop-color="#d9764d"/><stop offset="1" stop-color="#8e4326"/></radialGradient>
    <linearGradient id="deer" x1="0" x2="1"><stop offset="0" stop-color="#b9743f"/><stop offset="1" stop-color="#7a4424"/></linearGradient>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#000" flood-opacity=".4"/></filter>
    <filter id="blur"><feGaussianBlur stdDeviation="4"/></filter>
  </defs>`;

  const ornaments = (list) => list.map(([x, y, r, g]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${g})"/><circle cx="${x - r * .35}" cy="${y - r * .35}" r="${r * .28}" fill="#fff" opacity=".55"/>`).join('');
  const star = (x, y, s, fill = '#f3c969') => {
    const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * .42 : s; pts.push(r1(x + Math.cos(a) * rr) + ',' + r1(y + Math.sin(a) * rr)); }
    return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${fill}" stroke-width="1.5" stroke-linejoin="round"/>`;
  };
  const tree = (x, y, h, w, orn = [], topStar = false, g = 'tg') => {
    let s = `<ellipse cx="${x}" cy="${y + 2}" rx="${w * .5}" ry="6" fill="#000" opacity=".25"/><rect x="${x - w * .06}" y="${y - h * .12}" width="${w * .12}" height="${h * .12}" rx="2" fill="#6b3b1f"/>`;
    for (let i = 0; i < 3; i++) {
      const ay = y - h + i * .26 * h, by = i === 2 ? y - h * .1 : ay + .44 * h, hw = w * [.3, .42, .5][i];
      s += `<polygon points="${x},${r1(ay)} ${r1(x - hw)},${r1(by)} ${r1(x + hw)},${r1(by)}" fill="url(#${g})" stroke="#2a6a51" stroke-width="3" stroke-linejoin="round"/>`;
      const sy = ay + (by - ay) * .5, sw = hw * .5;
      s += `<polygon points="${x},${r1(ay)} ${r1(x - sw)},${r1(sy)} ${r1(x - sw * .4)},${r1(sy - 3)} ${r1(x)},${r1(sy + 5)} ${r1(x + sw * .4)},${r1(sy - 3)} ${r1(x + sw)},${r1(sy)}" fill="url(#sn)" stroke="#e6dcc4" stroke-width="2.5" stroke-linejoin="round"/>`;
    }
    return s + ornaments(orn.map(([dx, dy, r, c]) => [x + dx * w, y - dy * h, r, c])) + (topStar ? star(x, y - h - 4, 9) : '');
  };
  const windowAt = (x, y, w, h) => `<circle class="glow" cx="${x + w / 2}" cy="${y + h / 2}" r="${Math.max(w, h) * 1.25}" fill="url(#glow)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="url(#win)" stroke="#6b3b1f" stroke-width="2.5"/><path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="#6b3b1f" stroke-width="2"/>`;
  const house = (x, y, w, h, roofH, wall, roof, o = {}) => {
    const cx = x + w / 2, ey = y - h, top = ey - roofH, ov = 10;
    let s = `<ellipse cx="${cx}" cy="${y + 2}" rx="${w * .62}" ry="7" fill="#000" opacity=".28"/>`;
    s += `<rect x="${x}" y="${ey}" width="${w}" height="${h}" fill="url(#${wall})"/><rect x="${cx}" y="${ey}" width="${w / 2}" height="${h}" fill="#000" opacity=".1"/>`;
    const n = o.win || 3, ww = Math.min(26, w / (n + 1.6)), wh = h * .42;
    for (let i = 0; i < n; i++) { const wx = x + (w - n * ww) / (n + 1) * (i + 1) + ww * i; s += windowAt(r1(wx), r1(ey + h * .18), r1(ww), r1(wh)); }
    if (o.door) s += `<path d="M${cx - 13} ${y}v-${h * .42}a13 13 0 0 1 26 0v${h * .42}z" fill="url(#win)" stroke="#6b3b1f" stroke-width="2.5"/>` + (o.wreath ? `<circle cx="${cx}" cy="${y - h * .5}" r="8" fill="none" stroke="#2c6e55" stroke-width="4"/><circle cx="${cx + 5}" cy="${y - h * .5 + 6}" r="2.5" fill="#c4423b"/>` : '');
    s += `<polygon points="${x - ov},${ey} ${cx},${top} ${x + w + ov},${ey}" fill="url(#${roof})" stroke="#4a2414" stroke-width="2" stroke-linejoin="round"/>`;
    const t = .7, plx = lerp(cx, x - ov, t), ply = lerp(top, ey, t), prx = lerp(cx, x + w + ov, t);
    let d = `M${cx} ${top - 5}L${r1(plx)} ${r1(ply)}`; const nb = 6;
    for (let i = 0; i < nb; i++) { const x1 = lerp(plx, prx, (i + 1) / nb), xm = lerp(plx, prx, (i + .5) / nb); d += `Q${r1(xm)} ${r1(ply + (i % 2 ? 16 : 22))} ${r1(x1)} ${r1(ply)}`; }
    s += `<path d="${d}Z" fill="url(#sn)" stroke="#efe6d2" stroke-width="6" stroke-linejoin="round"/>`;
    if (!o.noChimney) { const chx = cx + w * .2; s += `<rect x="${r1(chx)}" y="${r1(top + roofH * .28)}" width="16" height="30" fill="url(#rRed)"/><rect x="${r1(chx - 3)}" y="${r1(top + roofH * .28 - 5)}" width="22" height="9" rx="4" fill="url(#sn)"/>`; }
    return s;
  };
  const tower = (x, y, w, h, roofH) => {
    const cx = x + w / 2, ey = y - h, top = ey - roofH;
    let s = `<ellipse cx="${cx}" cy="${y + 2}" rx="${w * .75}" ry="7" fill="#000" opacity=".28"/><rect x="${x}" y="${ey}" width="${w}" height="${h}" fill="url(#wTan)"/><rect x="${cx}" y="${ey}" width="${w / 2}" height="${h}" fill="#000" opacity=".1"/>`;
    s += windowAt(cx - 10, ey + 16, 20, 30) + windowAt(cx - 10, ey + 62, 20, 28);
    s += `<polygon points="${x - 8},${ey} ${cx},${top} ${x + w + 8},${ey}" fill="url(#rCop)" stroke="#6b2f1b" stroke-width="2" stroke-linejoin="round"/>`;
    s += `<path d="M${cx} ${top - 5}L${r1(lerp(cx, x - 8, .5))} ${r1(lerp(top, ey, .5))}Q${cx - 8} ${r1(lerp(top, ey, .5) + 16)} ${cx} ${r1(lerp(top, ey, .5) + 8)}Q${cx + 8} ${r1(lerp(top, ey, .5) + 16)} ${r1(lerp(cx, x + w + 8, .5))} ${r1(lerp(top, ey, .5))}Z" fill="url(#sn)" stroke="#efe6d2" stroke-width="5" stroke-linejoin="round"/>`;
    return s + star(cx, top - 10, 8);
  };
  const bauble = (x, y, r, g, hang = 0) => (hang ? `<line x1="${x}" y1="${y - r - hang}" x2="${x}" y2="${y - r}" stroke="#e0b25a" stroke-width="1.5" opacity=".6"/>` : '') + `<rect x="${x - r * .28}" y="${y - r - 4}" width="${r * .56}" height="6" rx="2" fill="#e0b25a"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${g})" filter="url(#soft)"/><ellipse cx="${x - r * .35}" cy="${y - r * .4}" rx="${r * .22}" ry="${r * .14}" fill="#fff" opacity=".6"/>`;
  const cane = (x, y, h) => `<g transform="translate(${x} ${y})"><path d="M0 0V-${h}a11 11 0 0 1 22 0" fill="none" stroke="#f3ebd8" stroke-width="8" stroke-linecap="round"/><path d="M0 0V-${h}a11 11 0 0 1 22 0" fill="none" stroke="#c4423b" stroke-width="8" stroke-linecap="round" stroke-dasharray="6 7"/></g>`;
  const gift = (x, y, w, h, c) => `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" rx="3" fill="${c}" stroke="#00000033"/><rect x="${x + w / 2 - 3}" y="${y - h}" width="6" height="${h}" fill="#f3d58b"/><rect x="${x}" y="${y - h / 2 - 3}" width="${w}" height="6" fill="#f3d58b"/><path d="M${x + w / 2} ${y - h}q-9 -9 -12 -2q4 6 12 2q8 4 12 -2q-3 -7 -12 2z" fill="#f3d58b"/>`;
  const flake = (x, y, s) => `<g class="tw" transform="translate(${x} ${y})" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" opacity=".55">${[0, 60, 120].map((a) => `<line x1="${-s}" y1="0" x2="${s}" y2="0" transform="rotate(${a})"/>`).join('')}</g>`;
  const deer = (x, y) => `<g transform="translate(${x} ${y}) scale(.9)"><ellipse cx="0" cy="3" rx="34" ry="5" fill="#000" opacity=".25"/>
    <path d="M-22 -26q-4 -2 -3 -9" stroke="#7a4424" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${[-18, -9, 12, 21].map((lx) => `<rect x="${lx - 2.5}" y="-22" width="5" height="22" rx="2.5" fill="#7a4424"/>`).join('')}
    <ellipse cx="0" cy="-30" rx="27" ry="14" fill="url(#deer)"/><rect x="-14" y="-40" width="28" height="12" rx="5" fill="#c4423b" opacity=".9"/>
    <path d="M18 -36L30 -58" stroke="#8a4f2b" stroke-width="9" stroke-linecap="round"/><ellipse cx="34" cy="-62" rx="10" ry="8" fill="url(#deer)"/><circle cx="43" cy="-60" r="3" fill="#c4423b"/>
    <path d="M30 -68q-4 -14 -14 -18M30 -68q4 -14 14 -20M24 -78q-8 -2 -10 -8M38 -80q6 -2 10 -8" stroke="#e8d3a8" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>`;

  // ground: soft cream snow shelf with scalloped lower edge
  let sc = ''; for (let i = 0; i < 25; i++) sc += 'a28 28 0 0 1 -56 0';
  const shelf = `<g filter="url(#soft)"><path d="M0 232H1400V256${sc.replace(/a28 28 0 0 1 -56 0/g, 'a28 28 0 0 1 -56 0')}Z" fill="url(#shelf)"/></g>`;

  const sky = bauble(150, 92, 15, 'bR', 38) + bauble(1215, 70, 13, 'bG', 30) + bauble(705, 44, 9, 'bC', 18) + bauble(1010, 96, 11, 'bR', 22) + bauble(430, 100, 10, 'bG', 26)
    + `<g class="tw">${star(560, 70, 7, '#f3d58b')}${star(850, 40, 6, '#f3d58b')}${star(1100, 40, 5, '#f3d58b')}${star(60, 60, 5, '#f3d58b')}</g>` + flake(330, 55, 11) + flake(1320, 110, 9) + flake(780, 90, 8);

  const back = tree(50, 232, 150, 84, [[-.1, .55, 4, 'bR'], [.12, .3, 4, 'bG'], [0, .75, 3.5, 'bC']]) + tree(128, 232, 100, 58, [], false, 'tg2') + tree(205, 232, 128, 70, [[.1, .5, 4, 'bR'], [-.12, .3, 4, 'bG']], true)
    + house(270, 232, 140, 70, 62, 'wRed', 'rBrn', { win: 3, door: true, wreath: true })
    + house(450, 232, 84, 46, 42, 'wTan', 'rRed', { win: 2, noChimney: true })
    + tree(565, 232, 110, 62, [[.1, .45, 4, 'bR']], false, 'tg2') + tree(612, 232, 82, 48, [], false, 'tg2')
    + house(655, 232, 200, 92, 84, 'wRed', 'rRed', { win: 4, door: true, wreath: true })
    + tower(890, 232, 72, 112, 96)
    + house(990, 232, 132, 64, 56, 'wTan', 'rBrn', { win: 3, door: true })
    + tree(1150, 232, 130, 72, [[-.1, .5, 4, 'bG'], [.12, .3, 4, 'bR']]) + tree(1215, 232, 96, 54, [], false, 'tg2') + tree(1290, 232, 150, 82, [[-.1, .55, 4, 'bR'], [.1, .35, 4, 'bC'], [0, .72, 3.5, 'bG']], true) + tree(1360, 232, 104, 58, [], false, 'tg2');
  const front = deer(572, 244) + cane(246, 240, 40) + cane(1128, 240, 44) + gift(530, 242, 26, 22, '#c4423b') + gift(556, 242, 20, 15, '#2e7d5f') + gift(862, 242, 24, 20, '#2e7d5f') + gift(1124, 242, 18, 14, '#c4423b');

  return `<svg class="pz-svg" viewBox="0 0 1400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${defs}${sky}${shelf}${back}${front}</svg>`;
})();
