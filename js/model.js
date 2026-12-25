// Toyota Kijang angkot – procedural 3D model
import * as THREE from 'three';

const K = 0.00695;                       // photo unit -> metre
const X = x => (x - 451.5) * K;          // length axis, front = +X
const Y = y => (448 - y) * K;            // height axis, ground = 0
const HS = 1.15;                         // height stretch to real proportions
const W = 1.70;                          // total width

// ---------- helpers ----------
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function poly(ctx, pts) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); }
function blob(ctx, cx, cy, r, n, seed) {
  let s = seed; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, rr2 = r * (0.6 + rnd() * 0.6);
    const x = cx + Math.cos(a) * rr2 * 1.4, y = cy + Math.sin(a) * rr2 * 0.8;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}
function glassGrad(ctx, x0, y0, x1, y1, wreck) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  if (wreck) { g.addColorStop(0, '#6f6b5f'); g.addColorStop(1, '#57544a'); }
  else { g.addColorStop(0, '#5b6b78'); g.addColorStop(0.5, '#2f3a44'); g.addColorStop(1, '#1f272e'); }
  return g;
}

// ---------- palettes ----------
const PAL = {
  nieuw: { body: '#B4D236', dark: '#93AE25', plate: 'HIDUP' },
  wrak:  { body: '#BAC08E', dark: '#9AA177', plate: 'MATI' },
};

// ---------- side texture (drawn in photo coordinates) ----------
const S = 5, CX0 = 120, CY0 = 190, CW = 670, CH = 270;

