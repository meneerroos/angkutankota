// Shared world-building helpers (ported from the concept scenes)
import * as THREE from 'three';
import { buildScooter, buildGrab, buildBecak } from './vehicles.js';
import { person, randomPerson } from './people.js';
export let seed = 11; export function setSeed(s) { seed = s; }
export const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
const pick = a => a[Math.floor(rnd() * a.length)];
export const NIGHT = {
  win: new THREE.MeshStandardMaterial({ color: '#2a2418', emissive: '#ffc46b', emissiveIntensity: 0, roughness: 0.9 }),
  lamp: new THREE.MeshStandardMaterial({ color: '#d8d4c8', emissive: '#ffe2a8', emissiveIntensity: 0, roughness: 0.5 })
};
NIGHT.win.userData.night = 'win'; NIGHT.lamp.userData.night = 'lamp';
const MC = new Map();
const M = (c, r = 0.85, mt = 0) => { const k = c + '|' + r + '|' + mt; if (!MC.has(k)) MC.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt, flatShading: true })); return MC.get(k); };
function cv(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function box(parent, w, h, d, mat, x, y, z, shadow = true) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; }
function cyl(parent, r1, r2, h, mat, x, y, z, seg = 8) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; }
function line(parent, a, b, r, mat) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 4), mat); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); parent.add(m); return m; }

