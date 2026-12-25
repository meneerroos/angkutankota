// Low-poly Moluccan people. Limbs and faces are separate groups so the game can animate them.
import * as THREE from 'three';
const MC = new Map();
const M = (c, r = 0.8) => { const k = c + r; if (!MC.has(k)) MC.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, flatShading: true })); return MC.get(k); };

export function person(o = {}) {
  const {
    skin = '#7a4d31', shirt = '#E8A7B8', pants = '#5b7ea6', hair = '#18120f', female = false, kid = false,
    shorts = false, longHair = false, longSleeve = false, hijab = null, gamis = null, bag = null, shades = false
  } = o;
  const g = new THREE.Group(); const s = kid ? 0.66 : female ? 0.84 : 0.88;
  const mk = (parent, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; parent.add(m); return m; };
  const add = (...a) => mk(g, ...a);
  const sk = M(skin), sh = M(shirt), pa = M(pants), ha = M(hair, 0.6), dark = M('#140f0c', 0.4);
  const slip = M(['#2b6fb0', '#1d1d1d', '#c9452f'][Math.floor(Math.abs(skin.charCodeAt(3) - 48)) % 3]);
  const sleeve = gamis ? M(gamis) : sh;
  const parts = {};
  // legs: pivot at the hip
  [-1, 1].forEach(sd => {
    const leg = new THREE.Group(); leg.name = sd < 0 ? 'legL' : 'legR'; leg.position.set(sd * 0.1, 0.84, 0); g.add(leg); parts[leg.name] = leg;
    mk(leg, new THREE.CylinderGeometry(0.075, 0.065, 0.82, 6), shorts ? sk : pa, 0, -0.41, 0);
    if (shorts) mk(leg, new THREE.CylinderGeometry(0.085, 0.08, 0.32, 6), pa, 0, -0.12, 0);
    mk(leg, new THREE.BoxGeometry(0.11, 0.025, 0.24), slip, 0, -0.828, 0.04);
  });
  if (gamis) add(new THREE.CylinderGeometry(0.19, 0.3, 1.32, 9), M(gamis), 0, 0.78, 0, 1, 1, 0.8);
  else add(new THREE.CylinderGeometry(female ? 0.19 : 0.21, female ? 0.2 : 0.18, 0.62, 7), sh, 0, 1.14, 0, 1, 1, 0.62);
  // arms: pivot at the shoulder
  [-1, 1].forEach(sd => {
    const arm = new THREE.Group(); arm.name = sd < 0 ? 'armL' : 'armR'; arm.position.set(sd * 0.27, 1.4, 0); g.add(arm); parts[arm.name] = arm;
    mk(arm, new THREE.CylinderGeometry(0.07, 0.065, 0.2, 6), sleeve, 0, -0.06, 0).rotation.z = sd * 0.12;
    mk(arm, new THREE.CylinderGeometry(0.055, 0.045, 0.55, 6), longSleeve || gamis ? sleeve : sk, sd * 0.03, -0.4, 0).rotation.z = sd * 0.06;
    mk(arm, new THREE.IcosahedronGeometry(0.055, 0), sk, sd * 0.04, -0.7, 0);
    if (bag && sd === 1) {
      mk(arm, new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshStandardMaterial({ color: bag, roughness: 0.35, flatShading: true }), 0.06, -0.9, 0, 0.9, 1.25, 0.7);
      mk(arm, new THREE.TorusGeometry(0.045, 0.008, 4, 8), M(bag, 0.4), 0.05, -0.73, 0).rotation.y = Math.PI / 2;
    }
  });
  // head
  add(new THREE.CylinderGeometry(0.055, 0.06, 0.1, 6), hijab ? M(hijab) : sk, 0, 1.49, 0);
  add(new THREE.IcosahedronGeometry(0.135, 1), sk, 0, 1.66, 0, 0.92, 1.12, 0.98);
  const nose = add(new THREE.ConeGeometry(0.038, 0.075, 4), sk, 0, 1.64, 0.13); nose.rotation.x = Math.PI / 2 + 0.25; nose.scale.set(1.75, 1.3, 1.5);
  [-1, 1].forEach(sd => {
    add(new THREE.SphereGeometry(0.022, 10, 8), M('#f4efe6', 0.3), sd * 0.05, 1.695, 0.112, 1.2, 0.8, 0.5);
    add(new THREE.SphereGeometry(0.014, 10, 8), dark, sd * 0.05, 1.695, 0.122);
    if (!hijab) add(new THREE.SphereGeometry(0.025, 6, 4), sk, sd * 0.13, 1.66, 0, 0.5, 1, 0.8);
  });
  // calm and angry faces (the game toggles them)
  const calm = new THREE.Group(); calm.name = 'calm'; g.add(calm); parts.calm = calm;
  const angry = new THREE.Group(); angry.name = 'angry'; angry.visible = false; g.add(angry); parts.angry = angry;
  [-1, 1].forEach(sd => { mk(calm, new THREE.BoxGeometry(0.06, 0.012, 0.02), ha, sd * 0.052, 1.735, 0.118).rotation.z = -sd * 0.12; });
  mk(calm, new THREE.BoxGeometry(0.07, 0.014, 0.02), M('#6b3a2e'), 0, 1.575, 0.125);
  const red = M(new THREE.Color(skin).lerp(new THREE.Color('#d0281e'), 0.5).getStyle());
  mk(angry, new THREE.IcosahedronGeometry(0.135, 1), red, 0, 1.66, 0.006, 0.93, 1.13, 0.99);
  const n2 = mk(angry, new THREE.ConeGeometry(0.038, 0.075, 4), red, 0, 1.64, 0.132); n2.rotation.x = Math.PI / 2 + 0.25; n2.scale.set(1.75, 1.3, 1.5);
  [-1, 1].forEach(sd => {
    mk(angry, new THREE.SphereGeometry(0.022, 10, 8), M('#f4efe6', 0.3), sd * 0.05, 1.695, 0.118, 1.2, 0.8, 0.5);
    mk(angry, new THREE.SphereGeometry(0.014, 10, 8), dark, sd * 0.05, 1.695, 0.128);
    mk(angry, new THREE.BoxGeometry(0.06, 0.018, 0.02), ha, sd * 0.052, 1.725, 0.126).rotation.z = sd * 0.45;
  });
  mk(angry, new THREE.BoxGeometry(0.075, 0.035, 0.02), M('#2a0e0a'), 0, 1.575, 0.131);
  mk(angry, new THREE.BoxGeometry(0.06, 0.008, 0.022), M('#f4efe6'), 0, 1.588, 0.133);
  const am = M('#e0201a', 1);
  [0, 1, 2, 3].forEach(k => { const b = mk(angry, new THREE.BoxGeometry(0.09, 0.025, 0.02), am, 0.12 + (k % 2 ? 0.05 : -0.05) * (k < 2 ? 1 : -1), 2.0 + (k < 2 ? 0.05 : -0.05), 0.05); b.rotation.z = k < 2 ? 0.6 : -0.6; if (k % 2) b.rotation.z *= -1; });
  if (shades) {
    const fr = M('#141414', 0.3), ln = new THREE.MeshStandardMaterial({ color: '#2a2e30', roughness: 0.05, metalness: 0.6, flatShading: true });
    [-1, 1].forEach(sd => {
      const l = add(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 6), ln, sd * 0.052, 1.695, 0.136); l.rotation.x = Math.PI / 2; l.scale.set(1.15, 1, 0.8);
      const f = add(new THREE.CylinderGeometry(0.042, 0.042, 0.01, 6), fr, sd * 0.052, 1.695, 0.13); f.rotation.x = Math.PI / 2; f.scale.set(1.15, 1, 0.82);
      add(new THREE.BoxGeometry(0.012, 0.014, 0.14), fr, sd * 0.118, 1.705, 0.06);
    });
    add(new THREE.BoxGeometry(0.03, 0.012, 0.012), fr, 0, 1.705, 0.138);
  }
  if (hijab) {
    const hm = new THREE.MeshStandardMaterial({ color: hijab, roughness: 0.8, side: THREE.DoubleSide });
    let hood = new THREE.SphereGeometry(0.15, 28, 20).toNonIndexed();
    const hp = hood.attributes.position, keep = [];
    for (let i = 0; i < hp.count; i += 3) {
      let cx = 0, cy = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += hp.getX(i + k) / 3; cy += hp.getY(i + k) / 3; cz += hp.getZ(i + k) / 3; }
      const inFace = cz > 0.02 && (cx / 0.084) ** 2 + ((cy + 0.025) / 0.108) ** 2 < 1;
      if (!inFace && cy > -0.16) for (let k = 0; k < 3; k++) keep.push(hp.getX(i + k), hp.getY(i + k), hp.getZ(i + k));
    }
    hood = new THREE.BufferGeometry(); hood.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)); hood.computeVertexNormals();
    add(hood, hm, 0, 1.675, -0.012, 0.98, 1.12, 1.02);
    const Lc = gamis ? 0.5 : 0.38;
    const prof = [[0.1, 0.03], [0.125, -0.03], [0.175, -0.1], [0.215, -0.18], [0.235, -Lc * 0.8], [0.225, -Lc], [0.205, -Lc - 0.012]].map(([r, y]) => new THREE.Vector2(r, y));
    add(new THREE.LatheGeometry(prof, 28), hm, 0, 1.56, -0.01, 1, 1, 0.72);
  } else if (longHair) {
    add(new THREE.IcosahedronGeometry(0.145, 1), ha, 0, 1.74, -0.045, 0.97, 0.8, 0.95);
    add(new THREE.BoxGeometry(0.27, 0.36, 0.1), ha, 0, 1.53, -0.09);
  } else {
    add(new THREE.IcosahedronGeometry(0.145, 1), ha, 0, 1.74, -0.045, 0.97, 0.8, 0.95);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; add(new THREE.IcosahedronGeometry(0.04, 0), ha, Math.cos(a) * 0.1, 1.79 + (i % 2) * 0.02, Math.sin(a) * 0.1 - 0.05); }
  }
  g.scale.setScalar(s);
  g.userData.parts = parts;
  return g;
}