function sideTexture(v, side) {
  // side 'R' = right flank (+Z, driver side, closed); 'L' = left flank (-Z, open doorway). L is seen mirrored.
  const wreck = v === 'wrak', p = PAL[v], L = side === 'L', mirrored = L;
  const c = canvas(CW * S, CH * S), ctx = c.getContext('2d');
  ctx.scale(S, S); ctx.translate(-CX0, -CY0);
  ctx.fillStyle = p.body; ctx.fillRect(CX0, CY0, CW, CH);
  const sh = ctx.createLinearGradient(0, 300, 0, 410);
  sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.13)');
  ctx.fillStyle = sh; ctx.fillRect(CX0, 300, CW, 160);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(140, 352); ctx.lineTo(765, 350); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.moveTo(140, 350.6); ctx.lineTo(765, 348.6); ctx.stroke();

  const winRQ = () => rr(ctx, 165, 236, 173, 64, 8);
  const winMid = () => rr(ctx, 348, 233, 93, 67, 6);
  const winFD = () => poly(ctx, [[465, 236], [560, 236], [620, 296], [465, 298]]);
  const door = () => { ctx.beginPath(); ctx.roundRect(345, 230, 108, 172, [10, 10, 0, 0]); };

  // swoosh (decoration, no text) — drawn before openings are cut
  if (!wreck) {
    ctx.beginPath();
    ctx.moveTo(150, 368); ctx.bezierCurveTo(240, 382, 330, 372, 430, 352); ctx.bezierCurveTo(500, 338, 560, 320, 612, 302);
    ctx.lineTo(613, 309); ctx.bezierCurveTo(560, 330, 500, 350, 432, 364); ctx.bezierCurveTo(330, 384, 240, 394, 150, 378); ctx.closePath();
    ctx.fillStyle = '#B5541F'; ctx.fill(); ctx.strokeStyle = '#6B2E12'; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = '#E58A3A'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(160, 373); ctx.bezierCurveTo(250, 386, 335, 376, 431, 358); ctx.bezierCurveTo(500, 344, 560, 326, 610, 306); ctx.stroke();
    [[13, '#6B2E12'], [11, '#B5541F'], [7.5, '#E07A9A'], [3.5, '#F6E7D6']].forEach(([r, col]) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(214, 377, r, 0, Math.PI * 2); ctx.fill(); });
  } else {
    const rust = (x, y, r, seed, a = 0.85) => { ctx.fillStyle = `rgba(128,82,48,${a})`; blob(ctx, x, y, r, 14, seed); ctx.fill(); ctx.fillStyle = `rgba(90,56,32,${a * 0.6})`; blob(ctx, x + 1, y + 1, r * 0.5, 10, seed + 7); ctx.fill(); };
    rust(258, 370, 14, 3); rust(372, 384, 12, 9); rust(436, 386, 15, 21); rust(645, 334, 7, 5); rust(722, 300, 10, 11);
    rust(160, 388, 10, 17); rust(530, 392, 8, 29, 0.6); rust(300, 326, 5, 41, 0.5);
    ctx.fillStyle = 'rgba(95,90,72,0.25)'; ctx.fillRect(CX0, 380, CW, 30);
    ctx.strokeStyle = 'rgba(90,84,66,0.13)'; ctx.lineWidth = 1.1;
    for (let i = 0; i < 40; i++) { const x = 145 + ((i * 97) % 610); const y0 = 300 + (i * 13) % 20; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + 1.5, y0 + 12 + (i * 37) % 50); ctx.stroke(); }
    ctx.fillStyle = '#D9DABF'; blob(ctx, 560, 352, 6, 9, 13); ctx.fill();
  }

  // rubber frames around openings
  ctx.strokeStyle = '#141615'; ctx.lineWidth = 4.4;
  winRQ(); ctx.stroke(); winFD(); ctx.stroke();
  if (L) { door(); ctx.stroke(); } else { winMid(); ctx.stroke(); }

  // door seams, handles
  ctx.strokeStyle = 'rgba(20,20,18,0.85)'; ctx.lineWidth = 0.9;
  const seam = (a, b, cc, d) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(cc, d); ctx.stroke(); };
  seam(455, 229, 455, 402); seam(628, 290, 628, 397);
  if (!L) seam(343, 226, 343, 402);
  ctx.fillStyle = '#1a1a18'; rr(ctx, 478, 318, 20, 5, 2); ctx.fill();
  if (!L) { ctx.strokeStyle = 'rgba(20,20,18,0.6)'; ctx.lineWidth = 0.9; rr(ctx, 180, 340, 16, 14, 2); ctx.stroke(); }
  // lamps
  ctx.fillStyle = wreck ? '#7d4436' : '#C33A2A'; ctx.fillRect(136, 266, 9, 52);
  ctx.fillStyle = wreck ? '#9a6e45' : '#E8962F'; ctx.fillRect(136, 318, 9, 14);
  ctx.fillStyle = '#E8962F'; rr(ctx, 700, 330, 10, 5, 2); ctx.fill();

  // ANGKUTAN KOTA: black stencil letters on a white band
  const label = (x, y, size) => {
    ctx.save();
    ctx.font = `bold ${size}px "Roboto Condensed", Roboto, sans-serif`;
    const str = 'ANGKUTAN KOTA', w = ctx.measureText(str).width, pad = size * 0.35;
    ctx.fillStyle = wreck ? 'rgba(232,228,210,0.85)' : '#F7F6F1';
    ctx.fillRect(x - pad, y - size * 0.92, w + pad * 2, size * 1.18);
    ctx.fillStyle = wreck ? 'rgba(40,40,36,0.85)' : '#141413';
    ctx.textBaseline = 'alphabetic';
    if (mirrored) { ctx.translate(x + w / 2, y); ctx.scale(-1, 1); ctx.textAlign = 'center'; ctx.fillText(str, 0, 0); }
    else ctx.fillText(str, x, y);
    // stencil bridges
    ctx.restore();
  };
  if (L) label(184, 326, 15); else label(wreck ? 178 : 251, wreck ? 336 : 328, wreck ? 15 : 16);

  // cut the openings (glass is see-through)
  ctx.save(); ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000';
  if (!wreck) { winRQ(); ctx.fill(); winFD(); ctx.fill(); if (L) { door(); ctx.fill(); } else { winMid(); ctx.fill(); } }
  else {
    // smashed rear quarter: keep a few shards
    winRQ(); ctx.fill(); winFD(); ctx.fill(); if (L) { door(); ctx.fill(); }
  }
  ctx.restore();
  // tinted glass
  const tint = (fn, a) => { ctx.fillStyle = `rgba(28,40,50,${a})`; fn(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.10)'; };
  if (!wreck) {
    tint(winRQ, 0.38); tint(winFD, 0.32); if (!L) tint(winMid, 0.38);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    poly(ctx, [[190, 238], [240, 238], [205, 298], [176, 298]]); ctx.fill();
    poly(ctx, [[485, 238], [520, 238], [505, 296], [480, 296]]); ctx.fill();
    if (!L) { poly(ctx, [[370, 235], [400, 235], [380, 298], [360, 298]]); ctx.fill(); }
  } else {
    ctx.fillStyle = 'rgba(80,78,70,0.75)'; poly(ctx, [[232, 238], [336, 238], [336, 298], [300, 298], [286, 268], [262, 290], [250, 260]]); ctx.fill();
    if (!L) {
      ctx.fillStyle = '#93BECB'; winMid(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, 352, 237, 85, 6, 2); ctx.fill();
      ctx.fillStyle = '#EEEBDF'; ctx.fillRect(390, 240, 24, 28);
      ctx.fillStyle = '#9c9a90'; for (let i = 0; i < 5; i++) ctx.fillRect(393, 245 + i * 4, 18 - (i % 2) * 6, 1.2);
    }
  }
  return tex(c);
}

// ---------- small face textures ----------
function textTexture(w, h, draw) { const c = canvas(w, h); draw(c.getContext('2d'), w, h); return tex(c); }

function plateTexture(str) {
  return textTexture(520, 130, (ctx, w, h) => {
    ctx.fillStyle = '#F1C02E'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1b1b19'; ctx.lineWidth = 8; ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#1b1b19'; ctx.font = 'bold 86px "Roboto Condensed", Roboto, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(str, w / 2, h / 2 + 4);
  });
}

function windshieldTexture(wreck) {
  return textTexture(1024, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = wreck ? 'rgba(110,104,90,0.6)' : 'rgba(30,44,56,0.28)'; ctx.fillRect(0, 0, w, h);
    if (!wreck) { ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.moveTo(140, 0); ctx.lineTo(330, 0); ctx.lineTo(210, h); ctx.lineTo(40, h); ctx.fill(); }
    else {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(300, 260); ctx.lineTo(180, 120); ctx.moveTo(300, 260); ctx.lineTo(460, 140); ctx.moveTo(300, 260); ctx.lineTo(240, 470); ctx.moveTo(300, 260); ctx.lineTo(520, 400); ctx.stroke();
      ctx.fillStyle = 'rgba(140,130,105,0.6)'; ctx.fillRect(0, h - 120, w, 120);
    }
    ctx.strokeStyle = '#121313'; ctx.lineWidth = 36; ctx.strokeRect(0, 0, w, h);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(230, h - 34); ctx.lineTo(470, h - 150); ctx.moveTo(560, h - 34); ctx.lineTo(800, h - 150); ctx.stroke();
  });
}

