// Low-poly but realistic vehicles: scooter, Grab-bike with rider, becak
import * as THREE from 'three';

const M = (c, r = 0.6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, flatShading: true });
const S = (c, r = 0.35, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const chrome = () => new THREE.MeshStandardMaterial({ color: '#d6d9dc', roughness: 0.2, metalness: 1 });
function cv(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function mesh(g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; }
function extrudeProfile(pts, depth, bevel, mat) {
  const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -(depth - 2 * bevel) / 2); g.computeVertexNormals();
  return mesh(g, mat);
}
function tube(a, b, r, mat) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const m = mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return m;
}
function tyre(R, w, mat) {
  const prof = [];
  for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI; prof.push(new THREE.Vector2(R - w / 2 + Math.cos(a) * w / 2, Math.sin(a) * w / 2)); }
  const g = new THREE.LatheGeometry(prof, 28); g.rotateX(Math.PI / 2); return mesh(g, mat);
}

// ---------- scooter (typical Indonesian automatic, Beat/Vario-like silhouette) ----------
function scooterWheel(R, rimCol) {
  const g = new THREE.Group();
  g.add(tyre(R, 0.085, M('#1c1c1c', 0.9)));
  const rim = M(rimCol, 0.4, 0.3);
  g.add(mesh(new THREE.TorusGeometry(R - 0.075, 0.012, 6, 24), rim));
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const sp = tube([0, 0, 0], [Math.cos(a) * (R - 0.08), Math.sin(a) * (R - 0.08), 0], 0.012, rim); g.add(sp); }
  g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 10), rim).rotateX(Math.PI / 2));
  return g;
}
export function buildScooter(col = '#b8231f', accent = '#1b1b1b', opts = {}) {
  const g = new THREE.Group(); g.name = 'scooter';
  const paint = S(col, 0.3, 0.1), dark = M(accent, 0.5), black = M('#151515', 0.7), grey = M('#5c5f62', 0.6, 0.3);
  const R = 0.25, fx = 0.62, rx = -0.6;
  const fw = scooterWheel(R, '#2a2a2a'); fw.position.set(fx, R, 0); g.add(fw);
  const rw = scooterWheel(R, '#2a2a2a'); rw.position.set(rx, R, 0); g.add(rw);
  // disc brake
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 18), chrome(), fx, R, 0.05).rotateX(Math.PI / 2));
  // rear body cowl
  const rear = extrudeProfile([[-1.0, 0.70], [-0.97, 0.77], [-0.82, 0.81], [-0.26, 0.80], [-0.13, 0.73], [-0.08, 0.6], [-0.15, 0.48], [-0.5, 0.46], [-0.8, 0.51], [-0.95, 0.61]], 0.3, 0.07, paint); g.add(rear);
  // black lower trim on cowl
  const trim = extrudeProfile([[-0.86, 0.53], [-0.5, 0.47], [-0.15, 0.49], [-0.11, 0.55], [-0.5, 0.54], [-0.82, 0.6]], 0.31, 0.02, dark); g.add(trim);
  [0, 1, 2].forEach(i => g.add(mesh(new THREE.BoxGeometry(0.1, 0.012, 0.005), dark, -0.36 - i * 0.03, 0.66 + i * 0.03, 0.152)));
  // floor board
  g.add(mesh(new THREE.BoxGeometry(0.34, 0.05, 0.3), black, 0.0, 0.38, 0));
  // front leg shield + nose
  const shield = extrudeProfile([[0.06, 0.36], [0.1, 0.62], [0.2, 0.96], [0.34, 1.06], [0.46, 1.0], [0.54, 0.62], [0.46, 0.42], [0.22, 0.34]], 0.34, 0.06, paint); g.add(shield);
  const shieldInner = extrudeProfile([[0.06, 0.38], [0.11, 0.62], [0.2, 0.94], [0.26, 0.94], [0.18, 0.6], [0.14, 0.38]], 0.3, 0.02, dark); shieldInner.position.x = -0.02; g.add(shieldInner);
  // front fender
  const fend = mesh(new THREE.TorusGeometry(R + 0.03, 0.05, 4, 12, Math.PI * 0.55), paint); fend.position.set(fx, R, 0); fend.rotation.z = Math.PI * 0.2; fend.scale.z = 1.4; g.add(fend);
  // fork
  [-0.06, 0.06].forEach(z => g.add(tube([0.44, 0.98, z], [fx, R, z], 0.022, chrome())));
  // handlebar + headlight cowl
  g.add(tube([0.36, 1.1, -0.34], [0.36, 1.1, 0.34], 0.016, black));
  [-0.34, 0.34].forEach(z => g.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 8), black, 0.36, 1.1, z).rotateX(Math.PI / 2)));
  const cowl = extrudeProfile([[0.26, 1.04], [0.36, 1.16], [0.52, 1.1], [0.56, 1.02], [0.42, 0.98]], 0.24, 0.04, paint); g.add(cowl);
  g.add(mesh(new THREE.BoxGeometry(0.05, 0.06, 0.16), S('#f1efe4', 0.1, 0.2), 0.56, 1.05, 0));
  [-1, 1].forEach(sd => { g.add(mesh(new THREE.BoxGeometry(0.04, 0.03, 0.05), S('#f0a23a', 0.2), 0.52, 1.03, sd * 0.11)); });
  // mirrors
  [-1, 1].forEach(sd => { g.add(tube([0.34, 1.12, sd * 0.2], [0.3, 1.3, sd * 0.26], 0.008, black)); const mi = mesh(new THREE.SphereGeometry(0.045, 8, 6), black, 0.3, 1.32, sd * 0.27); mi.scale.set(0.4, 0.7, 1.2); g.add(mi); });
  // seat
  const seat = extrudeProfile([[-0.86, 0.79], [-0.82, 0.88], [-0.5, 0.9], [-0.22, 0.86], [-0.18, 0.79]], 0.28, 0.04, M('#1a1a1a', 0.8)); g.add(seat);
  // engine + swingarm + muffler
  const cvt = extrudeProfile([[-0.18, 0.36], [-0.16, 0.45], [-0.48, 0.47], [-0.72, 0.4], [-0.7, 0.27], [-0.5, 0.2], [-0.24, 0.26]], 0.1, 0.03, grey); cvt.position.z = 0.1; g.add(cvt);
  g.add(mesh(new THREE.BoxGeometry(0.22, 0.16, 0.16), M('#3a3c3e', 0.6, 0.3), -0.2, 0.32, -0.02));
  const muff = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.45, 10), M('#2b2b2b', 0.4, 0.5), -0.62, 0.36, -0.15); muff.rotation.z = Math.PI / 2 - 0.25; g.add(muff);
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 10), chrome(), -0.85, 0.42, -0.15).rotateZ(Math.PI / 2 - 0.25));
  // rear shock
  g.add(tube([-0.78, 0.62, 0.12], [-0.6, 0.3, 0.12], 0.02, M('#c8a133', 0.4, 0.5)));
  // tail light + rear fender + plate
  g.add(mesh(new THREE.BoxGeometry(0.06, 0.06, 0.18), S('#c32a1f', 0.2), -0.99, 0.7, 0));
  const rf = mesh(new THREE.BoxGeometry(0.32, 0.03, 0.12), black, -0.9, 0.5, 0); rf.rotation.z = -0.5; g.add(rf);
  g.add(mesh(new THREE.BoxGeometry(0.01, 0.1, 0.2), new THREE.MeshStandardMaterial({ map: cv(128, 64, (x, w, h) => { x.fillStyle = '#111'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ddd'; x.lineWidth = 4; x.strokeRect(4, 4, w - 8, h - 8); }) }), -1.02, 0.46, 0));
  // grab rail
  g.add(tube([-0.9, 0.86, -0.13], [-0.65, 0.86, -0.13], 0.012, black)); g.add(tube([-0.9, 0.86, 0.13], [-0.65, 0.86, 0.13], 0.012, black));
  // side stand
  if (opts.parked) { const st = tube([-0.2, 0.34, 0.12], [-0.12, 0.02, 0.26], 0.012, black); g.add(st); g.rotation.x = -0.1; }
  return g;
}

// ---------- rider (low-poly, Moluccan look) ----------
function rider({ skin = '#6b4329', shirt = '#2b9a4a', pants = '#2a2c30', helmet = '#2b9a4a', grab = false, pillion = false, longSleeve = false }) {
  const g = new THREE.Group();
  const sk = M(skin), sh = M(shirt, 0.8), pa = M(pants, 0.85);
  // thighs (seated), shins
  [-0.11, 0.11].forEach(z => {
    g.add(tube([-0.42, 0.92, z], [-0.02, 0.86, z * 1.2], 0.075, pa));
    g.add(tube([-0.02, 0.86, z * 1.2], [0.02, 0.42, z * 1.3], 0.06, pa));
    g.add(mesh(new THREE.BoxGeometry(0.22, 0.07, 0.1), M('#1d1d1d'), 0.06, 0.41, z * 1.3));
  });
  // torso leaning forward
  const torso = mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.58, 7), sh, -0.36, 1.22, 0); torso.rotation.z = -0.28; torso.scale.z = 0.7; g.add(torso);
  // arms to handlebar
  [-1, 1].forEach(sd => {
    if (pillion) {
      // passenger: hands resting on the thighs
      g.add(tube([-0.3, 1.42, sd * 0.2], [-0.32, 1.12, sd * 0.24], 0.055, sh));
      g.add(tube([-0.32, 1.12, sd * 0.24], [-0.12, 0.95, sd * 0.17], 0.045, longSleeve ? sh : sk));
      g.add(mesh(new THREE.IcosahedronGeometry(0.045, 0), sk, -0.1, 0.94, sd * 0.17));
      return;
    }
    g.add(tube([-0.24, 1.42, sd * 0.2], [0.02, 1.2, sd * 0.28], 0.055, sh));
    g.add(tube([0.02, 1.2, sd * 0.28], [0.3, 1.12, sd * 0.32], 0.045, sk));
    g.add(mesh(new THREE.IcosahedronGeometry(0.045, 0), sk, 0.33, 1.11, sd * 0.32));
  });
  // head + helmet + visor
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 6), sk, -0.2, 1.55, 0));
  const head = mesh(new THREE.IcosahedronGeometry(0.12, 1), sk, -0.17, 1.66, 0); head.scale.set(1, 1.1, 0.92); g.add(head);
  const nose = mesh(new THREE.ConeGeometry(0.03, 0.06, 4), sk, -0.05, 1.64, 0); nose.rotation.z = -Math.PI / 2; nose.scale.set(1.3, 1, 1.5); g.add(nose);
  [-1, 1].forEach(sd => g.add(mesh(new THREE.SphereGeometry(0.014, 8, 6), M('#140f0c', 0.3), -0.065, 1.69, sd * 0.045)));
  const hel = mesh(new THREE.SphereGeometry(0.16, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), S(helmet, 0.3, 0.1), -0.19, 1.68, 0); hel.rotation.z = 0.15; g.add(hel);
  const visor = mesh(new THREE.SphereGeometry(0.165, 16, 8, -0.9, 1.8, Math.PI * 0.32, Math.PI * 0.18), new THREE.MeshStandardMaterial({ color: '#e8f0f4', transparent: true, opacity: 0.45, roughness: 0.1, side: THREE.DoubleSide }), -0.19, 1.68, 0); visor.rotation.y = Math.PI / 2; g.add(visor);
  const peak = mesh(new THREE.BoxGeometry(0.12, 0.015, 0.22), S('#f2f2ee', 0.4), -0.03, 1.79, 0); peak.rotation.z = -0.2; g.add(peak);
  if (grab) {
    const t = cv(256, 96, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.font = 'bold 62px Roboto, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Grab', w / 2, h / 2 + 4); });
    [-1, 1].forEach(sd => { const d = mesh(new THREE.PlaneGeometry(0.17, 0.065), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.4 }), -0.2, 1.74, sd * 0.163); d.rotation.y = sd > 0 ? 0 : Math.PI; d.rotation.x = sd * -0.25; d.castShadow = false; g.add(d); });
    // shirt print on the back
    const tb = mesh(new THREE.PlaneGeometry(0.2, 0.08), new THREE.MeshStandardMaterial({ map: t, transparent: true }), -0.56, 1.28, 0); tb.rotation.y = -Math.PI / 2; tb.rotation.x = 0.28; tb.castShadow = false; g.add(tb);
  }
  return g;
}
export function buildGrab(opts = {}) {
  const g = new THREE.Group(); g.name = 'grab-bike';
  const sco = buildScooter('#1f8f45', '#1b1b1b'); sco.scale.setScalar(0.9); g.add(sco);
  const drv = rider({ grab: true }); drv.scale.setScalar(0.9); drv.position.set(0.0, 0.0, 0); g.add(drv);
  if (opts.passenger) {
    // passenger on the back in everyday clothes, with a plain helmet
    const p = rider(Object.assign({ skin: '#8a5a3b', shirt: '#E8A7B8', pants: '#5b7ea6', helmet: '#f1efe8', pillion: true }, opts.passenger));
    p.scale.setScalar(0.88); p.position.set(-0.27, 0.07, 0); p.rotation.z = 0.12; g.add(p);
  }
  // green delivery bag at the floor
  const bag = mesh(new THREE.BoxGeometry(0.22, 0.24, 0.3), M('#2e9d50', 0.8), 0.0, 0.52, 0); g.add(bag);
  return g;
}

