// Presenter Christmas village: a real 3D (three.js) claymation-style scene.
// Build: npm run build:village  ->  public/village.js (minified, committed). Exposes window.VILLAGE = { canvas }.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const C = { snow: 0xf3ead6, red: 0xc4423b, redD: 0x962e2c, tan: 0xe3b27c, brown: 0x8a4e30, copper: 0xd6794f, green: 0x3f8f6e, greenD: 0x2a6a51, gold: 0xe0b25a, win: 0xffb94d, wood: 0x5b3320, deer: 0xb5733f, cream: 0xf6efe0 };
const clay = (c, r = 0.85) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 });
const glass = new T.MeshStandardMaterial({ color: 0x3a2412, emissive: C.win, emissiveIntensity: 1.25, roughness: 0.6 });
const snowM = new T.MeshStandardMaterial({ color: C.snow, roughness: 0.95, emissive: 0xefe2c4, emissiveIntensity: 0.22 });

function glow(x, y, z, s) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,200,110,.75)'); gr.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.5 }));
  sp.position.set(x, y, z); sp.scale.set(s, s, 1); return sp;
}
function windowMesh(w, h) {
  const g = new T.Group();
  const f = new T.Mesh(new RoundedBoxGeometry(w + 0.14, h + 0.14, 0.08, 2, 0.03), clay(C.wood)); g.add(f);
  const p = new T.Mesh(new T.PlaneGeometry(w, h), glass); p.position.z = 0.045; g.add(p);
  const b1 = new T.Mesh(new T.BoxGeometry(0.05, h, 0.03), clay(C.wood)); b1.position.z = 0.06; g.add(b1);
  const b2 = new T.Mesh(new T.BoxGeometry(w, 0.05, 0.03), clay(C.wood)); b2.position.z = 0.06; g.add(b2);
  return g;
}
function house({ w = 3, h = 1.8, d = 2.2, rh = 1.6, wall = C.red, roof = C.brown, wins = 3, door = true, wreath = false, chimney = true }) {
  const g = new T.Group();
  const body = new T.Mesh(new RoundedBoxGeometry(w, h, d, 4, 0.1), clay(wall)); body.position.y = h / 2; g.add(body);
  const ov = 0.22, tri = new T.Shape(); tri.moveTo(-w / 2 - ov, 0); tri.lineTo(0, rh); tri.lineTo(w / 2 + ov, 0); tri.closePath();
  const rg = new T.ExtrudeGeometry(tri, { depth: d + 0.3, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3 });
  const rf = new T.Mesh(rg, clay(roof)); rf.position.set(0, h, -(d + 0.3) / 2); g.add(rf);
  // plump snow on the roof: a slightly larger shape with a wavy lower edge
  const hw = w / 2 + ov + 0.16, ap = rh + 0.2, s = 0.78, sn = new T.Shape(); const ly = ap * (1 - s);
  sn.moveTo(0, ap); sn.lineTo(-hw * s, ly);
  const nb = 6; for (let i = 0; i < nb; i++) { const x1 = -hw * s + (2 * hw * s) * (i + 1) / nb, xm = -hw * s + (2 * hw * s) * (i + 0.5) / nb; sn.quadraticCurveTo(xm, ly - (i % 2 ? 0.2 : 0.34), x1, ly); }
  sn.closePath();
  const sg = new T.ExtrudeGeometry(sn, { depth: d + 0.5, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 4, curveSegments: 10 });
  const sm = new T.Mesh(sg, snowM); sm.position.set(0, h - 0.04, -(d + 0.5) / 2); g.add(sm);
  if (chimney) {
    const ch = new T.Mesh(new RoundedBoxGeometry(0.42, 0.9, 0.42, 2, 0.04), clay(C.redD)); ch.position.set(w * 0.22, h + rh * 0.55, -d * 0.12); g.add(ch);
    const cs = new T.Mesh(new RoundedBoxGeometry(0.56, 0.16, 0.56, 3, 0.07), snowM); cs.position.set(w * 0.22, h + rh * 0.55 + 0.5, -d * 0.12); g.add(cs);
  }
  const ww = Math.min(0.55, w / (wins + 1.8)), wh = h * 0.42;
  for (let i = 0; i < wins; i++) {
    const x = -w / 2 + (w / (wins + 1)) * (i + 1), wm = windowMesh(ww, wh); wm.position.set(x, h * 0.62, d / 2 + 0.01); g.add(wm);
    g.add(glow(x, h * 0.62, d / 2 + 0.3, ww * 3));
  }
  if (door) {
    const sh = new T.Shape(); const dw = 0.5, dh = h * 0.55; sh.moveTo(-dw / 2, 0); sh.lineTo(-dw / 2, dh - dw / 2); sh.absarc(0, dh - dw / 2, dw / 2, Math.PI, 0, true); sh.lineTo(dw / 2, 0); sh.closePath();
    const dm = new T.Mesh(new T.ShapeGeometry(sh), glass); dm.position.set(0, 0.02, d / 2 + 0.03); g.add(dm);
    const df = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }), clay(C.wood)); df.scale.set(1.18, 1.05, 1); df.position.set(0, 0, d / 2 + 0.005); g.add(df);
    if (wreath) { const wr = new T.Mesh(new T.TorusGeometry(0.2, 0.06, 8, 20), clay(C.greenD)); wr.position.set(0, h * 0.62, d / 2 + 0.1); g.add(wr); const bw = new T.Mesh(new T.SphereGeometry(0.06, 10, 10), clay(C.red)); bw.position.set(0.12, h * 0.62 - 0.17, d / 2 + 0.15); g.add(bw); }
  }
  g.userData.top = h + rh; return g;
}
function tower() {
  const g = new T.Group(); const w = 1.35, h = 2.7, rh = 2.5;
  const b = new T.Mesh(new RoundedBoxGeometry(w, h, w, 4, 0.1), clay(C.tan)); b.position.y = h / 2; g.add(b);
  const cone = new T.Mesh(new T.ConeGeometry(w * 0.82, rh, 4, 1), clay(C.copper)); cone.rotation.y = Math.PI / 4; cone.position.y = h + rh / 2; cone.scale.set(1, 1, 1); g.add(cone);
  const cap = new T.Mesh(new T.ConeGeometry(w * 0.52, rh * 0.62, 4, 1), snowM); cap.rotation.y = Math.PI / 4; cap.position.y = h + rh - rh * 0.31 + 0.08; g.add(cap);
  const brim = new T.Mesh(new T.TorusGeometry(w * 0.56, 0.1, 8, 24), snowM); brim.rotation.x = Math.PI / 2; brim.position.y = h + rh * 0.38; brim.scale.set(1, 1, 1); g.add(brim);
  for (const y of [h * 0.7, h * 0.32]) { const wm = windowMesh(0.4, 0.6); wm.position.set(0, y, w / 2 + 0.01); g.add(wm); g.add(glow(0, y, w / 2 + 0.3, 1.4)); }
  const st = new T.Mesh(new T.OctahedronGeometry(0.2), new T.MeshStandardMaterial({ color: C.gold, emissive: C.gold, emissiveIntensity: 0.5, roughness: 0.4 })); st.position.y = h + rh + 0.2; g.add(st);
  return g;
}
function tree(h = 2.6, r = 0.9, orn = true, star = false, col = C.green) {
  const g = new T.Group(); const tk = new T.Mesh(new T.CylinderGeometry(r * 0.12, r * 0.16, h * 0.18, 8), clay(C.wood)); tk.position.y = h * 0.09; g.add(tk);
  const m = clay(col, 0.9); const ch = h * 0.42;
  for (let i = 0; i < 3; i++) {
    const rr = r * (1 - i * 0.24), by = h * 0.12 + i * h * 0.27;
    const c = new T.Mesh(new T.ConeGeometry(rr, ch, 14, 1), m); c.position.y = by + ch / 2; g.add(c);
    const cp = new T.Mesh(new T.ConeGeometry(rr * 0.66, ch * 0.5, 14, 1), snowM); cp.position.y = by + ch - ch * 0.25 + 0.015; g.add(cp);
    if (orn) for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + i, o = new T.Mesh(new T.SphereGeometry(0.07, 10, 10), clay([C.red, C.gold, C.copper][(i + k) % 3], 0.4)); o.position.set(Math.cos(a) * rr * 0.62, by + ch * 0.28, Math.sin(a) * rr * 0.62); g.add(o); }
  }
  if (star) { const st = new T.Mesh(new T.OctahedronGeometry(0.17), new T.MeshStandardMaterial({ color: C.gold, emissive: C.gold, emissiveIntensity: 0.6, roughness: 0.4 })); st.position.y = h * 0.12 + 2 * h * 0.27 + ch + 0.1; g.add(st); }
  return g;
}
function bauble(r, col) {
  const g = new T.Group();
  const s = new T.Mesh(new T.SphereGeometry(r, 24, 18), new T.MeshPhysicalMaterial({ color: col, roughness: 0.35, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.2 })); g.add(s);
  const cap = new T.Mesh(new T.CylinderGeometry(r * 0.28, r * 0.28, r * 0.28, 12), clay(C.gold, 0.4)); cap.position.y = r * 1.0; g.add(cap);
  return g;
}
function cane(h = 0.9) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#f3ead6'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#c4423b';
  for (let i = -2; i < 12; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16 + 8, 0); x.lineTo(i * 16 + 8 + 32, 32); x.lineTo(i * 16 + 32, 32); x.fill(); }
  const tex = new T.CanvasTexture(c); tex.wrapS = T.RepeatWrapping; tex.colorSpace = T.SRGBColorSpace; tex.repeat.set(3, 1);
  const pts = []; for (let i = 0; i <= 10; i++) pts.push(new T.Vector3(0, (h * i) / 10, 0)); for (let i = 1; i <= 14; i++) { const a = (i / 14) * Math.PI; pts.push(new T.Vector3(-Math.sin(a) * 0.22 + 0, h + Math.cos(a) * 0.22 - 0.22 + 0.22, 0).setX(-(0.22 - Math.cos(a) * 0.22))); }
  const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, 0.055, 10), new T.MeshStandardMaterial({ map: tex, roughness: 0.4 })); return m;
}
function gift(w, h, d, col) {
  const g = new T.Group(); const b = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.03), clay(col, 0.6)); b.position.y = h / 2; g.add(b);
  const rm = clay(C.gold, 0.5); const r1 = new T.Mesh(new T.BoxGeometry(w * 0.16, h + 0.01, d + 0.01), rm); r1.position.y = h / 2; g.add(r1);
  const r2 = new T.Mesh(new T.BoxGeometry(w + 0.01, h + 0.01, d * 0.16), rm); r2.position.y = h / 2; g.add(r2);
  for (const s of [-1, 1]) { const bo = new T.Mesh(new T.SphereGeometry(w * 0.13, 10, 8), rm); bo.scale.set(1.2, 0.7, 0.7); bo.position.set(s * w * 0.12, h + 0.04, 0); g.add(bo); }
  return g;
}
function deer() {
  const g = new T.Group(); const m = clay(C.deer, 0.9);
  const body = new T.Mesh(new T.CapsuleGeometry(0.26, 0.55, 6, 12), m); body.rotation.z = Math.PI / 2; body.position.y = 0.62; g.add(body);
  for (const [x, z] of [[-0.3, 0.12], [-0.3, -0.12], [0.3, 0.12], [0.3, -0.12]]) { const l = new T.Mesh(new T.CylinderGeometry(0.045, 0.04, 0.5, 8), m); l.position.set(x, 0.25, z); g.add(l); }
  const neck = new T.Mesh(new T.CylinderGeometry(0.1, 0.14, 0.5, 10), m); neck.position.set(0.5, 0.95, 0); neck.rotation.z = -0.5; g.add(neck);
  const head = new T.Mesh(new T.SphereGeometry(0.17, 14, 12), m); head.scale.set(1.3, 1, 1); head.position.set(0.68, 1.2, 0); g.add(head);
  const nose = new T.Mesh(new T.SphereGeometry(0.06, 10, 10), clay(C.red, 0.4)); nose.position.set(0.86, 1.18, 0); g.add(nose);
  const blanket = new T.Mesh(new RoundedBoxGeometry(0.5, 0.06, 0.56, 2, 0.02), clay(C.red)); blanket.position.set(0, 0.88, 0); g.add(blanket);
  for (const z of [-1, 1]) { const a = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0.62, 1.32, z * 0.06), new T.Vector3(0.58, 1.6, z * 0.18), new T.Vector3(0.66, 1.82, z * 0.3), new T.Vector3(0.58, 1.98, z * 0.34)]), 20, 0.025, 6), clay(C.cream)); g.add(a); const e = new T.Mesh(new T.ConeGeometry(0.05, 0.16, 8), m); e.position.set(0.55, 1.3, z * 0.13); e.rotation.x = z * 0.7; g.add(e); }
  return g;
}