let seed = 3; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
const SKINS = ['#a8724a', '#8a5a3b', '#7a4d31', '#6b4329', '#4e3020', '#3a2418'];
const SHIRTS = ['#E8A7B8', '#8FC7E8', '#2E8A57', '#7a8590', '#26282b', '#f1efe8', '#c94a5a', '#d9a62e'];
const PANTS = ['#5b7ea6', '#2f3b58', '#3a3f47', '#6a88ab', '#2a2c30'];
const BAGS = ['#f4f4f0', '#2f2f2f', '#d33b3b', '#2f6fb0'];
export function randomOpts(extra = {}) {
  const female = rnd() > 0.5, kid = rnd() > 0.85, r = rnd();
  const base = { skin: SKINS[Math.floor(rnd() * 6)], shirt: SHIRTS[Math.floor(rnd() * 8)], pants: PANTS[Math.floor(rnd() * 5)], female, kid, shorts: !female && rnd() > 0.6, longHair: female && rnd() > 0.3, longSleeve: rnd() > 0.6, bag: rnd() > 0.6 ? BAGS[Math.floor(rnd() * 4)] : null, shades: rnd() > 0.82 };
  if (female && r > 0.65) { base.hijab = ['#1f2a44', '#e9dfc9', '#6b2e3a', '#2e5a4a', '#111', '#c96a72'][Math.floor(rnd() * 6)]; if (r > 0.85 && !kid) base.gamis = ['#1f2a44', '#3b2b3e', '#2e4a5a'][Math.floor(rnd() * 3)]; }
  return Object.assign(base, extra);
}
export function randomPerson(extra = {}) { return person(randomOpts(extra)); }
export function seedPeople(n) { seed = n; }