function rearGlassTexture(wreck) {
  return textTexture(1024, 420, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = wreck ? 'rgba(118,112,95,0.85)' : 'rgba(30,44,56,0.32)'; ctx.fillRect(0, 0, w, h);
    if (wreck) { ctx.strokeStyle = 'rgba(160,150,125,0.7)'; ctx.lineWidth = 10;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(60, 90 + i * 70); ctx.bezierCurveTo(300, 70 + i * 70, 700, 110 + i * 70, 960, 80 + i * 70); ctx.stroke(); } }
    else { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.moveTo(200, 0); ctx.lineTo(380, 0); ctx.lineTo(260, h); ctx.lineTo(90, h); ctx.fill(); }
    ctx.strokeStyle = '#121313'; ctx.lineWidth = 30; ctx.beginPath(); ctx.roundRect(0, 0, w, h, 30); ctx.stroke();
  });
}

function grilleTexture(wreck) {
  return textTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#151616'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = wreck ? '#3a3833' : '#3b3d3e'; ctx.lineWidth = 3;
    for (let x = -h; x < w; x += 14) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + h, h); ctx.moveTo(x + h, 0); ctx.lineTo(x, h); ctx.stroke(); }
    if (wreck) { ctx.fillStyle = '#060606'; ctx.fillRect(300, 20, 120, 90); }
  });
}

function signTexture() {
  return textTexture(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#F5F3EC'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1b1b19'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, w - 20, h - 20);
  });
}

function stickerTexture() {
  return textTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#F4F4F0'; ctx.beginPath(); ctx.arc(128, 128, 124, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2E9A58'; ctx.beginPath(); ctx.arc(128, 128, 112, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#F4F4F0'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(128, 128, 70, 0, Math.PI * 2); ctx.stroke();
  });
}

function rimTexture(wreck) {
  return textTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = wreck ? '#4f3726' : '#2b2d2f'; ctx.fillRect(0, 0, w, h);
    const c = 128;
    ctx.fillStyle = wreck ? '#5f4330' : '#3c3f42'; ctx.beginPath(); ctx.arc(c, c, 110, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0e0e0e';
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(c + Math.cos(a) * 72, c + Math.sin(a) * 72, 13, 18, a, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = wreck ? '#6d5038' : '#7d8286'; ctx.beginPath(); ctx.arc(c, c, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = wreck ? '#5a3a22' : '#2a2c2e';
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ctx.beginPath(); ctx.arc(c + Math.cos(a) * 22, c + Math.sin(a) * 22, 4, 0, Math.PI * 2); ctx.fill(); }
  });
}

// ---------- body ----------
function bodyGeometry() {
  const s = new THREE.Shape();
  s.moveTo(X(150), Y(214));
  s.lineTo(X(470), Y(206));
  s.quadraticCurveTo(X(524), Y(206), X(548), Y(214));
  s.lineTo(X(642), Y(284));
  s.lineTo(X(735), Y(294));
  s.quadraticCurveTo(X(760), Y(298), X(764), Y(318));
  s.lineTo(X(768), Y(372));
  s.quadraticCurveTo(X(768), Y(392), X(750), Y(394));
  s.lineTo(X(723), Y(396));
  s.absarc(X(671), Y(396), 52 * K, 0, Math.PI, false);
  s.lineTo(X(358), Y(402));
  s.absarc(X(306), Y(402), 52 * K, 0, Math.PI, false);
  s.lineTo(X(150), Y(398));
  s.quadraticCurveTo(X(138), Y(396), X(138), Y(380));
  s.lineTo(X(136.6), Y(300));
  s.lineTo(X(136.5), Y(296));
  s.lineTo(X(135), Y(262));
  s.quadraticCurveTo(X(138), Y(222), X(150), Y(214));

  const bev = 0.07, depth = W - 2 * bev;
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 5, curveSegments: 24 });
  g.translate(0, 0, -depth / 2);

  const pos = g.attributes.position, uv = g.attributes.uv, nT = pos.count / 3;
  const capEnd = g.groups[0].count / 3;
  const A = [X(548), Y(214)], B = [X(642), Y(284)];
  const L2 = (B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2;
  const lists = { R: [], L: [], shell: [] };
  for (let t = 0; t < nT; t++) {
    if (t < capEnd) { lists[pos.getZ(t * 3) > 0 ? 'R' : 'L'].push(t); continue; }
    let mid = true, cx = 0, cy = 0;
    for (let k = 0; k < 3; k++) { const i = t * 3 + k; if (Math.abs(Math.abs(pos.getZ(i)) - depth / 2) > 1e-4 && Math.abs(pos.getZ(i)) > depth / 2) mid = false; if (Math.abs(pos.getZ(i)) > depth / 2 + 1e-4) mid = false; cx += pos.getX(i) / 3; cy += pos.getY(i) / 3; }
    if (mid) {
      const tt = ((cx - A[0]) * (B[0] - A[0]) + (cy - A[1]) * (B[1] - A[1])) / L2;
      const px = A[0] + tt * (B[0] - A[0]) - cx, py = A[1] + tt * (B[1] - A[1]) - cy;
      if (tt > 0 && tt < 1 && Math.hypot(px, py) < 0.004) continue;           // windshield opening
      if (cx < X(140.5) && cy > Y(296) - 0.002 && cy < Y(224)) continue;     // rear window opening
      const ra = 52 * K; let arch = false;
      [[X(671), Y(396)], [X(306), Y(402)]].forEach(([ax, ay]) => { if (Math.abs(Math.hypot(cx - ax, cy - ay) - ra) < 0.02 && cy > ay - 0.01) arch = true; });
      if (arch) continue;                                                      // wheel-arch tunnel (liners close it)
    }
    lists.shell.push(t);
  }
  const make = (list) => {
    const P = [], U = [];
    list.forEach(t => { for (let k = 0; k < 3; k++) { const i = t * 3 + k; P.push(pos.getX(i), pos.getY(i), pos.getZ(i)); U.push(uv.getX(i), uv.getY(i)); } });
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    const p2 = o.attributes.position;
    for (let i = 0; i < p2.count; i++) p2.setZ(i, p2.getZ(i) * zFactor(p2.getX(i), p2.getY(i)));
    o.computeVertexNormals();
    return o;
  };
  return { R: make(lists.R), L: make(lists.L), shell: make(lists.shell) };
}