// grime overlay for walls: stains, streaks, damp at the bottom
function grime(col, w = 256, h = 256, layers = null) {
  return cv(w, h, (x) => {
    if (layers) { let y = 0; layers.forEach(([c, f]) => { x.fillStyle = c; x.fillRect(0, y, w, h * f + 1); y += h * f; }); } else { x.fillStyle = col; x.fillRect(0, 0, w, h); }
    for (let i = 0; i < 10; i++) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(70,55,40,0.28)'); g.addColorStop(1, 'rgba(70,55,40,0)'); x.fillStyle = g; x.fillRect(rnd() * w, rnd() * h * 0.5, 3 + rnd() * 9, h * (0.2 + rnd() * 0.4)); }
    for (let i = 0; i < 18; i++) { x.fillStyle = 'rgba(55,65,45,0.13)'; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 24, 3 + rnd() * 12, 0, 0, Math.PI * 2); x.fill(); }
    for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(255,255,255,0.1)'; x.fillRect(rnd() * w, rnd() * h, 14 + rnd() * 30, 8 + rnd() * 18); }
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(40,35,30,0.2)'); g.addColorStop(0.25, 'rgba(40,35,30,0)'); g.addColorStop(0.8, 'rgba(40,35,30,0)'); g.addColorStop(1, 'rgba(50,45,35,0.4)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
}
const GRIME = []; const MATS = new Map();
function grimeTex(i) { if (!GRIME[i]) GRIME[i] = grime('#ffffff', 256, 256); return GRIME[i]; }
const wallMat = (col) => { const k = Math.floor(rnd() * 6), key = col + k; if (!MATS.has(key)) MATS.set(key, new THREE.MeshStandardMaterial({ color: col, map: grimeTex(k), roughness: 0.9 })); return MATS.get(key); };

// ---------- advertising blocks (placeholders, no readable text) ----------
function politician(x, cx, cy, s, skin) {
  // invented official: suit, white shirt, red tie, black peci (no real person)
  x.fillStyle = '#1e2430'; x.beginPath(); x.moveTo(cx - 95 * s, cy + 150 * s); x.quadraticCurveTo(cx - 90 * s, cy + 40 * s, cx, cy + 35 * s); x.quadraticCurveTo(cx + 90 * s, cy + 40 * s, cx + 95 * s, cy + 150 * s); x.fill();
  x.fillStyle = '#f4f4f0'; x.beginPath(); x.moveTo(cx - 22 * s, cy + 38 * s); x.lineTo(cx, cy + 110 * s); x.lineTo(cx + 22 * s, cy + 38 * s); x.fill();
  x.fillStyle = '#b5121b'; x.beginPath(); x.moveTo(cx - 7 * s, cy + 45 * s); x.lineTo(cx + 7 * s, cy + 45 * s); x.lineTo(cx + 9 * s, cy + 100 * s); x.lineTo(cx, cy + 112 * s); x.lineTo(cx - 9 * s, cy + 100 * s); x.fill();
  x.fillStyle = skin; x.fillRect(cx - 14 * s, cy + 10 * s, 28 * s, 28 * s);
  x.beginPath(); x.ellipse(cx, cy - 8 * s, 34 * s, 42 * s, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#111'; x.fillRect(cx - 36 * s, cy - 62 * s, 72 * s, 30 * s); x.beginPath(); x.ellipse(cx, cy - 62 * s, 36 * s, 6 * s, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#2a1a12'; x.fillRect(cx - 18 * s, cy - 16 * s, 10 * s, 5 * s); x.fillRect(cx + 8 * s, cy - 16 * s, 10 * s, 5 * s);
  x.strokeStyle = '#5a2a1e'; x.lineWidth = 3 * s; x.beginPath(); x.arc(cx, cy + 6 * s, 12 * s, 0.2, Math.PI - 0.2); x.stroke();
}
function ribbon(x, w, h) { x.save(); x.lineWidth = 22; x.strokeStyle = '#d7262e'; x.beginPath(); x.moveTo(-20, 70); x.bezierCurveTo(80, 10, 120, 90, 220, 20); x.stroke(); x.strokeStyle = '#ffffff'; x.translate(0, 22); x.beginPath(); x.moveTo(-20, 70); x.bezierCurveTo(80, 10, 120, 90, 220, 20); x.stroke(); x.restore(); }
const ADS = {};
function adTexture(kind) {
  if (ADS[kind % 7]) return ADS[kind % 7];
  return ADS[kind % 7] = cv(512, 256, (x, w, h) => {
    const k = kind % 7;
    x.textBaseline = 'alphabetic';
    if (k === 0) { // sate
      x.fillStyle = '#8a1c12'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2c230'; x.fillRect(0, h - 46, w, 46);
      x.fillStyle = '#3a3a3a'; x.fillRect(290, 170, 210, 22);
      for (let i = 0; i < 6; i++) { x.strokeStyle = '#d8c08a'; x.lineWidth = 4; x.beginPath(); x.moveTo(300 + i * 32, 175); x.lineTo(335 + i * 32, 60); x.stroke(); for (let j = 0; j < 4; j++) { x.fillStyle = j % 2 ? '#7a3a1a' : '#9a4a22'; x.beginPath(); x.ellipse(311 + i * 32 + j * 6, 150 - j * 20, 11, 9, -1.2, 0, Math.PI * 2); x.fill(); } }
      x.fillStyle = '#fff'; x.font = 'bold 76px sans-serif'; x.fillText('SATE', 26, 100); x.font = 'bold 24px sans-serif'; x.fillText('AYAM & KAMBING', 28, 140);
      x.fillStyle = '#8a1c12'; x.font = 'bold 26px sans-serif'; x.fillText('ENAK · MURAH · HANGAT', 28, h - 14);
    } else if (k === 1) { // papeda
      x.fillStyle = '#f2b51e'; x.fillRect(0, 0, w, h); x.fillStyle = '#1f6b4a'; x.fillRect(0, 0, w, 40);
      x.fillStyle = '#e9e2cf'; x.beginPath(); x.ellipse(390, 170, 115, 50, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#d9a12a'; x.beginPath(); x.ellipse(390, 160, 100, 38, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#f3efe2'; x.beginPath(); x.ellipse(370, 148, 52, 22, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#b9b2a2'; x.beginPath(); x.ellipse(430, 160, 26, 12, 0.4, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#6b4a2e'; x.lineWidth = 6; x.beginPath(); x.moveTo(320, 80); x.lineTo(365, 145); x.moveTo(338, 76); x.lineTo(378, 143); x.stroke();
      x.fillStyle = '#1f6b4a'; x.font = 'bold 60px sans-serif'; x.fillText('PAPEDA', 24, 112); x.font = 'bold 22px sans-serif'; x.fillText('IKAN KUAH KUNING', 26, 150);
      x.fillStyle = '#fff'; x.font = 'bold 22px sans-serif'; x.fillText('KHAS MALUKU', 26, 30);
    } else if (k === 2) { // tifa
      x.fillStyle = '#16202e'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#7a3a1a'; x.beginPath(); x.moveTo(330, 40); x.lineTo(430, 40); x.lineTo(410, 140); x.lineTo(425, 230); x.lineTo(335, 230); x.lineTo(350, 140); x.fill();
      x.fillStyle = '#e8d8b0'; x.beginPath(); x.ellipse(380, 40, 50, 10, 0, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#f2c230'; x.lineWidth = 3; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(338 + i * 2, 70 + i * 30); x.lineTo(422 - i * 2, 70 + i * 30); x.stroke(); }
      x.fillStyle = '#d7262e'; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(350 + i * 14, 120); x.lineTo(357 + i * 14, 108); x.lineTo(364 + i * 14, 120); x.fill(); }
      x.fillStyle = '#f2c230'; x.font = 'bold 84px sans-serif'; x.fillText('TIFA', 26, 110); x.fillStyle = '#fff'; x.font = 'bold 26px sans-serif'; x.fillText('FESTIVAL BUDAYA', 28, 150); x.fillText('MALUKU', 28, 182);
      x.fillStyle = '#d7262e'; x.fillRect(28, 205, 120, 6);
    } else if (k === 3) { // welcome banner for an (invented) official
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#bfd6ec'); g.addColorStop(1, '#2f5fae'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      ribbon(x, w, h); politician(x, 380, 120, 0.95, '#a8724a');
      x.fillStyle = '#123a7a'; x.fillRect(0, h - 58, w, 58);
      x.fillStyle = '#f2d27a'; x.font = 'italic bold 36px serif'; x.fillText('Selamat Datang', 24, 150);
      x.fillStyle = '#fff'; x.font = 'bold 22px sans-serif'; x.fillText('BAPAK GUBERNUR', 26, h - 30); x.font = '15px sans-serif'; x.fillText('DALAM RANGKA KUNJUNGAN KERJA', 26, h - 10);
    } else if (k === 4) { // election poster
      x.fillStyle = '#d7262e'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.fillRect(0, h * 0.5, w, h * 0.5);
      politician(x, 140, 120, 0.95, '#8a5a3b');
      x.fillStyle = '#d7262e'; x.beginPath(); x.arc(445, 120, 48, 0, Math.PI * 2); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 72px sans-serif'; x.textAlign = 'center'; x.fillText('2', 445, 145); x.textAlign = 'left';
      x.fillStyle = '#fff'; x.font = 'bold 40px sans-serif'; x.fillText('PILIH', 270, 80); x.fillStyle = '#d7262e'; x.font = 'bold 24px sans-serif'; x.fillText('CALON WALIKOTA', 262, 225);
    } else if (k === 5) { // generic drink
      x.fillStyle = '#1d5fae'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff8a1f'; x.beginPath(); x.moveTo(0, h * 0.75); x.bezierCurveTo(w * 0.3, h * 0.55, w * 0.6, h * 0.95, w, h * 0.7); x.lineTo(w, h); x.lineTo(0, h); x.fill();
      x.fillStyle = '#fff'; x.fillRect(370, 46, 44, 150); x.fillRect(382, 26, 20, 30); x.fillRect(28, 34, 250, 46); x.fillRect(28, 92, 180, 20);
    } else { // second sate/papeda variant: warung sign
      x.fillStyle = '#f4f1e8'; x.fillRect(0, 0, w, h); x.fillStyle = '#1f6b4a'; x.fillRect(0, 0, w, 70);
      x.fillStyle = '#fff'; x.font = 'bold 46px sans-serif'; x.fillText('RUMAH MAKAN', 24, 52);
      x.fillStyle = '#8a1c12'; x.font = 'bold 27px sans-serif'; x.fillText('PAPEDA · SATE · IKAN BAKAR', 24, 130);
      x.fillStyle = '#1f6b4a'; x.font = '24px sans-serif'; x.fillText('Masakan Maluku asli', 24, 180);
    }
  });
}
function adBoard(parent, w, h, x, y, z, kind, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; parent.add(g);
  box(g, w + 0.12, h + 0.12, 0.08, M('#3a3c3e', 0.6, 0.4), 0, 0, -0.04);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: adTexture(kind), roughness: 0.6 })); p.position.z = 0.01; g.add(p);
  return g;
}

