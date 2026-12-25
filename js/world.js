// The Ambon loop: brede straat (1) → winkelstraat (2) → strandweg (3) → druk kruispunt (4)
import * as THREE from 'three';
import * as L from './lib.js';
import { buildBus } from './model.js';
import { buildBecak, buildScooter } from './vehicles.js';
import { person, randomPerson, seedPeople } from './people.js';

const { M, box, cyl, rnd, pick } = L;
export const ROAD_Y = 0.15, WALK_Y = 0.29;

// road layout (metres). x = east, z = south. Loop is driven clockwise: north on 1, east on 2, south on 3, west on 4.
export const R = {
  w1: { x: -87, w: 9 }, n2: { z: -70, w: 6.5 }, e3: { x: 87, w: 8 }, s4: { z: 67, w: 9 }, side: { x: 0, w: 7, z1: 110 }
};
const SW = 2.5; // sidewalk width

// ---------- road surface with a few real potholes ----------
function roadSurface(root, cx, cz, len, wid, vertical, holesWorld) {
  const g = new THREE.Group(); g.position.set(cx, ROAD_Y, cz); g.rotation.y = vertical ? Math.PI / 2 : 0; root.add(g);
  // world → local: horizontal: (x-cx, z-cz); vertical (rotY=π/2): local x = -(z-cz), local z = x-cx
  const holes = holesWorld.map(h => ({ ...h, x: vertical ? -(h.z - cz) : h.x - cx, z: vertical ? h.x - cx : h.z - cz, ph: [rnd() * 6, rnd() * 6, rnd() * 6] }));
  const SX = Math.round(len * 3), SY = Math.round(wid * 4);
  const geo = new THREE.PlaneGeometry(len, wid, SX, SY); const p = geo.attributes.position;
  // denser grid around holes is not needed at this size; a hole is ~3-5 cells wide
  const col = new Float32Array(p.count * 3).fill(1);
  for (let i = 0; i < p.count; i++) {
    const lx = p.getX(i), lz = -p.getY(i); let dz = 0, shade = 1;
    holes.forEach(hl => {
      const s = hl.s || 1.4, dx = (lx - hl.x) / s, dd = lz - hl.z, a = Math.atan2(dd, dx);
      const rr = hl.r * (1 + 0.22 * Math.sin(3 * a + hl.ph[0]) + 0.14 * Math.sin(5 * a + hl.ph[1]));
      const d = Math.hypot(dx, dd);
      if (d < rr) { const t = Math.min(1, (rr - d) / 0.12); dz = Math.min(dz, -hl.depth * t); shade = Math.min(shade, 1 - 0.5 * t); }
      else if (d < rr + 0.35) shade = Math.min(shade, 0.85 + 0.15 * (d - rr) / 0.35);
    });
    p.setZ(i, dz); col[i * 3] = shade; col[i * 3 + 1] = shade * 0.98; col[i * 3 + 2] = shade * 0.95;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const rt = L.roadTexture(len, wid); rt.wrapS = THREE.RepeatWrapping; rt.repeat.set(Math.max(1, Math.round(len / 30)), 1);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: rt, roughness: 0.95, vertexColors: true }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.userData.keep = true; g.add(m);
  holes.forEach(hl => {
    const s = hl.s || 1.4;
    if (hl.water) { const w = new THREE.Mesh(new THREE.CircleGeometry(hl.r * 0.8, 16), new THREE.MeshStandardMaterial({ color: '#8a9aa4', roughness: 0.03, metalness: 0.7 })); w.rotation.x = -Math.PI / 2; w.scale.x = s * 0.95; w.position.set(hl.x, -hl.depth * 0.45, hl.z); g.add(w); }
    for (let k = 0; k < 8; k++) { const a = rnd() * 6.28, rr = hl.r * (1.05 + rnd() * 0.5); const c = new THREE.Mesh(new THREE.DodecahedronGeometry(0.03 + rnd() * 0.07, 0), M(pick(['#5a5650', '#7a766e', '#45423d']))); c.scale.y = 0.5; c.position.set(hl.x + Math.cos(a) * rr * s, 0.02, hl.z + Math.sin(a) * rr); c.castShadow = true; g.add(c); }
  });
  // road bed underneath (top below the deepest hole)
  const bed = box(g, len, 0.3, wid, M('#3a352e'), 0, -ROAD_Y - 0.15 + 0.0, 0, false); bed.position.y = -ROAD_Y - 0.15 + 0.01;
}
function walk(root, x0, x1, z0, z1, tufts) {
  const w = x1 - x0, d = z1 - z0;
  const b = box(root, w, WALK_Y, d, M('#b9b4a8', 0.95), (x0 + x1) / 2, WALK_Y / 2, (z0 + z1) / 2, false); b.receiveShadow = true;
  // weeds along the kerb
  const n = Math.round(Math.max(w, d) / 3); for (let i = 0; i < n; i++) if (rnd() < 0.5) tufts.push(w > d ? [x0 + rnd() * w, rnd() > 0.5 ? z0 + 0.05 : z1 - 0.05, 0.7] : [rnd() > 0.5 ? x0 + 0.05 : x1 - 0.05, z0 + rnd() * d, 0.7]);
}