// ---------- becak (passenger box in front, cyclist behind) ----------
function rustTexture(base, rust = '#8a5534') {
  return cv(512, 256, (x, w, h) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    let r = 7; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,255,255,${rnd() * 0.12})`; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 40, 4 + rnd() * 14, rnd(), 0, Math.PI * 2); x.fill(); }
    for (let i = 0; i < 70; i++) { x.fillStyle = rust; x.globalAlpha = 0.25 + rnd() * 0.5; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 18, 2 + rnd() * 9, rnd(), 0, Math.PI * 2); x.fill(); }
    x.globalAlpha = 1; x.fillStyle = 'rgba(60,40,25,0.35)'; x.fillRect(0, h - 30, w, 30);
  });
}
function spokeWheel(R, tyreW, rimMat) {
  const g = new THREE.Group();
  g.add(tyre(R, tyreW, M('#2a2a28', 0.9)));
  g.add(mesh(new THREE.TorusGeometry(R - tyreW * 0.8, 0.008, 4, 32), rimMat));
  const spokeMat = M('#9a9c9e', 0.4, 0.6);
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; g.add(tube([0, 0, (i % 2 ? 0.02 : -0.02)], [Math.cos(a) * (R - tyreW), Math.sin(a) * (R - tyreW), 0], 0.003, spokeMat)); }
  g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 10), spokeMat).rotateX(Math.PI / 2));
  return g;
}
export function buildBecak(base = '#5d86c4') {
  const g = new THREE.Group(); g.name = 'becak';
  const body = new THREE.MeshStandardMaterial({ map: rustTexture(base), roughness: 0.75 });
  const frameM = M('#6fb8a8', 0.5, 0.3), rust = M('#7a4c30', 0.7);
  const RF = 0.33, RR = 0.33;
  // front wheels (two, either side of the passenger box), rear wheel behind
  [-0.5, 0.5].forEach(z => { const w = spokeWheel(RF, 0.04, frameM); w.position.set(0.25, RF, z); g.add(w); });
  const rw = spokeWheel(RR, 0.04, frameM); rw.position.set(-1.05, RR, 0); g.add(rw);
  // passenger box: side panels with rounded front (extruded profile), bottom, front
  const sideProf = [[-0.15, 0.32], [0.55, 0.32], [0.72, 0.45], [0.72, 0.62], [0.55, 0.8], [0.25, 0.92], [0.0, 0.98], [-0.15, 0.98]];
  [-0.44, 0.44].forEach(z => { const p = extrudeProfile(sideProf, 0.04, 0.012, body); p.position.z = z; g.add(p); });
  g.add(mesh(new THREE.BoxGeometry(0.85, 0.04, 0.88), body, 0.28, 0.33, 0));
  const front = mesh(new THREE.BoxGeometry(0.04, 0.3, 0.88), body, 0.72, 0.52, 0); g.add(front);
  // footboard + seat + backrest (brown vinyl)
  const vinyl = M('#5c3a26', 0.6);
  g.add(mesh(new THREE.BoxGeometry(0.45, 0.1, 0.84), vinyl, 0.08, 0.58, 0));
  const back = mesh(new THREE.BoxGeometry(0.1, 0.42, 0.84), vinyl, -0.14, 0.82, 0); back.rotation.z = 0.1; g.add(back);
  // decorative scroll rails on top of the side panels
  [-0.46, 0.46].forEach(z => {
    g.add(tube([-0.15, 1.0, z], [0.35, 0.92, z], 0.012, frameM));
    const sc = mesh(new THREE.TorusGeometry(0.07, 0.01, 6, 16, Math.PI * 1.5), frameM, 0.12, 1.04, z); g.add(sc);
    g.add(mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 14), frameM, -0.08, 1.06, z));
  });
  // folding canopy (black fabric) on curved bows
  const fabric = new THREE.MeshStandardMaterial({ color: '#232321', roughness: 0.95, side: THREE.DoubleSide, flatShading: true });
  const canopy = mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.0, 14, 1, true, Math.PI / 2 + 0.35, Math.PI / 2 - 0.4), fabric);
  canopy.rotation.x = Math.PI / 2; canopy.position.set(-0.15, 0.85, 0); g.add(canopy);
  const edge = mesh(new THREE.BoxGeometry(0.06, 0.04, 1.02), M('#b8a88a', 0.8), 0.6, 1.12, 0); g.add(edge);
  [-0.49, 0.49].forEach(z => { const bow = mesh(new THREE.TorusGeometry(0.8, 0.012, 6, 16, Math.PI / 2 - 0.4), frameM, -0.15, 0.85, z); bow.rotation.z = 0.35; g.add(bow); });
  [-0.48, 0.48].forEach(z => g.add(tube([-0.12, 0.98, z], [-0.14, 1.64, z], 0.012, frameM)));
  // rear cycle part: frame, saddle, handlebar, chain guard, mud guard
  g.add(tube([-0.15, 0.45, 0], [-1.05, RR, 0], 0.025, frameM));
  g.add(tube([-0.15, 0.95, 0], [-0.75, 0.98, 0], 0.025, frameM));
  g.add(tube([-0.75, 0.98, 0], [-1.05, RR, 0], 0.025, frameM));
  g.add(tube([-0.75, 0.98, 0], [-0.6, 0.45, 0], 0.025, frameM));
  g.add(tube([-0.6, 0.45, 0], [-1.05, RR, 0], 0.02, frameM));
  const saddle = mesh(new THREE.BoxGeometry(0.24, 0.06, 0.16), M('#1a1a1a', 0.7), -0.78, 1.06, 0); g.add(saddle);
  g.add(tube([-0.2, 0.98, -0.3], [-0.2, 0.98, 0.3], 0.014, frameM));
  g.add(tube([-0.2, 0.98, 0], [-0.25, 0.85, 0], 0.016, frameM));
  // pedals + crank
  g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 16), rust, -0.6, 0.45, 0.04).rotateX(Math.PI / 2));
  [-1, 1].forEach(sd => g.add(mesh(new THREE.BoxGeometry(0.1, 0.02, 0.08), M('#222'), -0.6 + sd * 0.12, 0.45 - sd * 0.08, sd * 0.12)));
  const mud = mesh(new THREE.TorusGeometry(RR + 0.04, 0.03, 4, 12, Math.PI * 0.6), rust, -1.05, RR, 0); mud.rotation.z = Math.PI * 0.2; mud.scale.z = 1.6; g.add(mud);
  // reflector + bell
  g.add(mesh(new THREE.BoxGeometry(0.02, 0.05, 0.06), S('#c32a1f', 0.2), -1.4, 0.55, 0));
  return g;
}