// ---------- windows ----------
const FRAME = ['#e9e6dc', '#3f4447', '#6b4a2e', '#2f6b5a', '#8a8f93'];
function windowAt(g, x, y, zf, w, h, type) {
  const fr = M(pick(FRAME), 0.6);
  box(g, w + 0.14, h + 0.14, 0.07, fr, x, y, zf + 0.035, false);
  if (type === 'glass') {
    box(g, w, h, 0.08, new THREE.MeshStandardMaterial({ color: '#3b4a55', roughness: 0.12, metalness: 0.5 }), x, y, zf + 0.04, false);
    if (rnd() > 0.4) { const bar = M('#2a2c2e', 0.5, 0.6); for (let i = 1; i < 5; i++) box(g, 0.025, h, 0.03, bar, x - w / 2 + i * w / 5, y, zf + 0.1, false); }
  } else if (type === 'louvre') {
    box(g, w, h, 0.05, M('#2b2f33'), x, y, zf + 0.02, false);
    const sl = M(pick(['#d9d2c2', '#9fb0b8', '#c9b48a']), 0.7);
    for (let yy = -h / 2 + 0.06; yy < h / 2; yy += 0.11) { const s = box(g, w, 0.06, 0.02, sl, x, y + yy, zf + 0.08, false); s.rotation.x = -0.5; }
  } else if (type === 'open') {
    box(g, w, h, 0.05, M('#141210'), x, y, zf + 0.02, false);
    const cur = box(g, w * (0.3 + rnd() * 0.4), h * 0.9, 0.02, M(pick(['#c94a5a', '#e9dfc9', '#2f6fb0', '#e8b84a']), 0.9), x - w * 0.2, y, zf + 0.06, false);
  } else { // wooden shutters
    const wd = M(pick(['#6b4a2e', '#3f7a6b', '#8a3b2a']), 0.8);
    box(g, w / 2 - 0.02, h, 0.06, wd, x - w / 4, y, zf + 0.05, false); box(g, w / 2 - 0.02, h, 0.06, wd, x + w / 4, y, zf + 0.05, false);
  }
  box(g, w + 0.26, 0.07, 0.16, M('#cfc9bb'), x, y - h / 2 - 0.08, zf + 0.08, false);
  // some windows light up at night
  if ((type === 'glass' || type === 'open' || type === 'louvre') && rnd() < 0.55) box(g, w * 0.92, h * 0.9, 0.01, NIGHT.win, x, y, zf + (type === 'louvre' ? 0.03 : 0.085), false);
}

// ---------- clothesline with laundry ----------
const CLOTH = ['#d94f6b', '#2f6fb0', '#f2c14e', '#e98a5c', '#3e9a6b', '#f4f1e8', '#7a4fa0', '#222', '#8FC7E8', '#c94a5a'];
function laundry(parent, a, b, n) {
  line(parent, a, b, 0.008, M('#333'));
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1); const sag = Math.sin(t * Math.PI) * 0.12;
    const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag, a[2] + (b[2] - a[2]) * t];
    const kind = rnd(); const c = M(pick(CLOTH), 0.95);
    let m;
    if (kind < 0.45) { m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.02), c); [-1, 1].forEach(sd => { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.02), c); sl.position.set(sd * 0.26, -0.08, 0); sl.rotation.z = sd * 0.5; m.add(sl); }); }
    else if (kind < 0.7) m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, 0.02), c);
    else if (kind < 0.85) m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.01), c); // sarong / towel
    else m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.02), c);
    m.geometry.translate(0, -m.geometry.parameters.height / 2, 0); m.children.forEach(ch => ch.position.y -= 0.02);
    m.position.set(...p); const dir = Math.atan2(b[2] - a[2], b[0] - a[0]); m.rotation.y = -dir; m.rotation.x = (rnd() - 0.5) * 0.15; m.castShadow = true; parent.add(m);
  }
}