// row of buildings whose fronts stand on a line. dir: unit vector along the row; n: facing direction (towards the road)
function row(root, p0, dir, len, n, depth, opts = {}) {
  const rotY = Math.atan2(n[0], n[1]); let s = 0; const lots = [];
  while (s < len - 2.5) {
    const w = Math.min(len - s, (opts.wMin || 4.5) + rnd() * (opts.wVar || 5));
    const cx = p0[0] + dir[0] * (s + w / 2) - n[0] * depth / 2, cz = p0[1] + dir[1] * (s + w / 2) - n[1] * depth / 2;
    if (rnd() < (opts.lot ?? 0.15)) lots.push([cx, cz, w, depth]);
    else L.building(root, cx, cz, w, depth, (opts.fMin || 1) + Math.floor(rnd() * (opts.fVar || 4)), rotY, { adChance: 0.35, open: rnd() > 0.55 });
    s += w + 0.2 + (rnd() < 0.2 ? 1 + rnd() * 2 : 0);
  }
  lots.forEach(([cx, cz, w, d]) => { const hw = Math.abs(dir[0]) > 0.5 ? w / 2 : d / 2, hd = Math.abs(dir[0]) > 0.5 ? d / 2 : w / 2; L.jungle(root, cx - hw, cx + hw, cz - hd, cz + hd, Math.round(w)); });
}