export function start() {
  const canvas = document.createElement('canvas'); canvas.className = 'pz-3d';
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0); renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(); const cam = new T.PerspectiveCamera(25, 1400 / 300, 0.5, 80);
  scene.add(new T.HemisphereLight(0xbfd9d0, 0x14352c, 0.95));
  const sun = new T.DirectionalLight(0xffe6c0, 2.1); sun.position.set(-8, 12, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 8, bottom: -6, near: 1, far: 40 }); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; scene.add(sun);
  const fill = new T.DirectionalLight(0x9fd3c0, 0.5); fill.position.set(10, 4, 8); scene.add(fill);

  // snow shelf (thick rounded slab) with a scalloped drip edge
  const slab = new T.Mesh(new RoundedBoxGeometry(110, 1.0, 6.4, 5, 0.4), clay(C.cream, 0.95)); slab.position.set(0, -0.5, -0.2); scene.add(slab);
  for (let x = -54.5; x <= 54.5; x += 0.95) { const d = new T.Mesh(new T.SphereGeometry(0.5, 14, 10), clay(C.cream, 0.95)); d.scale.set(1, 0.85 + 0.25 * Math.abs(Math.sin(x * 2.3)), 0.9); d.position.set(x, -0.92, 2.9); scene.add(d); }

  const SX = 1.32;
  const add = (o, x, z, ry = 0, y = 0) => { o.position.set(x * SX, y, z); o.rotation.y = ry; scene.add(o); return o; };
  // back row
  add(tree(2.4, 0.8, false, false, 0x2f7a5c), -9.6, -2); add(tree(3.0, 0.95, false, false, 0x2f7a5c), -4.6, -2.3); add(tree(2.8, 0.9, false, false, 0x2f7a5c), 1.8, -2.4); add(tree(2.6, 0.85, false, false, 0x2f7a5c), 5.2, -2.2); add(tree(3.2, 1, false, false, 0x2f7a5c), 9.8, -2.2);
  // houses
  add(house({ w: 3.1, h: 1.7, d: 2.3, rh: 1.5, wall: C.red, roof: C.brown, wins: 3, wreath: true }), -6.7, -0.6, 0.18);
  add(house({ w: 1.9, h: 1.1, d: 1.6, rh: 1.1, wall: C.tan, roof: C.redD, wins: 2, door: false, chimney: false }), -3.5, 0.2, -0.12);
  add(house({ w: 4.6, h: 2.2, d: 3, rh: 2.1, wall: C.red, roof: C.redD, wins: 4, wreath: true }), 0, -0.8, 0);
  add(tower(), 3.6, -0.5, -0.1);
  add(house({ w: 3.0, h: 1.5, d: 2.2, rh: 1.4, wall: C.tan, roof: C.brown, wins: 3 }), 6.5, -0.4, -0.2);
  // trees (clusters) + baubles + props
  add(tree(3.4, 1.05, true, true), -11, 0.2); add(tree(2.2, 0.7, false), -9.1, 1.0); add(tree(2.8, 0.9, true), -8.1, -0.1);
  add(tree(2.4, 0.75, true), -2, -0.9); add(tree(2.0, 0.65, false), 1.9, 1.0);
  add(tree(2.6, 0.85, true), 8.6, 0.4); add(tree(3.6, 1.1, true, true), 10.5, 0.1); add(tree(2.2, 0.7, false), 9.3, 1.3);
  add(deer(), -1.9, 2.0, 0.5); add(deer(), 5.0, 1.9, Math.PI + 0.4).scale.setScalar(0.8);
  add(cane(1.0), -5.0, 1.9); add(cane(1.1), 8, 1.9, 0.5);
  add(gift(0.5, 0.4, 0.5, C.red), -0.4, 2.2, 0.3); add(gift(0.36, 0.3, 0.36, C.greenD), 0.2, 2.35, -0.2); add(gift(0.5, 0.36, 0.5, C.greenD), 3.0, 2.0, 0.2); add(gift(0.4, 0.3, 0.4, C.red), 6.4, 2.0, 0.1);
  // side fillers so a very wide strip stays full
  for (const sg of [-1, 1]) {
    add(house({ w: 3.2, h: 1.6, d: 2.3, rh: 1.5, wall: sg < 0 ? C.tan : C.red, roof: sg < 0 ? C.redD : C.brown, wins: 3, wreath: sg > 0 }), sg * 15.5, -0.5, -sg * 0.2);
    add(tree(3.0, 0.95, true, sg > 0), sg * 13.2, 0.4); add(tree(3.3, 1.0, true), sg * 18.2, 0.2); add(tree(2.7, 0.85, true), sg * 21.5, -0.2); add(tree(2.2, 0.7, false, false, 0x2f7a5c), sg * 17, -2.2); add(tree(2.8, 0.9, false, false, 0x2f7a5c), sg * 21, -2.2); add(tree(3.0, 0.95, true, false), sg * 24, 0.3);
  }
  const floats = [];
  for (const [x, y, z, r, col] of [[-8, 3.9, 0.5, 0.3, C.red], [-3.6, 4.4, -0.2, 0.22, C.gold], [2.2, 4.5, -0.5, 0.2, C.copper], [8.1, 4.0, 0.2, 0.32, C.red], [-0.6, 4.5, 0.2, 0.18, C.gold], [11.2, 4.4, 0, 0.22, C.copper]]) { const b = bauble(r, col); b.position.set(x * SX, y, z); b.castShadow = true; scene.add(b); floats.push([b, y, x]); }
  const dots = new T.BufferGeometry(); const pp = []; for (let i = 0; i < 70; i++) pp.push((Math.random() - 0.5) * 26, 1 + Math.random() * 4.6, (Math.random() - 0.5) * 4); dots.setAttribute('position', new T.Float32BufferAttribute(pp, 3));
  scene.add(new T.Points(dots, new T.PointsMaterial({ color: 0xffffff, size: 0.05, transparent: true, opacity: 0.55 })));
  scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  cam.position.set(0, 3.3, 14.5); cam.lookAt(0, 1.95, 0);
  let W = 0, H = 0, t0 = performance.now(), last = 0;
  const frame = (now) => {
    requestAnimationFrame(frame);
    if (document.hidden || now - last < 33) return; last = now;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w && h && (w !== W || h !== H)) { W = w; H = h; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const t = (now - t0) / 1000;
    cam.position.x = Math.sin(t * 0.07) * 0.55; cam.lookAt(0, 1.95, 0);
    for (const [b, y, x] of floats) b.position.y = y + Math.sin(t * 0.5 + x) * 0.08;
    renderer.render(scene, cam);
  };
  requestAnimationFrame(frame);
  return canvas;
}
try { window.VILLAGE = { canvas: start() }; } catch (e) { console.warn('3D village unavailable', e); }