// ---------- building: stacked floors, varied windows, colour bands, ads, laundry ----------
const PAINT = ['#e9e4d6', '#d9c7a1', '#cf4b3c', '#e4d9b0', '#a9c4d8', '#f0ece2', '#e9d27a', '#c95a3f', '#e7b6c7', '#9fcf8a', '#e98a5c', '#c8a6d8', '#8d9396', '#b9b5ab'];
function building(sc, x, z, w, d, floors, rotY, opts = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; sc.add(g);
  const scheme = rnd();
  const c1 = opts.col || pick(PAINT), c2 = scheme < 0.3 ? pick(['#c0392b', '#a8382c', '#d24b3a']) : pick(PAINT);
  const grey = pick(['#8d9396', '#a3a7a8', '#7b8083']);
  let y = 0, zOff = 0;
  const sideMat = wallMat(pick(['#9a9689', '#a7a295', '#8c887c']));
  for (let f = 0; f < floors; f++) {
    const fh = f === 0 ? 3.3 : 2.8 + rnd() * 0.3;
    // upper floors sometimes jut out or step back
    if (f > 0) zOff = rnd() < 0.3 ? 0.5 : rnd() < 0.2 ? -0.4 : zOff;
    // colour pattern: red/grey alternation, two-tone, or plain
    let col = c1;
    if (scheme < 0.3) col = f % 2 ? grey : c2; else if (scheme < 0.55) col = f === 0 ? grey : (f % 2 ? c1 : c2);
    const front = wallMat(col);
    const fl = new THREE.Mesh(new THREE.BoxGeometry(w, fh, d), [sideMat, sideMat, M('#6f6a60'), sideMat, front, sideMat]);
    fl.position.set(0, y + fh / 2, zOff); fl.castShadow = fl.receiveShadow = true; g.add(fl);
    const zf = d / 2 + zOff;
    // floor slab ledge, sometimes in a contrasting colour
    box(g, w + 0.1, 0.22, 0.25, M(rnd() > 0.5 ? '#d8d3c6' : (scheme < 0.3 ? c2 : grey)), 0, y + fh - 0.1, zf + 0.12);
    if (f === 0) groundFloor(g, w, zf, opts);
    else {
      // irregular window layout: 0..4 windows, mixed sizes, one type per floor most of the time
      const n = w > 5.5 ? pick([1, 2, 2, 3, 3, 4]) : pick([0, 1, 1, 2, 2, 3]);
      const type = pick(['glass', 'louvre', 'open', 'shutter', 'glass']);
      const slots = []; for (let i = 0; i < n; i++) slots.push(-w / 2 + (i + 0.5) * w / n + (rnd() - 0.5) * 0.4);
      slots.forEach(sx => { const ww = 0.7 + rnd() * 0.8, wh = 1.0 + rnd() * 0.5; windowAt(g, sx, y + 1.5, zf, Math.min(ww, w / n - 0.4), wh, rnd() > 0.8 ? pick(['glass', 'louvre', 'open']) : type); });
      // AC unit, balcony with laundry
      if (rnd() > 0.65) box(g, 0.8, 0.5, 0.35, M('#e8e6df', 0.5), (rnd() - 0.5) * w * 0.7, y + 0.6, zf + 0.2);
      if (rnd() > 0.55) {
        const bw = w * (0.4 + rnd() * 0.4), bx = (rnd() - 0.5) * (w - bw);
        box(g, bw, 0.12, 0.9, M('#b9b2a2'), bx, y + 0.06, zf + 0.45);
        const rail = M(pick(['#3f4447', '#2f6b5a', '#8a3b2a']), 0.6, 0.4);
        for (let k = 0; k <= 6; k++) box(g, 0.04, 0.95, 0.04, rail, bx - bw / 2 + k * bw / 6, y + 0.55, zf + 0.88, false);
        box(g, bw, 0.05, 0.05, rail, bx, y + 1.02, zf + 0.88, false);
        if (rnd() > 0.3) laundry(g, [bx - bw / 2 + 0.1, y + 2.1, zf + 0.75], [bx + bw / 2 - 0.1, y + 2.1, zf + 0.75], 3 + Math.floor(rnd() * 4));
      } else if (rnd() > 0.6) laundry(g, [-w / 2 + 0.3, y + 2.3, zf + 0.35], [w / 2 - 0.3, y + 2.2, zf + 0.35], 4 + Math.floor(rnd() * 4));
    }
    y += fh;
  }
  // ad blocks on the facade or on the roof
  if (rnd() < (opts.adChance ?? 0.35)) {
    if (rnd() > 0.5 && floors > 1) adBoard(g, Math.min(w - 0.6, 3.2), 1.3, (rnd() - 0.5) * 0.6, 3.3 + 1.3, d / 2 + 0.12, Math.floor(rnd() * 7));
    else { const aw = Math.min(w, 5), ah = 2.2; adBoard(g, aw, ah, 0, y + 1.6 + ah / 2, d / 2 - 0.6, Math.floor(rnd() * 7)); [-aw / 2 + 0.3, aw / 2 - 0.3].forEach(px => box(g, 0.1, 1.6, 0.1, M('#3a3c3e', 0.6, 0.4), px, y + 0.8, d / 2 - 0.7)); }
  }
  // roof stuff: tank, rebar from an unfinished floor, tiled roof, dish
  const r = rnd();
  if (r < 0.3) { const tank = cyl(g, 0.5, 0.5, 1.0, M(rnd() > 0.5 ? '#2c5fa8' : '#d8d4c8', 0.5), (rnd() - 0.5) * w * 0.5, y + 0.5, -d * 0.2, 12); }
  else if (r < 0.55) { const rb = M('#5a3a2a', 0.7, 0.5); for (let k = 0; k < 6; k++) cyl(g, 0.02, 0.02, 1.2 + rnd() * 0.5, rb, -w / 2 + 0.2 + (k % 3) * (w - 0.4) / 2, y + 0.7, (k < 3 ? 1 : -1) * (d / 2 - 0.2), 4); box(g, w, 0.4, d, M('#9a968c'), 0, y + 0.2, 0); }
  else if (r < 0.8) { const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, d * 0.62, 1.4, 4, 1), M(pick(['#8a3b2a', '#6f6a60', '#9c4a32']))); roof.rotation.y = Math.PI / 4; roof.scale.set(w / d, 1, 1); roof.position.set(0, y + 0.7, 0); roof.castShadow = true; g.add(roof); }
  return g;
}
let SHUT = null;
function groundFloor(g, w, zf, opts) {
  const k = rnd();
  if (opts.open || k < 0.45) {
    // open shop: dark interior, then shelves, clothes or sacks
    box(g, w - 0.5, 2.6, 0.1, M('#1c1916'), 0, 1.3, zf + 0.01, false);
    const kind = rnd();
    if (kind < 0.35) { laundry(g, [-w / 2 + 0.4, 2.5, zf + 0.3], [w / 2 - 0.4, 2.5, zf + 0.3], Math.floor(w * 1.6)); box(g, Math.min(1.4, w * 0.4), 0.8, 0.5, M('#6b5a45'), -w * 0.2, 0.4, zf + 0.35); }
    else if (kind < 0.6) { for (let i = 0; i < Math.floor(w * 2); i++) { const sk = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.3, 2, 6), M(pick(['#e8e0c8', '#d8cfb0', '#c9c0a0', '#e9e6dc']), 0.9)); sk.position.set(-w / 2 + 0.5 + (i % Math.floor(w * 1.0)) * 0.4 + rnd() * 0.1, 0.3 + Math.floor(i / Math.floor(w)) * 0.45, zf + 0.25); sk.rotation.z = Math.PI / 2 + (rnd() - 0.5) * 0.3; sk.castShadow = true; g.add(sk); } }
    if (kind < 0.6) return groundAwning(g, w, zf, opts);
    const shelf = M('#5a4a3a');
    for (let s = 0; s < 3; s++) {
      box(g, w - 0.8, 0.04, 0.3, shelf, 0, 0.6 + s * 0.65, zf - 0.05, false);
      for (let i = 0; i < Math.floor((w - 1) / 0.25); i++) if (rnd() > 0.25) box(g, 0.16, 0.18 + rnd() * 0.18, 0.14, M(pick(['#e24a3b', '#f2c230', '#2f6fb0', '#f4f1e8', '#3e9a6b', '#e98a5c'])), -w / 2 + 0.6 + i * 0.25, 0.72 + s * 0.65, zf + 0.02, false);
    }
    for (let i = 0; i < 6; i++) if (rnd() > 0.3) box(g, 0.12, 0.9 + rnd() * 0.4, 0.01, M(pick(['#e24a3b', '#f2c230', '#2f6fb0', '#3e9a6b', '#ffffff'])), -w / 2 + 0.6 + i * (w - 1.2) / 5, 2.5 - 0.5, zf + 0.22, false);
    box(g, Math.min(1.6, w * 0.4), 0.9, 0.5, M('#6b5a45'), w * 0.2, 0.45, zf + 0.35);
  } else if (k < 0.75) {
    // rolling shutter, sometimes half up
    const up = rnd() > 0.5 ? 1.2 : 0;
    box(g, w - 0.5, 2.6, 0.1, M('#1c1916'), 0, 1.3, zf + 0.01, false);
    const sh = SHUT || (SHUT = new THREE.MeshStandardMaterial({ map: cv(64, 128, (x, W, H) => { x.fillStyle = '#8d9295'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(0,0,0,0.3)'; for (let j = 0; j < H; j += 5) x.fillRect(0, j, W, 1.5); x.fillStyle = 'rgba(120,70,40,0.4)'; x.fillRect(0, H - 20, W, 20); }), roughness: 0.5, metalness: 0.4 }));
    box(g, w - 0.5, 2.6 - up, 0.06, sh, 0, 1.3 + up / 2, zf + 0.06, false);
  } else {
    // plain wall with a door and a small window
    box(g, 0.9, 2.1, 0.08, M(pick(['#6b4a2e', '#2f6b5a', '#3f4447'])), -w * 0.25, 1.05, zf + 0.04, false);
    windowAt(g, w * 0.2, 1.6, zf, 0.9, 0.9, pick(['louvre', 'glass']));
  }
  groundAwning(g, w, zf, opts);
}
function groundAwning(g, w, zf, opts) {
  if (rnd() > 0.2) { const aw = box(g, w * 0.98, 0.06, 1.5, M(opts.awning || pick(['#9aa3a8', '#c94a3a', '#e6e2d6', '#3e8f8a', '#2a59a8']), 0.6, 0.3), 0, 3.05, zf + 0.75); aw.rotation.x = 0.12; }
}

// ---------- vegetation ----------
function grassTufts(sc, pts) {
  // instanced blade clusters
  const geo = new THREE.ConeGeometry(0.06, 1, 3); geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true });
  const im = new THREE.InstancedMesh(geo, mat, pts.length * 5); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let i = 0;
  const cols = ['#5d7f2e', '#6f8f35', '#4b6b28', '#8a9a45', '#7a8a3a'].map(c => new THREE.Color(c));
  pts.forEach(([x, z, s]) => { for (let k = 0; k < 5; k++) { e.set((rnd() - 0.5) * 0.7, rnd() * 6, (rnd() - 0.5) * 0.7); q.setFromEuler(e); const h = (0.25 + rnd() * 0.45) * (s || 1); m.compose(new THREE.Vector3(x + (rnd() - 0.5) * 0.25, 0, z + (rnd() - 0.5) * 0.25), q, new THREE.Vector3(1, h, 1)); im.setMatrixAt(i, m); im.setColorAt(i, pick(cols)); i++; } });
  im.castShadow = true; im.receiveShadow = true; sc.add(im);
}
function canopyTrees(sc, list) {
  // list of [x,z,size]; trunk + 3-5 canopy blobs, instanced
  const blob = new THREE.IcosahedronGeometry(1, 0), trunk = new THREE.CylinderGeometry(0.12, 0.2, 1, 6); trunk.translate(0, 0.5, 0);
  const n = list.length;
  const ib = new THREE.InstancedMesh(blob, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), n * 5);
  const it = new THREE.InstancedMesh(trunk, M('#5a4a38'), n);
  const cols = ['#2f5a24', '#3a6b2a', '#2a4f22', '#4a7a30', '#365f26', '#557f33'].map(c => new THREE.Color(c));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(); let bi = 0;
  list.forEach(([x, z, s], i) => {
    const h = 3 + s * 3; m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, h, s)); it.setMatrixAt(i, m);
    for (let k = 0; k < 5; k++) { const r = (0.9 + rnd() * 0.8) * s * 1.4; m.compose(new THREE.Vector3(x + (rnd() - 0.5) * 2 * s, h + (rnd() - 0.3) * 1.4 * s, z + (rnd() - 0.5) * 2 * s), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(), rnd(), rnd())), new THREE.Vector3(r, r * 0.75, r)); ib.setMatrixAt(bi, m); ib.setColorAt(bi, pick(cols)); bi++; }
  });
  ib.castShadow = it.castShadow = true; ib.receiveShadow = true; sc.add(ib); sc.add(it);
}
function banana(sc, x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); sc.add(g);
  cyl(g, 0.1, 0.14, 2.0, M('#6f7f3a'), 0, 1.0, 0, 6);
  const leafM = new THREE.MeshStandardMaterial({ color: pick(['#5f8f2e', '#4f7f28', '#6a9a35']), roughness: 0.8, side: THREE.DoubleSide, flatShading: true });
  for (let i = 0; i < 7; i++) {
    const geo = new THREE.PlaneGeometry(1.8, 0.45, 6, 1); const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const u = (p.getX(k) + 0.9) / 1.8; p.setZ(k, -u * u * 0.7); p.setY(k, p.getY(k) * (1 - u * 0.5) + (rnd() - 0.5) * 0.06); }
    geo.translate(0.9, 0, 0); geo.computeVertexNormals();
    const l = new THREE.Mesh(geo, leafM); const a = i / 7 * Math.PI * 2 + rnd() * 0.4; l.position.y = 1.9 + rnd() * 0.3; l.rotation.set(-Math.PI / 2 + 0.5, 0, 0); const holder = new THREE.Group(); holder.rotation.y = a; holder.add(l); holder.position.y = 0; l.rotation.set(0.3, 0, 0.5 + rnd() * 0.4); g.add(holder); l.castShadow = true;
    if (rnd() > 0.7) l.material = M('#8a7a3a'); // dry torn leaf
  }
}
function palm(sc, x, z, h = 5) {
  const bend = (rnd() - 0.5) * 0.25;
  const t = cyl(sc, 0.12, 0.18, h, M('#8a7656'), x, h / 2, z, 7); t.rotation.z = bend;
  const tx = x - Math.sin(bend) * h / 2, ty = h * Math.cos(bend) - 0.2;
  const lm = new THREE.MeshStandardMaterial({ color: '#4f8f35', roughness: 0.8, side: THREE.DoubleSide, flatShading: true });
  for (let i = 0; i < 9; i++) {
    const geo = new THREE.PlaneGeometry(2.0, 0.4, 5, 1); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const u = (p.getX(k) + 1) / 2; p.setZ(k, -u * u * 0.9); p.setY(k, p.getY(k) * (1 - u * 0.7)); } geo.translate(1, 0, 0); geo.computeVertexNormals();
    const l = new THREE.Mesh(geo, i % 4 === 3 ? M('#8a7a3a') : lm); const hold = new THREE.Group(); hold.position.set(tx, ty, z); hold.rotation.y = i / 9 * Math.PI * 2; l.rotation.x = Math.PI / 2; l.rotation.z = 0.2; hold.add(l); l.castShadow = true; sc.add(hold);
  }
}
function bush(sc, x, z, s = 1) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7 * s, 0), M(pick(['#4f7a33', '#5f8f3a', '#3f6b2c']))); b.position.set(x, 0.45 * s, z); b.scale.y = 0.8; b.castShadow = true; sc.add(b); }
function jungle(sc, x0, x1, z0, z1, n, opts = {}) {
  const trees = []; for (let i = 0; i < n; i++) trees.push([x0 + rnd() * (x1 - x0), z0 + rnd() * (z1 - z0), 0.8 + rnd() * 1.1]);
  canopyTrees(sc, trees);
  for (let i = 0; i < n * 0.25; i++) palm(sc, x0 + rnd() * (x1 - x0), z0 + rnd() * (z1 - z0), 6 + rnd() * 4);
  for (let i = 0; i < n * 0.3; i++) banana(sc, x0 + rnd() * (x1 - x0), z0 + rnd() * (z1 - z0), 0.9 + rnd() * 0.5);
  for (let i = 0; i < n * 0.6; i++) bush(sc, x0 + rnd() * (x1 - x0), z0 + rnd() * (z1 - z0), 0.8 + rnd() * 1.2);
  const tufts = []; for (let i = 0; i < n * 4; i++) tufts.push([x0 + rnd() * (x1 - x0), z0 + rnd() * (z1 - z0), 1.4]); grassTufts(sc, tufts);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), M('#5a6a34')); gr.rotation.x = -Math.PI / 2; gr.position.set((x0 + x1) / 2, 0.02, (z0 + z1) / 2); gr.receiveShadow = true; sc.add(gr);
}
function hills(sc, z, x0, x1, h) {
  // distant jungle hills: big mounds covered in canopy bumps
  for (let x = x0; x < x1; x += 14) {
    const r = 12 + rnd() * 8; const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), M(pick(['#3a5a2c', '#33522a', '#40632f']))); hill.scale.set(1.3, h / r * (0.8 + rnd() * 0.5), 0.8); hill.position.set(x + rnd() * 6, 0, z + rnd() * 6); sc.add(hill);
  }
  const bumps = []; for (let i = 0; i < 80; i++) bumps.push([x0 + rnd() * (x1 - x0), z - 4 + rnd() * 8, 1.6 + rnd() * 1.4]); canopyTrees(sc, bumps);
}