// ---------- beach stall (Natsepa style) ----------
function beachStall(root, x, z, rotY) {
  const g = new THREE.Group(); g.position.set(x, 0.25, z); g.rotation.y = rotY; root.add(g);
  const roofCol = pick(['#2f6fb0', '#d24b3a', '#2e9d50', '#e8c94a', '#3e8f8a']);
  [[-1.4, -1.1], [1.4, -1.1], [-1.4, 1.1], [1.4, 1.1]].forEach(([a, b]) => box(g, 0.1, 2.2, 0.1, M('#7a5a3a'), a, 1.1, b));
  const roofMat = new THREE.MeshStandardMaterial({ map: corrugated(roofCol), roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide });
  const roof = box(g, 3.2, 0.05, 2.8, roofMat, 0, 2.3, 0); roof.rotation.x = 0.12;
  box(g, 2.6, 0.06, 0.8, M('#8a6a4a'), 0, 0.8, -0.6); [[-1.2, -0.9], [1.2, -0.9], [-1.2, -0.3], [1.2, -0.3]].forEach(([a, b]) => box(g, 0.06, 0.8, 0.06, M('#5a4430'), a, 0.4, b, false));
  for (let i = 0; i < 10; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 0), M(pick(['#5f8f2e', '#6f9a35', '#d9a62e', '#f08a24']), 0.7)); c.position.set(-1 + i * 0.22, 0.95, -0.6 + (rnd() - 0.5) * 0.3); c.castShadow = true; g.add(c); }
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 0), M('#5f8f2e', 0.7)); c.position.set(1.7 + (i % 2) * 0.3, 0.15 + Math.floor(i / 2) * 0.12, -0.8 + Math.floor(i / 2) * 0.25); g.add(c); }
  box(g, 2.4, 0.08, 0.4, M('#9a7a5a'), 0, 0.45, 0.8); [[-1.1], [1.1]].forEach(([a]) => box(g, 0.08, 0.45, 0.35, M('#7a5a3a'), a, 0.22, 0.8, false));
  // plastic banner with an ad
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.7), new THREE.MeshStandardMaterial({ map: L.adTexture(Math.floor(rnd() * 3)), roughness: 0.6, side: THREE.DoubleSide })); ban.position.set(0, 1.85, -1.12); ban.rotation.y = Math.PI; g.add(ban);
  if (rnd() > 0.4) L.stool(g, -0.6, 0.0, pick(['#d33b3b', '#2f6fb0', '#2e9d50']));
  if (rnd() > 0.3) { const v = randomPerson({ walk: 0, bag: null }); v.position.set(0.6, 0, -1.3); g.add(v); }
}
const CORR = {};
function corrugated(col) { return CORR[col] || (CORR[col] = L.cv(64, 64, (x, w, h) => { x.fillStyle = col; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 8) { x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(i, 0, 3, h); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(i + 4, 0, 2, h); } x.fillStyle = 'rgba(120,60,30,0.3)'; x.fillRect(0, h - 8, w, 8); })); }
function boat(root, x, z, rotY, col) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; root.add(g);
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.25, 5, 8, 1, false, 0, Math.PI), M(col, 0.6)); hull.rotation.z = Math.PI / 2; hull.rotation.x = Math.PI; hull.position.y = 0.25; hull.scale.z = 1.3; g.add(hull);
  box(g, 5.2, 0.08, 0.15, M('#f4f1e8'), 0, 0.27, 0.6); box(g, 5.2, 0.08, 0.15, M('#f4f1e8'), 0, 0.27, -0.6);
  [-1, 1].forEach(sd => { const o = line3(g, [0, 0.3, sd * 0.6], [0, 0.1, sd * 2.0], 0.04, M('#6a5a40')); });
  g.userData.bob = { x, z, ph: rnd() * 6 }; return g;
}
function line3(p, a, b, r, m) { return L.line(p, a, b, r, m); }