export function zFactor(x, y) {
  let f = 1; const belt = Y(300), roof = Y(206);
  if (y > belt) f *= 1 - 0.11 * Math.min(1, (y - belt) / (roof - belt));
  if (x > 1.75) f *= 1 - 0.05 * Math.min(1, (x - 1.75) / 0.45);
  return f;
}

function sideMaterial(v, side) {
  const t = sideTexture(v, side);
  const x0 = X(CX0), y0 = Y(CY0 + CH), w = CW * K, h = CH * K;
  t.repeat.set(1 / w, 1 / h); t.offset.set(-x0 / w, -y0 / h);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return new THREE.MeshStandardMaterial({ map: t, transparent: true, side: THREE.DoubleSide, roughness: v === 'wrak' ? 0.85 : 0.38, metalness: 0.05 });
}

function box(w, h, d, mat) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); }
function rbox(w, h, d, r, mat) {
  // rounded box via extrude of rounded rect (w x h), depth d along z
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: Math.min(r, d / 3), bevelSize: Math.min(r, d / 3) * 0.8, bevelSegments: 3 });
  g.translate(0, 0, -d / 2); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}
function plane(w, h, mat) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); }
function flatPlane(len, wid, mat) {
  // lies flat (normal +Y), length along X; texture: u across width (viewer left->right from the front), v=1 at the rear edge
  const g = new THREE.PlaneGeometry(len, wid);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getY(i) / wid, 0.5 - p.getX(i) / len);
  g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, mat);
}

// ---------- wheel ----------
function wheel(v) {
  const wreck = v === 'wrak';
  const g = new THREE.Group();
  const R = 0.31, Wd = 0.19;
  const prof = [];
  for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + i / 16 * Math.PI; prof.push(new THREE.Vector2(R - 0.05 + Math.cos(a) * 0.05, Math.sin(a) * Wd / 2)); }
  prof.unshift(new THREE.Vector2(0.19, -Wd / 2)); prof.push(new THREE.Vector2(0.19, Wd / 2));
  const tireG = new THREE.LatheGeometry(prof, 48);
  tireG.rotateX(Math.PI / 2);
  if (wreck) { // flat at the bottom
    const p = tireG.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -0.22) { p.setY(i, -0.22 + (y + 0.22) * 0.25); p.setX(i, p.getX(i) * 1.12); p.setZ(i, p.getZ(i) * 1.15); } }
    tireG.computeVertexNormals();
  }
  const tire = new THREE.Mesh(tireG, new THREE.MeshStandardMaterial({ color: wreck ? '#2b2a27' : '#1d1d1d', roughness: 0.9 }));
  g.add(tire);
  const rimMat = new THREE.MeshStandardMaterial({ map: rimTexture(wreck), roughness: wreck ? 0.9 : 0.45, metalness: wreck ? 0.1 : 0.5 });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, Wd * 0.82, 40), [new THREE.MeshStandardMaterial({ color: wreck ? '#4f3726' : '#2b2d2f', roughness: 0.6 }), rimMat, rimMat]);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  return g;
}