// ---------- merchants ----------
function stool(g, x, z, col) { box(g, 0.36, 0.04, 0.36, M(col, 0.5), x, 0.42, z); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(g, 0.04, 0.42, 0.04, M(col, 0.5), x + a * 0.15, 0.21, z + b * 0.15, false)); }
function parasol(g, x, z, h, cols) {
  cyl(g, 0.025, 0.025, h, M('#ddd', 0.4, 0.5), x, h / 2, z, 6);
  for (let i = 0; i < 8; i++) { const seg = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.45, 8, 1, true, i * Math.PI / 4, Math.PI / 4), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.7, side: THREE.DoubleSide, flatShading: true })); seg.position.set(x, h, z); seg.castShadow = true; g.add(seg); }
}
function gerobak(sc, x, z, rotY) {
  // push cart with glass case and parasol, vendor standing next to it
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; sc.add(g);
  const col = pick(['#2f6fb0', '#3e9a8a', '#d9a62e', '#c94a3a']);
  box(g, 1.5, 0.7, 0.7, M(col, 0.6), 0, 0.75, 0); box(g, 1.5, 0.06, 0.74, M('#ddd', 0.4, 0.5), 0, 1.12, 0);
  box(g, 1.3, 0.5, 0.6, new THREE.MeshStandardMaterial({ color: '#dfe9ee', transparent: true, opacity: 0.3, roughness: 0.1 }), 0, 1.4, 0, false);
  for (let i = 0; i < 6; i++) box(g, 0.18, 0.12, 0.18, M(pick(['#e8c070', '#c98a3a', '#f4f1e8', '#7a4a2a'])), -0.5 + i * 0.2, 1.21, (rnd() - 0.5) * 0.3, false);
  [-0.38, 0.38].forEach(zz => { const w = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 6, 16), M('#222')); w.position.set(0.3, 0.3, zz); g.add(w); });
  line(g, [-0.75, 0.9, 0.3], [-1.4, 0.8, 0.3], 0.02, M('#666')); line(g, [-0.75, 0.9, -0.3], [-1.4, 0.8, -0.3], 0.02, M('#666'));
  box(g, 0.06, 0.6, 0.06, M('#555'), -0.6, 0.3, 0);
  parasol(g, 0.2, 0, 2.4, pick([['#d7262e', '#f4f1e8'], ['#2f6fb0', '#f2c230'], ['#1d9a4a', '#f4f1e8']]));
  const v = randomPerson({ walk: 0, bag: null }); v.position.set(-0.4, 0, 0.75); v.rotation.y = Math.PI; g.add(v);
  stool(g, 0.8, 0.9, pick(['#d33b3b', '#2f6fb0', '#2e9d50']));
}
function fruitStall(sc, x, z, rotY) {
  // table with fruit under a tarp, coconuts on the ground, seated vendor
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; sc.add(g);
  box(g, 1.8, 0.06, 0.9, M('#7a5a3a'), 0, 0.78, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(g, 0.06, 0.78, 0.06, M('#5a4430'), a * 0.85, 0.39, b * 0.4, false));
  const fruit = [['#f08a24', 0.08], ['#e8d23a', 0.07], ['#7a9a2a', 0.09], ['#c92f2f', 0.07], ['#6a2a4a', 0.1]];
  for (let p = 0; p < 5; p++) { const [c, r] = fruit[p]; for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), M(c, 0.6)); s.position.set(-0.7 + p * 0.35 + (rnd() - 0.5) * 0.2, 0.86 + (i > 6 ? r * 1.6 : 0), (rnd() - 0.5) * 0.6); s.castShadow = true; g.add(s); } }
  // banana bunches hanging
  for (let i = 0; i < 3; i++) for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.14, 2, 5), M(i === 1 ? '#a8b83a' : '#e8d23a', 0.6)); b.position.set(-0.6 + i * 0.6 + (k % 3 - 1) * 0.04, 1.75 - Math.floor(k / 3) * 0.1, 0.42 + (k % 2) * 0.03); b.rotation.z = 0.4; g.add(b); }
  [[-0.95, -0.5], [0.95, -0.5], [-0.95, 0.5], [0.95, 0.5]].forEach(([a, b]) => box(g, 0.05, 2.2, 0.05, M('#6a5a40'), a, 1.1, b, false));
  const tarp = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.4, 5, 3), new THREE.MeshStandardMaterial({ color: pick(['#2a59a8', '#d9a62e', '#c94a3a', '#3e8f8a']), roughness: 0.8, side: THREE.DoubleSide, flatShading: true }));
  const tp = tarp.geometry.attributes.position; for (let i = 0; i < tp.count; i++) tp.setZ(i, (rnd() - 0.5) * 0.08 + Math.sin(tp.getX(i) * 3) * 0.05); tarp.geometry.computeVertexNormals();
  tarp.rotation.x = -Math.PI / 2 + 0.1; tarp.position.y = 2.25; tarp.castShadow = true; g.add(tarp);
  for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 0), M('#5f8f2e', 0.7)); c.position.set(1.15 + (i % 3) * 0.22, 0.13 + (i > 4 ? 0.2 : 0), -0.2 + Math.floor(i / 3) * 0.22); c.castShadow = true; g.add(c); }
  stool(g, -0.4, -0.85, pick(['#d33b3b', '#2f6fb0']));
  const v = randomPerson({ walk: 0, bag: null }); v.position.set(-0.4, -0.05, -0.85); v.scale.y *= 0.82; g.add(v);
}
function warungStand(sc, x, z, rotY) {
  // small kiosk with sachet strips, crates and plastic chairs
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; sc.add(g);
  const col = pick(['#2f6fb0', '#e8c94a', '#c94a3a', '#3e9a6b']);
  box(g, 1.8, 1.0, 0.9, M(col, 0.7), 0, 0.5, 0); box(g, 1.8, 0.06, 1.1, M('#8a8f93', 0.5, 0.5), 0, 2.3, 0.1);
  [[-0.88, -0.42], [0.88, -0.42], [-0.88, 0.5], [0.88, 0.5]].forEach(([a, b]) => box(g, 0.05, 1.3, 0.05, M('#555'), a, 1.65, b, false));
  for (let i = 0; i < 9; i++) box(g, 0.1, 0.6 + rnd() * 0.3, 0.01, M(pick(['#e24a3b', '#f2c230', '#2f6fb0', '#3e9a6b', '#ffffff', '#e98a5c'])), -0.8 + i * 0.2, 1.95, 0.5, false);
  for (let i = 0; i < 8; i++) box(g, 0.14, 0.2, 0.1, M(pick(['#e24a3b', '#f2c230', '#2f6fb0', '#f4f1e8'])), -0.7 + i * 0.2, 1.1, 0.1, false);
  for (let i = 0; i < 2; i++) { box(g, 0.45, 0.3, 0.32, M(pick(['#c92f2f', '#2f6fb0', '#e8c94a']), 0.5), 1.25, 0.15 + i * 0.3, 0.2); }
  stool(g, -1.3, 0.6, '#2e9d50');
}
function groundSeller(sc, x, z, rotY) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; sc.add(g);
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.1), M('#2a59a8', 0.8)); mat.rotation.x = -Math.PI / 2; mat.position.y = 0.21; g.add(mat);
  for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06 + rnd() * 0.05, 0), M(pick(['#c92f2f', '#e8d23a', '#7a9a2a', '#f08a24', '#5a3a2a']), 0.7)); s.position.set((rnd() - 0.5) * 1.3, 0.27, (rnd() - 0.5) * 0.8); g.add(s); }
  const v = randomPerson({ walk: 0, bag: null, shorts: false }); v.position.set(-0.95, 0.2, 0); v.scale.y *= 0.62; v.rotation.y = Math.PI / 2; g.add(v);
}