// ---------- build ----------
export function buildWorld(scene) {
  L.setSeed(7); seedPeople(11);
  const root = new THREE.Group(); scene.add(root);
  const dyn = new THREE.Group(); scene.add(dyn);    // things that are not merged (animated)
  const { w1, n2, e3, s4, side } = R;
  const W1x0 = w1.x - w1.w / 2, W1x1 = w1.x + w1.w / 2, N2z0 = n2.z - n2.w / 2, N2z1 = n2.z + n2.w / 2;
  const E3x0 = e3.x - e3.w / 2, E3x1 = e3.x + e3.w / 2, S4z0 = s4.z - s4.w / 2, S4z1 = s4.z + s4.w / 2;
  const holes = [
    { x: -88.2, z: 22, r: 0.55, depth: 0.12, water: true }, { x: -85.8, z: -28, r: 0.4, depth: 0.1 },
    { x: -38, z: -69.3, r: 0.5, depth: 0.12 }, { x: 28, z: -71, r: 0.38, depth: 0.1, water: true },
    { x: 88.5, z: -34, r: 0.6, depth: 0.13, water: true, s: 1.6 }, { x: 85.6, z: 28, r: 0.42, depth: 0.1 },
    { x: 42, z: 68.6, r: 0.55, depth: 0.12 }, { x: -48, z: 65.8, r: 0.65, depth: 0.13, water: true }
  ];
  const inRect = (h, x0, x1, z0, z1) => h.x > x0 && h.x < x1 && h.z > z0 && h.z < z1;
  // roads (each corner square belongs to the north/south road)
  roadSurface(root, w1.x, (N2z1 + S4z0) / 2, S4z0 - N2z1, w1.w, true, holes.filter(h => inRect(h, W1x0, W1x1, N2z1, S4z0)));
  roadSurface(root, e3.x, (N2z1 + S4z0) / 2, S4z0 - N2z1, e3.w, true, holes.filter(h => inRect(h, E3x0, E3x1, N2z1, S4z0)));
  roadSurface(root, (W1x0 + E3x1) / 2, n2.z, E3x1 - W1x0, n2.w, false, holes.filter(h => inRect(h, W1x0, E3x1, N2z0, N2z1)));
  roadSurface(root, (W1x0 + E3x1) / 2, s4.z, E3x1 - W1x0, s4.w, false, holes.filter(h => inRect(h, W1x0, E3x1, S4z0, S4z1)));
  roadSurface(root, side.x, (S4z1 + side.z1) / 2, side.z1 - S4z1, side.w, true, []);

  // sidewalks (driveable, a bit higher)
  const tufts = [], walks = [];
  const addWalk = (x0, x1, z0, z1) => { walk(root, x0, x1, z0, z1, tufts); walks.push([x0, x1, z0, z1]); };
  addWalk(W1x0 - SW, W1x0, N2z0 - SW, S4z1 + SW);           // 1 west (outer)
  addWalk(W1x0 - SW, E3x1, N2z0 - SW, N2z0);                // 2 north (outer)
  addWalk(E3x1, E3x1 + SW, N2z0 - SW, S4z1 + SW);           // 3 beach promenade
  addWalk(W1x0 - SW, side.x - side.w / 2, S4z1, S4z1 + SW); // 4 south (outer), gap for the side street
  addWalk(side.x + side.w / 2, E3x1, S4z1, S4z1 + SW);
  addWalk(side.x - side.w / 2 - SW, side.x - side.w / 2, S4z1 + SW, side.z1);
  addWalk(side.x + side.w / 2, side.x + side.w / 2 + SW, S4z1 + SW, side.z1);
  addWalk(W1x1, W1x1 + SW, N2z1, S4z0);                     // inner sidewalks
  addWalk(W1x1, E3x0, N2z1, N2z1 + SW);
  addWalk(E3x0 - SW, E3x0, N2z1, S4z0);
  addWalk(W1x1, E3x0, S4z0 - SW, S4z0);
  const IN = { x0: W1x1 + SW, x1: E3x0 - SW, z0: N2z1 + SW, z1: S4z0 - SW };   // inner block

  // ground
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), M('#6a6c44')); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.userData.keep = true; scene.add(ground);

  // ---- buildings ----
  row(root, [W1x0 - SW, N2z0 + 2], [0, 1], S4z1 - N2z0 - 2, [1, 0], 7, { fMin: 1, fVar: 4 });                  // 1: brede straat, west side
  row(root, [W1x0 - SW - 2, N2z0 - SW], [1, 0], E3x1 - W1x0 + 2, [0, 1], 6, { fMin: 2, fVar: 3, wMin: 3.5, wVar: 4, lot: 0.06 }); // 2 north side
  row(root, [E3x0 - SW, IN.z0], [-1, 0], IN.x1 - IN.x0, [0, -1], 6, { fMin: 2, fVar: 3, wMin: 3.5, wVar: 4, lot: 0.06 });        // 2 south side (inner)
  row(root, [side.x - side.w / 2 - 0.5, S4z1 + SW], [-1, 0], side.x - side.w / 2 - W1x0 + SW - 0.5, [0, -1], 7, { fMin: 1, fVar: 3 }); // 4 south
  row(root, [E3x1, S4z1 + SW], [-1, 0], E3x1 - side.x - side.w / 2 - 0.5, [0, -1], 7, { fMin: 1, fVar: 3 });
  row(root, [side.x - side.w / 2 - SW, side.z1], [0, -1], side.z1 - S4z1 - SW - 1, [1, 0], 6, { fMin: 1, fVar: 2 });          // side street
  row(root, [side.x + side.w / 2 + SW, S4z1 + SW + 1], [0, 1], side.z1 - S4z1 - SW - 1, [-1, 0], 6, { fMin: 1, fVar: 2 });
  row(root, [IN.x0, IN.z1], [1, 0], 50, [0, 1], 6, { fMin: 1, fVar: 2, lot: 0.3 });                                     // 4 north: a few houses
  row(root, [IN.x1 - 50, IN.z1], [1, 0], 50, [0, 1], 6, { fMin: 1, fVar: 2, lot: 0.3 });

  // ---- jungle all around and the nature block in the middle ----
  L.jungle(root, -160, W1x0 - SW - 8, -150, 150, 260);
  L.jungle(root, W1x0 - SW - 8, E3x1 + 4, -150, N2z0 - SW - 7, 260);
  L.jungle(root, -160, side.x - side.w / 2 - SW - 7, S4z1 + SW + 8, 150, 120);
  L.jungle(root, side.x + side.w / 2 + SW + 7, E3x1 + 4, S4z1 + SW + 8, 150, 120);
  L.jungle(root, IN.x0 + 1, IN.x1 - 1, IN.z0 + 8, IN.z1 - 9, 170);
  L.litter(root, IN.x0, IN.x1, IN.z0 + 8, IN.z1 - 9, 140, 0.03);
  L.hills(root, -200, -220, 220, 30); L.hills(root, 200, -220, 0, 30);
  for (let z = -60; z < 150; z += 40) L.hills(root, z, -230, -200, 30);
  grassAndPalms();
  function grassAndPalms() { for (let z = N2z1 + 4; z < S4z0 - 4; z += 9 + rnd() * 6) L.palm(root, IN.x1 + 0.5, z, 6 + rnd() * 3); }
  // wreck of the bus, overgrown, next to road 3
  const wreck = buildBus('wrak'); wreck.position.set(70, 0.05, -4); wreck.rotation.y = 0.6; root.add(wreck);
  const wt = []; for (let i = 0; i < 40; i++) wt.push([70 + (rnd() - 0.5) * 7, -4 + (rnd() - 0.5) * 5, 1.4]); L.grassTufts(root, wt);
  L.banana(root, 72.5, -1, 1.2); L.bush(root, 67, -6.5, 1.3);

  // ---- beach, stalls, sea ----
  const sandM = new THREE.MeshStandardMaterial({ color: '#d9c79a', roughness: 1 });
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(40, 300, 8, 1), sandM); sand.rotation.x = -Math.PI / 2;
  const sp = sand.geometry.attributes.position; for (let i = 0; i < sp.count; i++) { const u = (sp.getX(i) + 20) / 40; sp.setZ(i, 0.25 - u * 0.9); } sand.geometry.computeVertexNormals();
  sand.position.set(E3x1 + SW + 20, 0, 0); sand.receiveShadow = true; sand.userData.keep = true; scene.add(sand);
  box(root, 0.5, 0.75, S4z1 - N2z0 + 2 * SW, M('#a39d90'), E3x1 + SW + 0.25, 0.37, (N2z0 + S4z1) / 2);  // promenade wall
  for (let z = N2z0 + 6; z < S4z1 - 3; z += 6.5 + rnd() * 2) beachStall(root, E3x1 + SW + 3.2, z, Math.PI / 2);
  for (let z = N2z0; z < S4z1; z += 10 + rnd() * 10) L.palm(root, E3x1 + SW + 8 + rnd() * 4, z, 6 + rnd() * 3);
  L.litter(root, E3x1 + SW + 1, E3x1 + SW + 15, N2z0, S4z1, 60, 0.15);
  const seaGeo = new THREE.PlaneGeometry(260, 420, 60, 90); const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: '#3f7f8a', roughness: 0.25, metalness: 0.1, flatShading: true, transparent: true, opacity: 0.92 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(E3x1 + SW + 14 + 130, -0.12, 0); sea.userData.keep = true; dyn.add(sea);
  const seaBase = seaGeo.attributes.position.array.slice();
  const boats = [];
  [[118, -30, 0.3, '#2f6fb0'], [124, 10, -0.2, '#d24b3a'], [131, 40, 0.5, '#f4f1e8'], [116, 55, 1.2, '#2e9d50']].forEach(([x, z, r, c]) => boats.push(boat(dyn, x, z, r, c)));
  // swimmers: heads in the water
  const swimmers = [];
  for (let i = 0; i < 9; i++) { const pz = (rnd() - 0.5) * 120, px = 112 + rnd() * 8; const h = person({ skin: pick(['#7a4d31', '#6b4329', '#8a5a3b']), shirt: pick(['#E8A7B8', '#8FC7E8', '#26282b']), kid: rnd() > 0.6 }); h.position.set(px, -1.3, pz); dyn.add(h); swimmers.push({ h, ph: rnd() * 6 }); }

  // ---- street furniture, parked vehicles, vendors ----
  const colliders = [], circles = [];
  for (let z = N2z0; z < S4z1; z += 16) { L.pole(root, W1x0 - SW + 0.4, z, [1, 0]); circles.push([W1x0 - SW + 0.4, z, 0.2]); }
  for (let x = W1x0 + 10; x < E3x1; x += 16) { L.pole(root, x, N2z0 - SW + 0.4, [0, 1]); circles.push([x, N2z0 - SW + 0.4, 0.2]); }
  for (let x = W1x0 + 8; x < E3x1 - 4; x += 16) if (Math.abs(x) > 6) { L.pole(root, x, S4z1 + SW - 0.4, [0, -1]); circles.push([x, S4z1 + SW - 0.4, 0.2]); }
  for (let z = N2z0 + 8; z < S4z1; z += 16) { L.pole(root, E3x1 + SW - 0.4, z, [-1, 0]); circles.push([E3x1 + SW - 0.4, z, 0.2]); }
  // cables along the poles
  const cab = M('#222');
  [[W1x0 - SW + 0.4, N2z0, W1x0 - SW + 0.4, S4z1], [W1x0 + 10, N2z0 - SW + 0.4, E3x1, N2z0 - SW + 0.4]].forEach(([a, b, c, d]) => { for (let k = 0; k < 3; k++) L.line(root, [a, 8.2 + k * 0.2, b], [c, 8.2 + k * 0.2, d], 0.02, cab); });
  // parked scooters on the inner sidewalk of road 1, becaks along road 2
  for (let z = -56; z < 56; z += 24) for (let k = 0; k < 3; k++) { const s = buildScooter(pick(['#c0392b', '#1f3a5f', '#222', '#e0e0e0']), '#1b1b1b', { parked: true }); s.scale.setScalar(0.9); s.position.set(W1x1 + 1.2, WALK_Y, z + k * 0.9); s.rotation.y = Math.PI + 0.3; root.add(s); }
  for (let z = -56; z < 56; z += 24) colliders.push(obb(W1x1 + 1.2, z + 0.9, 0.9, 1.6, 0));
  for (let x = -64; x < 74; x += 21) { const b = buildBecak(pick(['#5d86c4', '#c9542b', '#3f8f7a'])); b.position.set(x, WALK_Y, N2z1 + 1.1); root.add(b); colliders.push(obb(x - 0.4, N2z1 + 1.1, 1.1, 0.6, 0)); }
  // vendors and people (static for now)
  const vend = [[L.gerobak, W1x0 - SW + 1.1, -40, Math.PI / 2], [L.fruitStall, W1x0 - SW + 1.0, 8, Math.PI / 2], [L.warungStand, W1x0 - SW + 1.0, 40, Math.PI / 2],
    [L.gerobak, -50, N2z0 - SW + 1.0, 0], [L.fruitStall, -10, N2z0 - SW + 0.9, 0], [L.groundSeller, 20, N2z0 - SW + 1.0, 0], [L.gerobak, 55, N2z1 + SW - 1.0, Math.PI],
    [L.warungStand, -30, S4z1 + SW - 1.0, Math.PI], [L.gerobak, 12, S4z1 + SW - 1.0, Math.PI], [L.fruitStall, side.x - side.w / 2 - SW + 1, 90, Math.PI / 2]];
  vend.forEach(([f, x, z, r]) => { const g = new THREE.Group(); g.position.y = WALK_Y; root.add(g); f(g, x, z, r); colliders.push(obb(x, z, 1.2, 1.2, 0)); });
  L.grassTufts(root, tufts);
  // posters along the route
  [[W1x0 - SW - 0.3, -15, Math.PI / 2, 3], [W1x0 - SW - 0.3, 30, Math.PI / 2, 4], [10, N2z0 - SW - 0.3, 0, 1], [-60, S4z1 + SW + 0.3, Math.PI, 0]].forEach(([x, z, r, k]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; root.add(g); L.adBoard(g, 5, 2.5, 0, 4.6, -0.6, k); [-2, 2].forEach(px => box(g, 0.14, 3.4, 0.14, M('#5a5c5e', 0.6, 0.4), px, 1.7, -0.75));
  });

  // ---- collision walls: the driveable area is roads + sidewalks ----
  const wall = (x0, x1, z0, z1) => colliders.push(obb((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0));
  wall(W1x0 - SW - 5, W1x0 - SW, N2z0 - SW - 5, S4z1 + SW + 5);
  wall(W1x0 - SW - 5, E3x1 + SW + 5, N2z0 - SW - 5, N2z0 - SW);
  wall(E3x1 + SW, E3x1 + SW + 5, N2z0 - SW - 5, S4z1 + SW + 5);
  wall(W1x0 - SW - 5, side.x - side.w / 2 - SW, S4z1 + SW, S4z1 + SW + 5);
  wall(side.x + side.w / 2 + SW, E3x1 + SW + 5, S4z1 + SW, S4z1 + SW + 5);
  wall(side.x - side.w / 2 - SW - 5, side.x - side.w / 2 - SW, S4z1 + SW, side.z1 + 5);
  wall(side.x + side.w / 2 + SW, side.x + side.w / 2 + SW + 5, S4z1 + SW, side.z1 + 5);
  wall(side.x - 10, side.x + 10, side.z1, side.z1 + 5);
  wall(IN.x0, IN.x1, IN.z0, IN.z1);

  // ---- traffic paths (Indonesia drives on the left) ----
  const lane = lanePath([[w1.x - 2.2, S4z0 - 4], [w1.x - 2.2, n2.z - 1.6], [e3.x + 2, n2.z - 1.6], [e3.x + 2, s4.z + 2.2], [w1.x - 2.2, s4.z + 2.2]], 7);
  const edge = lanePath([[w1.x - 3.4, S4z0 - 4], [w1.x - 3.4, n2.z - 2.5], [e3.x + 3.1, n2.z - 2.5], [e3.x + 3.1, s4.z + 3.4], [w1.x - 3.4, s4.z + 3.4]], 6);
  const back = lanePath([[w1.x + 2.2, n2.z + 1.6], [w1.x + 2.2, s4.z - 2.2], [e3.x - 2, s4.z - 2.2], [e3.x - 2, n2.z + 1.6]], 7);
  const backEdge = lanePath([[w1.x + 3.3, n2.z + 2.4], [w1.x + 3.3, s4.z - 3.3], [e3.x - 3.0, s4.z - 3.3], [e3.x - 3.0, n2.z + 2.4]], 6);
  const sideIn = lanePath([[side.x - 1.75, side.z1 - 1], [side.x - 1.75, s4.z + 2.2], [w1.x - 2.2 + 12, s4.z + 2.2]], 5, false);
  const sideOut = lanePath([[w1.x + 14, s4.z - 2.2], [side.x + 1.75, s4.z - 2.2], [side.x + 1.75, side.z1 - 1]], 5, false);

  // ---- destinations (sign on the pavement, stop zone on the left lane) ----
  const dests = [
    { name: 'Gereja', x: w1.x - 2.2, z: -40, sx: W1x0 - SW + 0.6, sz: -40, r: Math.PI / 2 },
    { name: 'Sekolah', x: w1.x - 2.2, z: 30, sx: W1x0 - SW + 0.6, sz: 30, r: Math.PI / 2 },
    { name: 'Pasar Mardika', x: -20, z: n2.z - 1.6, sx: -20, sz: N2z0 - SW + 0.6, r: 0 },
    { name: 'Rumah Sakit', x: 50, z: n2.z - 1.6, sx: 50, sz: N2z0 - SW + 0.6, r: 0 },
    { name: 'Pantai Natsepa', x: e3.x + 2, z: -15, sx: E3x1 + SW - 0.6, sz: -15, r: -Math.PI / 2 },
    { name: 'Pelabuhan', x: e3.x + 2, z: 45, sx: E3x1 + SW - 0.6, sz: 45, r: -Math.PI / 2 },
    { name: 'Masjid Raya', x: 30, z: s4.z + 2.2, sx: 30, sz: S4z1 + SW - 0.6, r: Math.PI },
    { name: 'Terminal', x: -45, z: s4.z + 2.2, sx: -45, sz: S4z1 + SW - 0.6, r: Math.PI }
  ];
  dests.forEach((d, i) => {
    const g = new THREE.Group(); g.position.set(d.sx, WALK_Y, d.sz); g.rotation.y = d.r; root.add(g);
    cyl(g, 0.05, 0.05, 2.6, M('#5a5c5e', 0.5, 0.5), 0, 1.3, 0, 6);
    const tex = L.cv(512, 128, (x, w, h) => { x.fillStyle = '#1f6b4a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#f4f1e8'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = '#f4f1e8'; x.font = 'bold 58px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(d.name.toUpperCase(), w / 2, h / 2 + 3); });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.45), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, side: THREE.DoubleSide })); sign.position.set(0, 2.4, 0.06); g.add(sign);
    circles.push([d.sx, d.sz, 0.15]);
  });

  // ---- spots where people wait for an angkot (kerb side, facing the road) ----
  const waits = [
    [E3x1 + 0.5, -50, -Math.PI / 2], [E3x1 + 0.5, -25, -Math.PI / 2], [E3x1 + 0.5, 5, -Math.PI / 2], [E3x1 + 0.5, 32, -Math.PI / 2], [E3x1 + 0.5, 55, -Math.PI / 2],
    [W1x0 - 0.5, 10, Math.PI / 2], [W1x0 - 0.5, -55, Math.PI / 2], [-55, N2z0 - 0.5, 0], [10, N2z0 - 0.5, 0], [60, S4z1 + 0.5, Math.PI], [-20, S4z1 + 0.5, Math.PI], [side.x - side.w / 2 - 0.5, 95, Math.PI / 2]
  ].map(([x, z, r]) => ({ x, z, r }));

  return {
    colliders, circles, walks, holes, lane, edge, back, backEdge, sideIn, sideOut, dests, waits,
    start: { x: w1.x - 2.2, z: 52, heading: Math.PI / 2 },
    update(t) {
      const a = sea.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) { const x = seaBase[i * 3], y = seaBase[i * 3 + 1]; a.array[i * 3 + 2] = Math.sin(x * 0.18 + t * 1.1) * 0.12 + Math.sin(y * 0.11 + t * 0.7) * 0.1; }
      a.needsUpdate = true; sea.geometry.computeVertexNormals();
      boats.forEach(b => { const u = b.userData.bob; b.position.y = Math.sin(t * 1.2 + u.ph) * 0.08; b.rotation.z = Math.sin(t * 0.9 + u.ph) * 0.04; });
      swimmers.forEach(s => { s.h.position.y = -1.32 + Math.sin(t * 1.5 + s.ph) * 0.05; });
    },
    root
  };
}

export function obb(x, z, hx, hz, a) { return { x, z, hx, hz, a }; }

// closed path through corner points with rounded corners; returns sampler by distance
function lanePath(pts, rad, closed = true) {
  const out = []; const n = pts.length;
  for (let i = 0; i < n; i++) {
    if (!closed && (i === 0 || i === n - 1)) { out.push(pts[i]); continue; }
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
    const d0 = norm([p1[0] - p0[0], p1[1] - p0[1]]), d1 = norm([p2[0] - p1[0], p2[1] - p1[1]]);
    const a = [p1[0] - d0[0] * rad, p1[1] - d0[1] * rad], b = [p1[0] + d1[0] * rad, p1[1] + d1[1] * rad];
    for (let k = 0; k <= 8; k++) { const t = k / 8; const q0 = lerp(a, p1, t), q1 = lerp(p1, b, t); out.push(lerp(q0, q1, t)); }
  }
  const m = closed ? out.length : out.length - 1;
  const cum = [0]; for (let i = 1; i <= m; i++) { const p = out[i - 1], q = out[i % out.length]; cum.push(cum[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const total = cum[cum.length - 1];
  return {
    total, points: out, closed,
    at(s) {
      s = closed ? ((s % total) + total) % total : Math.min(Math.max(s, 0), total - 1e-6); let i = 1; while (cum[i] < s) i++;
      const p = out[i - 1], q = out[i % out.length], t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
      return { x: p[0] + (q[0] - p[0]) * t, z: p[1] + (q[1] - p[1]) * t, dx: q[0] - p[0], dz: q[1] - p[1] };
    }
  };
  function norm(v) { const l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l]; }
  function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
}