// ---------- interior ----------
function floorTexture() {
  return textTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2F7A5A'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) { ctx.fillStyle = '#3E9470'; ctx.fillRect(0, y, w, 6); ctx.fillStyle = '#245E45'; ctx.fillRect(0, y + 10, w, 3); }
    ctx.fillStyle = 'rgba(200,190,160,0.15)'; for (let i = 0; i < 40; i++) ctx.fillRect((i * 97) % w, (i * 53) % h, 18, 3);
  });
}
function tornVinylTexture(seed) {
  return textTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#335a7f'; ctx.fillRect(0, 0, w, h);
    // grime and fading
    for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(${i % 2 ? '200,200,190' : '30,40,50'},0.08)`; ctx.beginPath(); ctx.ellipse((i * 173 + seed * 37) % w, (i * 61) % h, 30 + i % 20, 10 + i % 9, 0, 0, Math.PI * 2); ctx.fill(); }
    let r = seed; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    // tears with white stuffing
    for (let t = 0; t < 7; t++) {
      const cx = 60 + rnd() * (w - 120), cy = 40 + rnd() * (h - 80), len = 50 + rnd() * 120, ang = (rnd() - 0.5) * 0.8;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(-len / 2, 0);
      for (let i = 1; i <= 8; i++) { const x = -len / 2 + len * i / 8; ctx.lineTo(x, (i % 2 ? -1 : 1) * (6 + rnd() * 14)); }
      for (let i = 8; i >= 0; i--) { const x = -len / 2 + len * i / 8; ctx.lineTo(x, (i % 2 ? 1 : -1) * (3 + rnd() * 6)); }
      ctx.closePath(); ctx.fillStyle = '#EFEAD9'; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = '#1d3550'; ctx.stroke();
      ctx.fillStyle = 'rgba(180,170,140,0.5)'; ctx.beginPath(); ctx.ellipse(0, 0, len * 0.25, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // cracks
    ctx.strokeStyle = 'rgba(15,25,38,0.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 30; i++) { const x = rnd() * w, y = rnd() * h; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - 0.5) * 40, y + (rnd() - 0.5) * 20); ctx.lineTo(x + (rnd() - 0.5) * 60, y + (rnd() - 0.5) * 30); ctx.stroke(); }
  });
}
function interior(v) {
  const wreck = v === 'wrak';
  const g = new THREE.Group(); g.name = 'interieur';
  const vinyl = new THREE.MeshStandardMaterial({ color: wreck ? '#335a7f' : '#2D6AB0', roughness: 0.45 });
  const frameM = new THREE.MeshStandardMaterial({ color: '#2E5E43', roughness: 0.7 });
  const panel = new THREE.MeshStandardMaterial({ color: '#1F2A36', roughness: 0.8, side: THREE.DoubleSide });
  const head = new THREE.MeshStandardMaterial({ color: '#2A57A0', roughness: 0.7, side: THREE.DoubleSide });
  const beige = new THREE.MeshStandardMaterial({ color: '#B8A887', roughness: 0.9 });
  const dash = new THREE.MeshStandardMaterial({ color: '#2A2C2E', roughness: 0.7 });
  const chromeI = new THREE.MeshStandardMaterial({ color: '#d7dadc', metalness: 1, roughness: 0.25 });
  const add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
  const floorY = 0.43, inner = W / 2 - 0.08;
  // floor (green ribbed)
  const ft = floorTexture(); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(3, 1.5);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(X(600) - X(140), W - 0.14), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.7 }));
  floor.rotation.x = -Math.PI / 2; add(floor, (X(600) + X(140)) / 2, floorY, 0);
  // headliner (blue)
  const hl = new THREE.Mesh(new THREE.PlaneGeometry(X(540) - X(152), W * 0.86), head);
  hl.rotation.x = Math.PI / 2; add(hl, (X(540) + X(152)) / 2, Y(214) - 0.035, 0);
  // lower side panels (not across the doorway on the left)
  const pH = Y(302) - floorY;
  add(new THREE.Mesh(new THREE.BoxGeometry(X(620) - X(145), pH, 0.02), panel), (X(620) + X(145)) / 2, floorY + pH / 2, inner);
  add(new THREE.Mesh(new THREE.BoxGeometry(X(342) - X(145), pH, 0.02), panel), (X(342) + X(145)) / 2, floorY + pH / 2, -inner);
  add(new THREE.Mesh(new THREE.BoxGeometry(X(620) - X(456), pH, 0.02), panel), (X(620) + X(456)) / 2, floorY + pH / 2, -inner);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.02, pH, W - 0.2), panel), X(141), floorY + pH / 2, 0);
  // door step in the opening
  add(new THREE.Mesh(new THREE.BoxGeometry(X(452) - X(346), 0.05, 0.16), new THREE.MeshStandardMaterial({ color: '#3a3d3a', roughness: 0.6 })), (X(452) + X(346)) / 2, 0.40, -W / 2 + 0.1);
  // benches facing each other
  const foam = new THREE.MeshStandardMaterial({ color: '#EEE9D8', roughness: 1 });
  let fseed = 7; const frnd = () => (fseed = (fseed * 9301 + 49297) % 233280) / 233280;
  const bench = (x0, x1, sd) => {
    const len = x1 - x0, cx = (x0 + x1) / 2, z = sd * (inner - 0.2);
    const seatMat = wreck ? new THREE.MeshStandardMaterial({ map: tornVinylTexture(sd > 0 ? 3 : 11), roughness: 0.6 }) : vinyl;
    const backMat = wreck ? new THREE.MeshStandardMaterial({ map: tornVinylTexture(sd > 0 ? 19 : 23), roughness: 0.6 }) : vinyl;
    const seat = add(new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.36), seatMat), cx, 0.80, z);
    add(new THREE.Mesh(new THREE.BoxGeometry(len - 0.04, 0.33, 0.3), frameM), cx, 0.59, z);
    const back = add(new THREE.Mesh(new THREE.BoxGeometry(len, 0.24, 0.07), backMat), cx, 0.97, sd * (inner - 0.035));
    back.rotation.x = sd * 0.08;
    if (wreck) {
      // white stuffing bulging out of the tears
      for (let i = 0; i < 9; i++) {
        const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.022 + frnd() * 0.025, 0), foam);
        b.scale.set(1.6 + frnd(), 0.35 + frnd() * 0.25, 0.8 + frnd() * 0.6); b.rotation.y = frnd() * 3;
        add(b, x0 + 0.08 + frnd() * (len - 0.16), 0.85 + frnd() * 0.01, z + (frnd() - 0.5) * 0.22);
      }
      for (let i = 0; i < 5; i++) {
        const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.02 + frnd() * 0.02, 0), foam);
        b.scale.set(1.5, 0.8, 0.4); b.rotation.z = frnd() * 3;
        add(b, x0 + 0.08 + frnd() * (len - 0.16), 0.9 + frnd() * 0.12, sd * (inner - 0.075));
      }
      // loose crumbs on the floor
      for (let i = 0; i < 6; i++) {
        const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.012 + frnd() * 0.012, 0), foam);
        add(b, x0 + frnd() * len, 0.44, z - sd * (0.22 + frnd() * 0.15));
      }
    }
  };
  bench(X(150), X(440), 1);      // right side (driver side), full length
  bench(X(150), X(338), -1);     // left side, behind the doorway
  // front seats: driver right (+Z), passenger left
  [1, -1].forEach(sd => {
    const z = sd * 0.42;
    add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.46), beige), X(505), 0.84, z);
    const b = add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.46), beige), X(470), 1.12, z); b.rotation.z = -0.15;
    add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.26), beige), X(462), 1.47, z);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.4), dash), X(505), 0.6, z);
  });
  // dashboard + steering wheel (right-hand drive)
  add(new THREE.Mesh(new THREE.BoxGeometry(X(640) - X(585), 0.2, W - 0.2), dash), (X(640) + X(585)) / 2, 1.0, 0);
  const wheelS = add(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 10, 32), new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.6 })), X(578), 1.12, 0.42);
  wheelS.rotation.y = Math.PI / 2; wheelS.rotation.x = 0; wheelS.rotation.z = 0; wheelS.rotateOnAxis(new THREE.Vector3(0, 0, 1), 0); wheelS.rotation.set(0, Math.PI / 2, 0); wheelS.rotateX(-0.95);
  // grab rails along the roof
  [1, -1].forEach(sd => { const r = add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, X(440) - X(160), 10), chromeI), (X(440) + X(160)) / 2, Y(214) - 0.1, sd * 0.5); r.rotation.z = Math.PI / 2; });
  // spare tyre on the floor (photo)
  const sp = add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.08, 12, 24), new THREE.MeshStandardMaterial({ color: '#1d1d1d', roughness: 0.9 })), X(455), floorY + 0.09, 0.32);
  sp.rotation.x = Math.PI / 2;
  return g;
}

// ---------- full vehicle ----------
export function buildBus(v) {
  const wreck = v === 'wrak', p = PAL[v];
  const bus = new THREE.Group(); bus.name = 'Kijang_' + v;

  const bodyMat = new THREE.MeshStandardMaterial({ color: p.body, roughness: wreck ? 0.85 : 0.38, metalness: 0.05 });
  const geo = bodyGeometry();
  const shellMat = bodyMat.clone(); shellMat.side = THREE.DoubleSide;
  const shell = new THREE.Mesh(geo.shell, shellMat); shell.name = 'carrosserie'; bus.add(shell);
  [['R', 1], ['L', -1]].forEach(([sd, sg]) => {
    const g = geo[sd]; const zc = sg * W / 2; g.translate(0, 0, -zc);
    const m = new THREE.Mesh(g, sideMaterial(v, sd)); m.position.z = zc; m.name = sd === 'R' ? 'flank_rechts' : 'flank_links'; bus.add(m);
  });
  bus.add(interior(v));

  const black = new THREE.MeshStandardMaterial({ color: '#141515', roughness: 0.6 });
  const chrome = new THREE.MeshStandardMaterial({ color: wreck ? '#8c8a80' : '#e6e8ea', roughness: wreck ? 0.6 : 0.15, metalness: wreck ? 0.4 : 1 });
  const darkBody = new THREE.MeshStandardMaterial({ color: p.dark, roughness: wreck ? 0.85 : 0.45 });
  const lens = new THREE.MeshStandardMaterial({ color: wreck ? '#2a2a27' : '#f3f1e6', roughness: 0.15, metalness: 0.2, transparent: !wreck, opacity: wreck ? 1 : 0.95 });
  const amber = new THREE.MeshStandardMaterial({ color: wreck ? '#7a5a36' : '#EC9A2E', roughness: 0.25 });
  const red = new THREE.MeshStandardMaterial({ color: wreck ? '#6e3a2e' : '#C2301F', roughness: 0.25 });

  // ----- windshield -----
  const wa = [X(551), Y(216.5)], wb = [X(640), Y(282.5)];
  const wlen = Math.hypot(wb[0] - wa[0], wb[1] - wa[1]), wang = Math.atan2(wb[1] - wa[1], wb[0] - wa[0]);
  const wcx = (wa[0] + wb[0]) / 2, wcy = (wa[1] + wb[1]) / 2;
  const wsWidth = W * zFactor(wcx, wcy) - 0.14;
  const ws = flatPlane(wlen + 0.03, wsWidth + 0.12, new THREE.MeshStandardMaterial({ map: windshieldTexture(wreck), transparent: true, side: THREE.DoubleSide, roughness: 0.08, metalness: 0.3 }));
  ws.rotation.z = wang;                       // tilt along the slope
  const nx = -Math.sin(wang), ny = Math.cos(wang);
  ws.position.set(wcx + nx * 0.012, wcy + ny * 0.012, 0);
  // fix texture orientation: u along length (rear->front), text should read from the front
  ws.name = 'voorruit';
  bus.add(ws);
  // black frame around windshield

  // ----- front (photo 3) -----
  const fx = X(768) + 0.004;
  const fz = (W * zFactor(fx, 0.7)) / 2 - 0.05;
  const front = new THREE.Group(); front.name = 'voorkant'; bus.add(front);
  const addF = (m, x, y, z) => { m.position.set(x, y, z); front.add(m); return m; };
  // chrome bands
  addF(rbox(0.035, 0.03, fz * 2 - 0.02, 0.01, chrome), fx + 0.012, 0.865, 0).rotation.set(0, 0, 0);
  addF(rbox(0.035, 0.025, fz * 2 - 0.02, 0.01, chrome), fx + 0.012, 0.69, 0);
  // headlights: clear lens + amber outer corner, chrome bezel
  [-1, 1].forEach(sd => {
    const hz = sd * (fz - 0.17);
    addF(box(0.03, 0.15, 0.30, chrome), fx + 0.006, 0.778, hz);
    addF(box(0.032, 0.13, 0.22, lens), fx + 0.012, 0.778, hz - sd * 0.035);
    addF(box(0.032, 0.13, 0.065, amber), fx + 0.012, 0.778, hz + sd * 0.11);
    if (!wreck) { // reflector detail
      const refl = new THREE.Mesh(new THREE.CircleGeometry(0.045, 24), new THREE.MeshStandardMaterial({ color: '#d9dcde', metalness: 0.2, roughness: 0.3 }));
      refl.rotation.y = Math.PI / 2; addF(refl, fx + 0.029, 0.778, hz - sd * 0.04);
    }
  });
  // grille
  const gw = (fz - 0.33) * 2;
  const grille = plane(gw, 0.15, new THREE.MeshStandardMaterial({ map: grilleTexture(wreck), roughness: 0.7 }));
  grille.rotation.y = Math.PI / 2; addF(grille, fx + 0.01, 0.778, 0);
  // badge (plain, no brand)
  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 6), chrome); badge.rotation.z = Math.PI / 2; addF(badge, fx + 0.018, 0.80, 0);
  // bumper: body colour with black lip
  const bump = rbox(0.11, 0.22, fz * 2 + 0.04, 0.03, wreck ? darkBody : bodyMat);
  addF(bump, fx + 0.03, 0.53, 0);
  if (wreck) { bump.position.y = 0.51; bump.rotation.x = 0.035; }
  addF(rbox(0.09, 0.05, fz * 2 + 0.02, 0.015, black), fx + 0.03, 0.40, 0);
  // plate
  const plateF = plane(0.46, 0.115, new THREE.MeshStandardMaterial({ map: plateTexture(p.plate), roughness: 0.5 }));
  plateF.rotation.y = Math.PI / 2; addF(plateF, fx + 0.118, 0.545, 0);
  if (wreck) plateF.rotation.x = 0.07;
  // small vent right of plate
  addF(box(0.01, 0.03, 0.07, black), fx + 0.087, 0.47, -0.30);
  // turn indicator on bumper corners
  [-1, 1].forEach(sd => addF(box(0.02, 0.035, 0.09, amber), fx + 0.07, 0.60, sd * (fz - 0.08)));

  // hood sticker (green roundel)
  const st = flatPlane(0.12, 0.12, new THREE.MeshStandardMaterial({ map: stickerTexture(), transparent: true, roughness: 0.5 }));
  const ha = [X(642), Y(284)], hb = [X(735), Y(294)], hang = Math.atan2(hb[1] - ha[1], hb[0] - ha[0]);
  st.rotation.z = hang; st.position.set(X(700), Y(290.5) + 0.006, 0.18); if (!wreck) bus.add(st);

  // ----- roof sign LIN III -----
  if (!wreck) {
    const signMat = new THREE.MeshStandardMaterial({ map: signTexture(), roughness: 0.6 });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.42), [new THREE.MeshStandardMaterial({ color: '#f5f3ec' }), new THREE.MeshStandardMaterial({ color: '#f5f3ec' }), new THREE.MeshStandardMaterial({ color: '#f5f3ec' }), new THREE.MeshStandardMaterial({ color: '#f5f3ec' }), signMat, signMat]);
    sign.rotation.y = Math.PI / 2;
    sign.position.set(X(515), Y(206) + 0.07, 0); sign.name = 'dakbord'; bus.add(sign);
    const foot = box(0.18, 0.02, 0.36, black); foot.position.set(X(515), Y(206) + 0.008, 0); bus.add(foot);
  } else {
    // debris on the roof
    const leaf = new THREE.MeshStandardMaterial({ color: '#7d7461', roughness: 1 });
    [[300, 0.3, 0.16], [420, -0.25, 0.2], [210, -0.1, 0.12], [360, 0.05, 0.1], [480, 0.3, 0.14]].forEach(([x, z, r], i) => {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.8, 0), leaf); m.scale.set(1.3, 0.12, 0.8); m.position.set(X(x), Y(209) + 0.01, z); m.rotation.y = i; bus.add(m);
    });
  }

  // ----- mirrors -----
  [-1, 1].forEach(sd => {
    const mz = sd * (W * zFactor(X(615), Y(288)) / 2 + 0.11);
    const arm = box(0.03, 0.02, 0.12, black); arm.position.set(X(618), Y(292), mz - sd * 0.07); bus.add(arm);
    const m = rbox(0.06, 0.17, 0.11, 0.02, black); m.rotation.y = Math.PI / 2; m.position.set(X(615), Y(284), mz); bus.add(m);
    if (wreck && sd === 1) { m.rotation.z = 0.6; m.position.y -= 0.05; }
  });

  // ----- rear -----
  const rx = X(135) - 0.004;
  const rz = (W * zFactor(rx, 0.7)) / 2 - 0.05;
  const rear = new THREE.Group(); rear.name = 'achterkant'; bus.add(rear);
  const addR = (m, x, y, z) => { m.position.set(x, y, z); rear.add(m); return m; };
  const rgW = W * zFactor(rx, Y(262)) - 0.22;
  const rg = plane(rgW + 0.1, Y(224) - Y(296) + 0.02, new THREE.MeshStandardMaterial({ map: rearGlassTexture(wreck), transparent: true, side: THREE.DoubleSide, roughness: 0.08, metalness: 0.3 }));
  rg.rotation.y = -Math.PI / 2; addR(rg, rx - 0.012, (Y(224) + Y(296)) / 2, 0);
  // taillights (vertical, on corners)
  [-1, 1].forEach(sd => {
    const z = sd * (rz - 0.04);
    if (wreck && sd === -1) { addR(box(0.03, 0.34, 0.09, black), rx - 0.005, Y(330), z); return; }
    addR(box(0.03, 0.27, 0.09, red), rx - 0.006, Y(323), z);
    addR(box(0.03, 0.08, 0.09, amber), rx - 0.006, Y(353), z);
  });
  // plate recess + plate
  addR(rbox(0.02, 0.2, 0.52, 0.02, darkBody), rx - 0.004, Y(327), 0);
  if (!wreck) {
    const plR = plane(0.40, 0.10, new THREE.MeshStandardMaterial({ map: plateTexture(p.plate), roughness: 0.5 }));
    plR.rotation.y = -Math.PI / 2; addR(plR, rx - 0.035, Y(327), 0);
  } else {
    const plR = plane(0.40, 0.10, new THREE.MeshStandardMaterial({ map: plateTexture(p.plate), roughness: 0.7 }));
    plR.rotation.y = -Math.PI / 2; plR.rotation.x = 0.08; addR(plR, rx - 0.035, Y(329), 0.02);
  }
  // rear bumper
  const rb = rbox(0.09, 0.2, rz * 2 + 0.06, 0.03, wreck ? new THREE.MeshStandardMaterial({ color: '#4b4338', roughness: 0.9 }) : darkBody);
  addR(rb, rx - 0.02, Y(381), 0);
  if (wreck) { rb.rotation.x = 0.06; rb.position.y -= 0.03; }
  // spare-wheel step / tow hook
  addR(box(0.04, 0.04, 0.16, black), rx - 0.04, Y(398), 0);

  // ----- wheels -----
  const wheelZ = W / 2 - 0.12;
  [[X(671), Y(402)], [X(306), Y(404)]].forEach(([x, y]) => {
    [-1, 1].forEach(sd => {
      const w = wheel(v); w.userData.wheel = true; w.position.set(x, (wreck ? y - 0.035 : y) / HS, sd * wheelZ); w.scale.y = 1 / HS; bus.add(w);
      const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.352, 0.352, 0.5, 40, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: '#111111', side: THREE.DoubleSide, roughness: 1 }));
      liner.rotation.x = Math.PI / 2; liner.position.set(x, y - (y === Y(402) ? Y(402) - Y(396) : 0), sd * (W / 2 - 0.27)); bus.add(liner);
    });
  });

  // under body
  const under = box(X(740) - X(150), 0.12, W - 0.3, new THREE.MeshStandardMaterial({ color: '#1a1a18', roughness: 1 }));
  under.position.set((X(740) + X(150)) / 2, 0.40, 0); bus.add(under);

  if (wreck) bus.rotation.z = 0.012;   // sags a little on the flat front tyres
  // real angkot is ~1.9 m tall: stretch the body in height, keep the wheels round
  bus.scale.y = HS;
  const root = new THREE.Group(); root.name = bus.name; root.add(bus);
  return root;
}