// ---------- litter, poles ----------
function litter(sc, x0, x1, z0, z1, n, y = 0) {
  for (let i = 0; i < n; i++) {
    let m;
    if (rnd() < 0.5) { m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8), new THREE.MeshStandardMaterial({ color: rnd() > 0.5 ? '#cfe8f2' : '#3e8f5a', roughness: 0.2, transparent: true, opacity: 0.85 })); m.rotation.z = Math.PI / 2; m.rotation.y = rnd() * 6; m.position.y = y + 0.05; }
    else { m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 0), M(pick(['#f4f4f0', '#2f2f2f', '#d33b3b']), 0.5)); m.scale.set(1.4, 0.4, 1); m.position.y = y + 0.04; }
    m.position.x = x0 + rnd() * (x1 - x0); m.position.z = z0 + rnd() * (z1 - z0); sc.add(m);
  }
}
function pole(sc, x, z, lampDir = null) {
  cyl(sc, 0.1, 0.13, 9, M('#6f6a60'), x, 4.5, z, 6); box(sc, 0.1, 0.1, 1.6, M('#4a4640'), x, 8.6, z);
  if (lampDir) { const [dx, dz] = lampDir; L3(sc, [x, 6.4, z], [x + dx * 1.4, 6.6, z + dz * 1.4], 0.04, M('#4a4640')); const h = box(sc, 0.5, 0.12, 0.28, M('#3a3c3e', 0.5, 0.4), x + dx * 1.5, 6.55, z + dz * 1.5); const b = box(sc, 0.4, 0.04, 0.2, NIGHT.lamp, x + dx * 1.5, 6.48, z + dz * 1.5, false); }
}
function L3(p, a, b, r, m) { return line(p, a, b, r, m); }

// ---------- road with real potholes (a few, irregular) ----------
function roadTexture(len, wid) {
  return cv(2048, Math.round(2048 * wid / len * 4), (x, w, h) => {
    x.fillStyle = '#7a776f'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { const v = 95 + Math.floor(rnd() * 40); x.fillStyle = `rgba(${v},${v - 3},${v - 8},0.25)`; x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 20, 2 + rnd() * 8); }
    for (let i = 0; i < 6; i++) { x.fillStyle = rnd() > 0.5 ? 'rgba(55,55,58,0.55)' : 'rgba(150,145,135,0.45)'; x.beginPath(); const px = rnd() * w, py = rnd() * h; x.moveTo(px, py); for (let k = 0; k < 6; k++) x.lineTo(px + (rnd() - 0.3) * 200, py + (rnd() - 0.5) * 80); x.closePath(); x.fill(); }
    x.strokeStyle = 'rgba(35,35,35,0.55)'; x.lineWidth = 1.5;
    for (let i = 0; i < 40; i++) { let px = rnd() * w, py = rnd() * h; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (rnd() - 0.5) * 60; py += (rnd() - 0.5) * 30; x.lineTo(px, py); } x.stroke(); }
    const g2 = x.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(150,135,110,0.4)'); g2.addColorStop(0.12, 'rgba(150,135,110,0)'); g2.addColorStop(0.88, 'rgba(150,135,110,0)'); g2.addColorStop(1, 'rgba(150,135,110,0.4)'); x.fillStyle = g2; x.fillRect(0, 0, w, h);
  });
}
function roadStrip(sc, len, wid, z, holes) {
  const SX = Math.round(len * 6), SY = Math.round(wid * 8);
  const geo = new THREE.PlaneGeometry(len, wid, SX, SY); const p = geo.attributes.position;
  const col = new Float32Array(p.count * 3).fill(1);
  holes.forEach((hl, hi) => hl.ph = [rnd() * 6, rnd() * 6, rnd() * 6]);
  for (let i = 0; i < p.count; i++) {
    const wx = p.getX(i), wz = z - p.getY(i); let dz = 0, shade = 1;
    holes.forEach(hl => {
      const dx = (wx - hl.x) / (hl.s || 1.4), dd = wz - hl.z, a = Math.atan2(dd, dx);
      const rr = hl.r * (1 + 0.22 * Math.sin(3 * a + hl.ph[0]) + 0.14 * Math.sin(5 * a + hl.ph[1]) + 0.08 * Math.sin(9 * a + hl.ph[2]));
      const d = Math.hypot(dx, dd);
      if (d < rr) { const t = Math.min(1, (rr - d) / 0.07); const depth = hl.depth * t * (0.85 + 0.15 * Math.sin(wx * 13 + wz * 7)); dz = Math.min(dz, -depth); shade = Math.min(shade, 1 - 0.5 * t); }
      else if (d < rr + 0.35) shade = Math.min(shade, 0.85 + 0.15 * (d - rr) / 0.35);
    });
    p.setZ(i, dz); col[i * 3] = shade; col[i * 3 + 1] = shade * 0.98; col[i * 3 + 2] = shade * 0.95;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const rt = roadTexture(len, wid); rt.wrapS = THREE.RepeatWrapping; rt.repeat.set(4, 1);
  const r = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: rt, roughness: 0.95, vertexColors: true })); r.rotation.x = -Math.PI / 2; r.position.set(0, 0.02, z); r.receiveShadow = true; sc.add(r);
  // a dark floor under the holes so they never show the light ground plane
  holes.forEach(hl => {
    const fl = new THREE.Mesh(new THREE.CircleGeometry(hl.r * 1.6, 14), M('#4a453d')); fl.rotation.x = -Math.PI / 2; fl.scale.x = hl.s || 1.4; fl.position.set(hl.x, 0.02 - hl.depth + 0.004, hl.z); fl.receiveShadow = true; sc.add(fl);
    if (hl.water) { const wtr = new THREE.Mesh(new THREE.CircleGeometry(hl.r * 0.8, 16), new THREE.MeshStandardMaterial({ color: '#8a9aa4', roughness: 0.03, metalness: 0.7 })); wtr.rotation.x = -Math.PI / 2; wtr.scale.x = (hl.s || 1.4) * 0.95; wtr.position.set(hl.x, 0.02 - hl.depth * 0.45, hl.z); sc.add(wtr); }
    // loose chunks of asphalt and gravel around the rim
    for (let k = 0; k < 9; k++) { const a = rnd() * 6.28, rr = hl.r * (1.05 + rnd() * 0.5); const c = new THREE.Mesh(new THREE.DodecahedronGeometry(0.03 + rnd() * 0.07, 0), M(pick(['#5a5650', '#7a766e', '#45423d']))); c.scale.y = 0.5; c.position.set(hl.x + Math.cos(a) * rr * (hl.s || 1.4), 0.04, hl.z + Math.sin(a) * rr); c.rotation.y = rnd() * 6; c.castShadow = true; sc.add(c); }
  });
  // worn kerbs and gutters; weeds where the road meets the kerb
  const tufts = [];
  [1, -1].forEach(sd => {
    for (let x = -len / 2; x < len / 2; x += 1.0) { if (rnd() < 0.08) continue; const k = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.18 + rnd() * 0.04, 0.3), M(rnd() > 0.5 ? '#a8a49a' : '#8f8b82')); k.position.set(x, 0.09, z + sd * (wid / 2 + 0.15)); k.rotation.y = (rnd() - 0.5) * 0.04; k.receiveShadow = true; sc.add(k); if (rnd() < 0.35) tufts.push([x + rnd(), z + sd * (wid / 2 - 0.05), 0.7]); }
    const gutter = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.25), M('#3b3a36')); gutter.rotation.x = -Math.PI / 2; gutter.position.set(0, 0.025, z + sd * (wid / 2 - 0.12)); sc.add(gutter);
  });
  grassTufts(sc, tufts);
}

function addObj(sc, o, x, y, z, rotY) { o.position.set(x, y, z); o.rotation.y = rotY; o.traverse(m => { if (m.isMesh) m.castShadow = true; }); sc.add(o); return o; }
function scooter(sc, x, z, rotY, col) { const s = buildScooter(col, '#1b1b1b', { parked: true }); s.scale.setScalar(0.9); addObj(sc, s, x, 0, z, rotY); }
function becak(sc, x, z, rotY) { addObj(sc, buildBecak(pick(['#5d86c4', '#c9542b', '#3f8f7a'])), x, 0, z, rotY); }
function walkers(sc, x0, x1, z, y, n, dirSpread = true) {
  for (let i = 0; i < n; i++) { const p = randomPerson(); addObj(sc, p, x0 + rnd() * (x1 - x0), y, z + (rnd() - 0.5) * 0.8, dirSpread ? (rnd() > 0.5 ? Math.PI / 2 : -Math.PI / 2) + (rnd() - 0.5) * 0.4 : 0); }
}

function roadBillboard(sc, x, z, rotY, kind, w = 6, h = 3) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; sc.add(g);
  adBoard(g, w, h, 0, 2.6 + h / 2, 0, kind);
  [-w / 2 + 0.5, w / 2 - 0.5].forEach(px => box(g, 0.15, 2.6 + h, 0.15, M('#5a5c5e', 0.6, 0.4), px, (2.6 + h) / 2, -0.15));
}

export { M, cv, box, cyl, line, pick, adTexture, adBoard, laundry, building, grassTufts, canopyTrees, banana, palm, bush, jungle, hills, gerobak, fruitStall, warungStand, groundSeller, litter, pole, roadTexture, stool, parasol, addObj, scooter, becak, walkers, wallMat };
