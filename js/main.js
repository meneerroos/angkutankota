// Angkutan Kota – rijden, passagiers, rupiah, verkeer, voetgangers, dag en nacht
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/addons/RoomEnvironment.js';
import { buildBus } from './model.js';
import { buildScooter, buildGrab, buildBecak } from './vehicles.js';
import { person, randomOpts, seedPeople } from './people.js';
import { buildWorld, ROAD_Y, WALK_Y } from './world.js';
import { mergeWorld, mergeVehicle, mergePerson, nightMaterials } from './merge.js';

const $ = id => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.85;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('game').appendChild(renderer.domElement);

const DAY_SKY = new THREE.Color('#9fb6c4'), NIGHT_SKY = new THREE.Color('#0d1626');
const scene = new THREE.Scene(); scene.background = DAY_SKY.clone(); scene.fog = new THREE.Fog(DAY_SKY.clone(), 70, 230);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
const sun = new THREE.DirectionalLight('#ffe6c4', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 120 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
const hemi = new THREE.HemisphereLight('#a9bccb', '#5f6445', 0.5);
scene.add(sun, sun.target, hemi);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 600);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

// ---------- game state ----------
const FARE = 5000, HIT_FINE = 10000, SEATS = 8;
const game = { money: 0, riders: [], delivered: 0 };
let world, player, nightMats = [], traffic = [], walkers = [], waiting = [], exiting = [], headlight;
const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)];
const fmt = n => (n < 0 ? '−' : '') + 'Rp ' + Math.abs(n).toLocaleString('id-ID');

// ---------- loading ----------
const bar = $('bar');
async function step(p, f) { bar.style.width = p + '%'; await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); return f(); }
async function load() {
  world = await step(5, () => buildWorld(scene));
  await step(45, () => mergeWorld(world.root, 120));
  nightMats = nightMaterials(world.root);
  const P = await step(60, () => prototypes());
  await step(75, () => {
    player = makeCar(P.bus.clone(), world.start.x, world.start.z, world.start.heading); player.wheels = P.busWheels(player.g);
    scene.add(player.g);
    headlight = new THREE.SpotLight('#fff2d0', 0, 45, 0.55, 0.5, 1.2); headlight.position.set(2.2, 0.9, 0); headlight.target.position.set(12, 0, 0); player.g.add(headlight, headlight.target);
    spawnTraffic(P);
  });
  await step(88, () => { seedPeople(21); spawnWalkers(); spawnWaiting(); });
  await step(100, () => renderer.compile(scene, camera));
  $('loading').classList.add('done'); $('start').classList.remove('hidden');
  updateCam(1, true); hud();
  requestAnimationFrame(loop);
}
function prototypes() {
  const headMat = new THREE.MeshStandardMaterial({ color: '#f4f1e0', emissive: '#fff4c8', emissiveIntensity: 0, roughness: 0.3 }); headMat.userData.night = 'head';
  const tailMat = new THREE.MeshStandardMaterial({ color: '#8a1010', emissive: '#ff2010', emissiveIntensity: 0, roughness: 0.4 }); tailMat.userData.night = 'tail';
  const lights = (g, fx, rx, y, w, small) => { [-w, w].forEach(z => { const h = new THREE.Mesh(new THREE.BoxGeometry(0.04, small ? 0.08 : 0.12, small ? 0.08 : 0.22), headMat); h.position.set(fx, y, z); g.add(h); if (!small) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.1), tailMat); t.position.set(rx, y + 0.1, z); g.add(t); } }); };
  const busSrc = buildBus('nieuw'); lights(busSrc, 2.33, -2.29, 0.72, 0.62);
  const bus = mergeVehicle(busSrc);
  const wheelInfo = bus.userData.wheels.map(w => ({ front: w.front, idx: bus.children.indexOf(w.pivot) }));
  const scooterRider = (col) => { const g = new THREE.Group(); const s = buildScooter(col, '#1b1b1b'); s.scale.setScalar(0.9); g.add(s); lights(g, 0.68, -0.8, 0.86, 0, true);
    const r = person(randomOpts({ kid: false, gamis: null, bag: null })); r.scale.multiplyScalar(0.9); r.position.set(-0.2, 0.12, 0); r.rotation.y = Math.PI / 2; r.userData.parts.legL.rotation.x = -1.3; r.userData.parts.legR.rotation.x = -1.3; r.userData.parts.armL.rotation.x = -1.0; r.userData.parts.armR.rotation.x = -1.0;
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: pick(['#26282b', '#f1efe8', '#c0392b', '#2f6fb0']), roughness: 0.3 })); helm.position.set(0, 1.72, -0.01); r.add(helm);
    g.add(r); return mergeVehicle(g); };
  const grab = (p) => { const g = buildGrab(p ? { passenger: { shirt: pick(['#E8A7B8', '#8FC7E8', '#c94a5a', '#7a8590']), pants: pick(['#2f3b58', '#3a3f47']), helmet: pick(['#f1efe8', '#26282b']), longSleeve: rnd() > 0.5 } } : {}); lights(g, 0.68, -0.8, 0.86, 0, true); return mergeVehicle(g); };
  const becak = (c) => { const b = buildBecak(c); const r = person(randomOpts({ kid: false, female: false, gamis: null, hijab: null, bag: null })); r.scale.multiplyScalar(0.92); r.position.set(-1.05, 0.3, 0); r.rotation.y = Math.PI / 2; r.userData.parts.legL.rotation.x = -0.9; r.userData.parts.legR.rotation.x = -0.5; r.userData.parts.armL.rotation.x = -1.2; r.userData.parts.armR.rotation.x = -1.2; b.add(r); return mergeVehicle(b); };
  return {
    bus, busWheels: g => wheelInfo.map(w => { const pivot = g.children[w.idx]; return { front: w.front, pivot, spin: pivot.children[0] }; }),
    scooters: ['#c0392b', '#1f3a5f', '#222222', '#e0e0e0', '#7a3fa0'].map(c => scooterRider(c)),
    grabs: [grab(false), grab(true), grab(true)],
    becaks: ['#5d86c4', '#c9542b', '#3f8f7a'].map(c => becak(c))
  };
}
function makeCar(g, x, z, heading) { return { g, x, z, h: heading, v: 0, steer: 0, y: ROAD_Y, pitch: 0, roll: 0, vy: 0, hx: 2.25, hz: 0.88 }; }

// ---------- traffic ----------
const DIM = { angkot: [2.25, 0.88], scooter: [0.95, 0.35], becak: [1.2, 0.55] };
function addVehicle(proto, kind, path, s, vmax) {
  const g = proto.clone(); scene.add(g);
  const v = { g, kind, path, s, v: vmax * 0.5, vmax, hx: DIM[kind][0], hz: DIM[kind][1], x: 0, z: 0, h: 0, wait: 0 };
  traffic.push(v); placeOnPath(v); return v;
}
function spawnTraffic(P) {
  const W = world;
  [0.12, 0.3, 0.47, 0.63, 0.8, 0.93].forEach((f, i) => addVehicle(P.bus, 'angkot', W.lane, f * W.lane.total, 7 + (i % 3) * 1.3));
  [0.05, 0.3, 0.55, 0.8].forEach((f, i) => addVehicle(P.bus, 'angkot', W.back, f * W.back.total, 7.5 + (i % 2)));
  const twoWheel = () => rnd() < 0.4 ? [pick(P.grabs), 'scooter'] : [pick(P.scooters), 'scooter'];
  [0.02, 0.17, 0.26, 0.41, 0.52, 0.68, 0.77, 0.9].forEach(f => { const [p, k] = twoWheel(); addVehicle(p, k, W.edge, f * W.edge.total, 9 + rnd() * 3); });
  [0.36, 0.85].forEach(f => addVehicle(pick(P.becaks), 'becak', W.edge, f * W.edge.total, 3.2));
  [0.1, 0.25, 0.45, 0.6, 0.75, 0.92].forEach(f => { const [p, k] = twoWheel(); addVehicle(p, k, W.backEdge, f * W.backEdge.total, 9 + rnd() * 3); });
  addVehicle(pick(P.becaks), 'becak', W.backEdge, 0.33 * W.backEdge.total, 3);
  // busy crossing: traffic coming out of and turning into the side street
  [0, 0.35, 0.7].forEach((f, i) => { const [p, k] = i === 1 ? [P.bus, 'angkot'] : twoWheel(); addVehicle(p, k, W.sideIn, f * W.sideIn.total, k === 'angkot' ? 7 : 9); });
  [0.1, 0.45, 0.8].forEach((f, i) => { const [p, k] = i === 2 ? [P.bus, 'angkot'] : twoWheel(); addVehicle(p, k, W.sideOut, f * W.sideOut.total, k === 'angkot' ? 7 : 9); });
}
function placeOnPath(a) { const q = a.path.at(a.s); a.x = q.x; a.z = q.z; a.h = Math.atan2(-q.dz, q.dx); a.g.position.set(a.x, ROAD_Y, a.z); a.g.rotation.set(0, a.h, 0); }
function curv(L, s) { const a = L.at(s), b = L.at(s + 6); return Math.atan2(a.dx * b.dz - a.dz * b.dx, a.dx * b.dx + a.dz * b.dz); }
function driveTraffic(dt) {
  const all = traffic.concat([{ x: player.x, z: player.z, hz: player.hz, hx: player.hx, player: true }]);
  for (const a of traffic) {
    const fx = Math.cos(a.h), fz = -Math.sin(a.h);
    let blocked = false;
    for (const b of all) {
      if (b === a) continue; const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 225) continue;
      const along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
      if (along > 0 && along < a.hx + b.hx + 2.5 && side < a.hz + b.hz + 0.25) { blocked = true; break; }
    }
    for (const w of walkers) { const dx = w.x - a.x, dz = w.z - a.z, along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); if (w.onRoad && along > 0 && along < a.hx + 3 && side < a.hz + 0.5) { blocked = true; break; } }
    const target = blocked ? 0 : a.vmax * (Math.abs(curv(a.path, a.s)) > 0.05 ? 0.55 : 1);
    a.v += THREE.MathUtils.clamp(target - a.v, -9 * dt, 2.5 * dt); a.s += a.v * dt;
    if (!a.path.closed && a.s >= a.path.total - 0.5) { // respawn at the start of an open path when it is free
      const q = a.path.at(0); if (!all.some(b => b !== a && Math.hypot(b.x - q.x, b.z - q.z) < 8)) { a.s = 0; a.v = a.vmax * 0.6; } else { a.s = a.path.total - 0.5; a.v = 0; }
    }
    placeOnPath(a);
    a.g.visible = Math.hypot(a.x - player.x, a.z - player.z) < 120;
  }
}

// ---------- people ----------
function makePerson(opts) { const src = person(opts); const g = mergePerson(src); scene.add(g); return g; }
function spawnWalkers() {
  const rects = world.walks.filter(([x0, x1, z0, z1]) => Math.max(x1 - x0, z1 - z0) > 20);
  rects.forEach(r => {
    const [x0, x1, z0, z1] = r, horiz = x1 - x0 > z1 - z0, len = horiz ? x1 - x0 : z1 - z0, n = Math.round(len / 16);
    for (let i = 0; i < n; i++) {
      const g = makePerson(randomOpts());
      const w = { g, parts: g.userData.parts, r, horiz, lat: horiz ? z0 + 0.5 + rnd() * (z1 - z0 - 1) : x0 + 0.5 + rnd() * (x1 - x0 - 1), t: (horiz ? x0 : z0) + rnd() * len, dir: rnd() > 0.5 ? 1 : -1, speed: 1 + rnd() * 0.5, state: 'walk', timer: 0, ph: rnd() * 6, shout: 0, pause: 0 };
      w.x = horiz ? w.t : w.lat; w.z = horiz ? w.lat : w.t; walkers.push(w);
    }
  });
}
function onWalk(x, z) { return world.walks.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1); }
function animate(w, dt, speed, armsUp) {
  w.ph += dt * speed * 5.5; const s = Math.sin(w.ph) * Math.min(1, speed) * 0.6;
  const P = w.parts; P.legL.rotation.x = s; P.legR.rotation.x = -s;
  if (armsUp) { P.armR.rotation.set(0, 0, 2.5 + Math.sin(w.ph * 2) * 0.35); P.armL.rotation.set(0, 0, -2.5 - Math.cos(w.ph * 2) * 0.35); }
  else { P.armR.rotation.set(s * 0.8, 0, 0); P.armL.rotation.set(-s * 0.8, 0, 0); }
}
function setAngry(w, on) { w.parts.calm.visible = !on; w.parts.angry.visible = on; }
const SHOUT_HIT = ['Woi!!', 'Ale gila ka?!', 'Bae-bae bawa oto!', 'Sopir! Pelan-pelan!', 'Mata di mana?!', 'Hati-hati, bung!'];
const SHOUT_OUT = ['Beta turun sini!', 'Bawa oto macam apa?!', 'Sudah, beta jalan kaki!', 'Sopir gila!'];
function updateWalkers(dt, me) {
  for (const w of walkers) {
    const far = Math.hypot(w.x - player.x, w.z - player.z) > 90; w.g.visible = !far;
    // run over? (bus pushes the person aside; they get angry and chase you)
    const hit = Math.abs(w.x - player.x) < 4 && Math.abs(w.z - player.z) < 4 && circleHit(me, w.x, w.z, 0.35);
    if (hit) {
      w.x -= hit[0]; w.z -= hit[1];
      if (Math.abs(player.v) > 1.2 && w.state !== 'angry') { w.state = 'angry'; w.timer = 7; setAngry(w, true); game.money -= HIT_FINE; hud(); toast('Aangereden! ' + fmt(-HIT_FINE), 'bad'); bubble(w, pick(SHOUT_HIT)); w.shout = 1.3; shake = 0.4; }
    }
    if (w.state === 'angry') {
      w.timer -= dt; w.shout -= dt; if (w.shout < 0) { bubble(w, pick(SHOUT_HIT)); w.shout = 1.4; }
      const dx = player.x - w.x, dz = player.z - w.z, d = Math.hypot(dx, dz); const sp = d > 3 ? 5.2 : 0;
      if (d > 0.1) { w.x += dx / d * sp * dt; w.z += dz / d * sp * dt; w.g.rotation.y = Math.atan2(dx, dz); }
      animate(w, dt, sp ? 2.2 : 0.6, true);
      if (w.timer < 0) { w.state = 'back'; setAngry(w, false); }
    } else if (w.state === 'back') {
      const tx = w.horiz ? THREE.MathUtils.clamp(w.x, w.r[0] + 0.5, w.r[1] - 0.5) : w.lat, tz = w.horiz ? w.lat : THREE.MathUtils.clamp(w.z, w.r[2] + 0.5, w.r[3] - 0.5);
      const dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz);
      if (d < 0.2) { w.state = 'walk'; w.t = w.horiz ? w.x : w.z; } else { w.x += dx / d * 1.4 * dt; w.z += dz / d * 1.4 * dt; w.g.rotation.y = Math.atan2(dx, dz); animate(w, dt, 1.4); }
    } else if (!far) {
      if (w.pause > 0) { w.pause -= dt; animate(w, dt, 0); }
      else {
        const [x0, x1, z0, z1] = w.r, a = w.horiz ? x0 : z0, b = w.horiz ? x1 : z1;
        w.t += w.dir * w.speed * dt; if (w.t < a + 0.5 || w.t > b - 0.5) { w.dir *= -1; w.t = THREE.MathUtils.clamp(w.t, a + 0.5, b - 0.5); if (rnd() < 0.5) w.pause = 1 + rnd() * 3; }
        w.x = w.horiz ? w.t : w.lat; w.z = w.horiz ? w.lat : w.t;
        w.g.rotation.y = w.horiz ? (w.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (w.dir > 0 ? 0 : Math.PI);
        animate(w, dt, w.speed);
      }
    }
    w.onRoad = !onWalk(w.x, w.z);
    w.g.position.set(w.x, w.onRoad ? ROAD_Y : WALK_Y, w.z);
  }
}

// waiting passengers: wave, marker above, board when you stop next to them
const markerMat = new THREE.MeshStandardMaterial({ color: '#ffcf1a', emissive: '#ffb300', emissiveIntensity: 0.6, roughness: 0.4 });
function marker() { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 4), markerMat); c.rotation.x = Math.PI; g.add(c); const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), markerMat); d.position.y = 0.42; g.add(d); scene.add(g); return g; }
function spawnWaiting() { world.waits.forEach(sp => { const p = { sp, state: 'gone', timer: 0 }; waiting.push(p); newWaiter(p); }); }
function newWaiter(p) {
  const g = makePerson(randomOpts()); p.g = g; p.parts = g.userData.parts; p.x = p.sp.x; p.z = p.sp.z; p.ph = rnd() * 6; p.state = 'wait'; p.m = p.m || marker(); p.m.visible = true;
  const others = world.dests.filter(d => Math.hypot(d.x - p.x, d.z - p.z) > 45); p.dest = pick(others);
}
function updateWaiting(dt, t) {
  const door = { x: player.x + Math.cos(player.h) * -0.3 - Math.sin(player.h) * 0 + Math.sin(player.h) * -1.3, z: player.z - Math.sin(player.h) * -0.3 + Math.cos(player.h) * -1.3 };
  for (const p of waiting) {
    if (p.state === 'gone') { p.timer -= dt; if (p.timer < 0 && Math.hypot(p.sp.x - player.x, p.sp.z - player.z) > 25) newWaiter(p); continue; }
    if (p.state === 'wait') {
      p.ph += dt; p.g.rotation.y = p.sp.r; p.parts.armR.rotation.set(0, 0, 2.6 + Math.sin(p.ph * 7) * 0.3); p.parts.legL.rotation.x = 0; p.parts.legR.rotation.x = 0;
      p.m.position.set(p.x, WALK_Y + 2.15 + Math.sin(t * 3) * 0.12, p.z); p.m.rotation.y = t * 2;
      if (Math.abs(player.v) < 1.2 && Math.hypot(p.x - player.x, p.z - player.z) < 5.5 && game.riders.length < SEATS) { p.state = 'board'; p.m.visible = false; bubble(p, 'Ke ' + p.dest.name + '!'); }
      else if (game.riders.length >= SEATS && Math.hypot(p.x - player.x, p.z - player.z) < 5.5 && !p.fullMsg) { toast('De bus is vol'); p.fullMsg = true; }
    } else if (p.state === 'board') {
      if (Math.abs(player.v) > 2) { p.state = 'return'; continue; }
      const dx = door.x - p.x, dz = door.z - p.z, d = Math.hypot(dx, dz);
      if (d < 0.5) { p.state = 'gone'; p.timer = 18 + rnd() * 25; scene.remove(p.g); game.riders.push({ dest: p.dest }); toast('Passagier stapt in · naar ' + p.dest.name); hud(); p.fullMsg = false; continue; }
      p.x += dx / d * 2.4 * dt; p.z += dz / d * 2.4 * dt; p.g.rotation.y = Math.atan2(dx, dz); p.parts.armR.rotation.set(0, 0, 0); animate(p, dt, 2.4);
    } else if (p.state === 'return') {
      const dx = p.sp.x - p.x, dz = p.sp.z - p.z, d = Math.hypot(dx, dz);
      if (d < 0.2) { p.state = 'wait'; p.m.visible = true; } else { p.x += dx / d * 2 * dt; p.z += dz / d * 2 * dt; p.g.rotation.y = Math.atan2(dx, dz); animate(p, dt, 2); }
    }
    p.g.position.set(p.x, onWalk(p.x, p.z) ? WALK_Y : ROAD_Y, p.z);
  }
  // drop off at destinations
  if (Math.abs(player.v) < 1.2 && game.riders.length) {
    for (const d of world.dests) {
      if (Math.hypot(d.x - player.x, d.z - player.z) > 9) continue;
      const out = game.riders.filter(r => r.dest === d); if (!out.length) continue;
      game.riders = game.riders.filter(r => r.dest !== d);
      out.forEach((r, i) => spawnExit(door, d, false, i * 0.4));
      const pay = out.length * FARE; game.money += pay; game.delivered += out.length;
      toast((out.length > 1 ? out.length + ' passagiers' : 'Passagier') + ' uitgestapt bij ' + d.name + ' · +' + fmt(pay), 'good'); hud();
    }
  }
  // people leaving the bus walk to the pavement and disappear
  for (const e of exiting) {
    e.delay -= dt; if (e.delay > 0) { e.g.visible = false; continue; } e.g.visible = true; e.life -= dt;
    const dx = e.tx - e.x, dz = e.tz - e.z, d = Math.hypot(dx, dz);
    if (d > 0.3) { e.x += dx / d * (e.angry ? 2.6 : 1.4) * dt; e.z += dz / d * (e.angry ? 2.6 : 1.4) * dt; e.g.rotation.y = Math.atan2(dx, dz); animate(e, dt, e.angry ? 2 : 1.4, e.angry && Math.sin(e.life * 3) > 0); }
    else animate(e, dt, 0);
    if (e.angry) { e.shout -= dt; if (e.shout < 0) { bubble(e, pick(SHOUT_OUT)); e.shout = 1.6; } }
    e.g.position.set(e.x, onWalk(e.x, e.z) ? WALK_Y : ROAD_Y, e.z);
    if (e.life < 0) { scene.remove(e.g); e.dead = true; }
  }
  exiting = exiting.filter(e => !e.dead);
}
function spawnExit(door, d, angry, delay = 0) {
  const g = makePerson(randomOpts()); const e = { g, parts: g.userData.parts, x: door.x, z: door.z, ph: 0, life: angry ? 7 : 5, delay, angry, shout: 0 };
  // walk away from the bus, towards the left side (the pavement)
  const lx = -Math.sin(player.h), lz = -Math.cos(player.h);
  e.tx = door.x + lx * 3 + Math.cos(player.h) * (rnd() * 4 - 2); e.tz = door.z + lz * 3 - Math.sin(player.h) * (rnd() * 4 - 2);
  if (angry) { setAngry(e, true); bubble(e, pick(SHOUT_OUT)); e.shout = 1.6; }
  exiting.push(e);
}

// ---------- speech bubbles + toasts ----------
const bubbles = [];
function bubble(who, text) { const el = document.createElement('div'); el.className = 'bubble'; el.textContent = text; $('bubbles').appendChild(el); bubbles.push({ who, el, life: 1.6 }); }
function updateBubbles(dt) {
  const v = new THREE.Vector3();
  for (const b of bubbles) {
    b.life -= dt; v.set(b.who.x, (b.who.g ? b.who.g.position.y : 0) + 2.3, b.who.z).project(camera);
    const on = v.z < 1 && b.life > 0; b.el.style.display = on ? 'block' : 'none';
    if (on) { b.el.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; b.el.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; b.el.style.opacity = Math.min(1, b.life * 3); }
    if (b.life <= 0) b.el.remove();
  }
  for (let i = bubbles.length - 1; i >= 0; i--) if (bubbles[i].life <= 0) bubbles.splice(i, 1);
}
let toastTimer = 0;
function toast(text, kind = '') { const el = $('toast'); el.textContent = text; el.className = 'show ' + kind; toastTimer = 2.8; }
function hud() {
  $('money').textContent = fmt(game.money); $('money').classList.toggle('neg', game.money < 0);
  $('seats').textContent = game.riders.length + '/' + SEATS;
  const counts = {}; game.riders.forEach(r => counts[r.dest.name] = (counts[r.dest.name] || 0) + 1);
  $('dests').innerHTML = Object.keys(counts).length ? Object.entries(counts).map(([n, c]) => `<li><b>${n}</b>${c > 1 ? ' ×' + c : ''}</li>`).join('') : '<li class="empty">Stop bij mensen die zwaaien</li>';
}

// ---------- destination zones on the road ----------
const zoneMat = new THREE.MeshBasicMaterial({ color: '#ffcf1a', transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
const zones = new Map();
function updateZones(t) {
  if (!world) return;
  const wanted = new Set(game.riders.map(r => r.dest));
  world.dests.forEach(d => {
    if (!zones.has(d)) { const z = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 3, 32, 1, true), zoneMat); z.position.set(d.x, ROAD_Y + 1.5, d.z); scene.add(z); zones.set(d, z); }
    const z = zones.get(d); z.visible = wanted.has(d); z.scale.y = 0.9 + Math.sin(t * 3) * 0.1;
  });
}

// ---------- input ----------
const keys = {};
let started = false;
addEventListener('keydown', e => {
  keys[e.code] = true; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyT') clockT += 75; // tijd vooruit (voor testen)
  if (!started) begin();
});
addEventListener('keyup', e => { keys[e.code] = false; });
function begin() { started = true; $('start').classList.add('hidden'); $('hud').classList.remove('hidden'); }
$('startBtn').addEventListener('click', begin);
document.querySelectorAll('[data-k]').forEach(b => {
  const k = b.dataset.k; const on = e => { e.preventDefault(); keys[k] = true; if (!started) begin(); }, off = e => { e.preventDefault(); keys[k] = false; };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
});
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');

// ---------- camera ----------
const cam = { yaw: 0, pitch: 0.3, dist: 10, lastDrag: -10, h: 0, pos: new THREE.Vector3(), look: new THREE.Vector3() };
let drag = null;
renderer.domElement.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('pointermove', e => { if (!drag) return; cam.yaw -= (e.clientX - drag.x) * 0.006; cam.pitch = THREE.MathUtils.clamp(cam.pitch + (e.clientY - drag.y) * 0.004, 0.06, 1.25); drag.x = e.clientX; drag.y = e.clientY; cam.lastDrag = clock.elapsedTime; });
addEventListener('pointerup', () => { drag = null; });
renderer.domElement.addEventListener('wheel', e => { e.preventDefault(); cam.dist = THREE.MathUtils.clamp(cam.dist * (e.deltaY > 0 ? 1.1 : 0.9), 5, 30); }, { passive: false });
function updateCam(dt, snap) {
  if (snap) cam.h = player.h;
  let dh = player.h - cam.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); cam.h += dh * Math.min(1, dt * 3);
  if (clock.elapsedTime - cam.lastDrag > 4 && Math.abs(player.v) > 3) cam.yaw *= 1 - Math.min(1, dt * 0.6);
  const a = cam.h + Math.PI + cam.yaw;
  const target = new THREE.Vector3(player.x, player.y + 1.4, player.z);
  let d = cam.dist; const blocked = (x, z) => world.colliders.some(c => c.hx > 2 && Math.abs(x - c.x) < c.hx + 0.4 && Math.abs(z - c.z) < c.hz + 0.4);
  while (d > 3.5 && blocked(target.x + Math.cos(a) * Math.cos(cam.pitch) * d, target.z - Math.sin(a) * Math.cos(cam.pitch) * d)) d -= 0.5;
  const want = new THREE.Vector3(target.x + Math.cos(a) * Math.cos(cam.pitch) * d, target.y + Math.sin(cam.pitch) * d + (cam.dist - d) * 0.35, target.z - Math.sin(a) * Math.cos(cam.pitch) * d);
  if (snap) { cam.pos.copy(want); cam.look.copy(target); } else { cam.pos.lerp(want, Math.min(1, dt * 6)); cam.look.lerp(target, Math.min(1, dt * 10)); }
  camera.position.copy(cam.pos); camera.lookAt(cam.look);
}

// ---------- physics ----------
const WB = 2.54, MAXF = 16, MAXR = 4.5;
function holeDip(x, z) { let d = 0; for (const h of world.holes) { const dx = (x - h.x) / (h.s || 1.4), dz = z - h.z; if (dx * dx + dz * dz < h.r * h.r) d = Math.max(d, h.depth * 0.8); } return d; }
function axes(o) { const c = Math.cos(o.a), s = Math.sin(o.a); return [[c, -s], [s, c]]; }
function sat(A, B) {
  const [a0, a1] = axes(A), [b0, b1] = axes(B); const d = [B.x - A.x, B.z - A.z]; let best = Infinity, bestAx = null;
  for (const n of [a0, a1, b0, b1]) {
    const ra = A.hx * Math.abs(a0[0] * n[0] + a0[1] * n[1]) + A.hz * Math.abs(a1[0] * n[0] + a1[1] * n[1]);
    const rb = B.hx * Math.abs(b0[0] * n[0] + b0[1] * n[1]) + B.hz * Math.abs(b1[0] * n[0] + b1[1] * n[1]);
    const dist = d[0] * n[0] + d[1] * n[1], o = ra + rb - Math.abs(dist);
    if (!(o > 0)) return null;
    if (o < best) { best = o; bestAx = dist > 0 ? [-n[0], -n[1]] : n; }
  }
  return [bestAx[0] * best, bestAx[1] * best];
}
function circleHit(A, cx, cz, r) {
  const [u, w] = axes(A); const dx = cx - A.x, dz = cz - A.z;
  const lx = THREE.MathUtils.clamp(dx * u[0] + dz * u[1], -A.hx, A.hx), lz = THREE.MathUtils.clamp(dx * w[0] + dz * w[1], -A.hz, A.hz);
  const px = A.x + u[0] * lx + w[0] * lz, pz = A.z + u[1] * lx + w[1] * lz; const ex = px - cx, ez = pz - cz, d = Math.hypot(ex, ez);
  if (d >= r) return null; if (d === 0) return [u[0] * r, u[1] * r]; return [ex / d * (r - d), ez / d * (r - d)];
}
let shake = 0;
function physics(p, dt) {
  const up = keys.ArrowUp || keys.KeyW, dn = keys.ArrowDown || keys.KeyS, lf = keys.ArrowLeft || keys.KeyA, rt = keys.ArrowRight || keys.KeyD, hb = keys.Space;
  if (up) p.v += (p.v < 0 ? 9 : 3.6 * (1 - p.v / MAXF)) * dt;
  else if (dn) p.v -= (p.v > 0 ? 9 : 2.5 * (1 + p.v / MAXR)) * dt;
  else p.v -= Math.sign(p.v) * Math.min(Math.abs(p.v), (0.6 + Math.abs(p.v) * 0.04) * dt);
  if (hb) p.v -= Math.sign(p.v) * Math.min(Math.abs(p.v), 12 * dt);
  const maxSteer = 0.6 / (1 + Math.abs(p.v) * 0.07), want = (lf ? 1 : 0) - (rt ? 1 : 0);
  p.steer += (want * maxSteer - p.steer) * Math.min(1, dt * (want ? 4 : 6));
  p.h += p.v / WB * Math.tan(p.steer) * dt;
  const f = [Math.cos(p.h), -Math.sin(p.h)];
  p.x += f[0] * p.v * dt; p.z += f[1] * p.v * dt;
  const me = { x: p.x + f[0] * 0.1, z: p.z + f[1] * 0.1, hx: p.hx, hz: p.hz, a: p.h };
  const hits = [];
  for (const c of world.colliders) { if (Math.abs(c.x - me.x) > c.hx + 3 || Math.abs(c.z - me.z) > c.hz + 3) continue; const m = sat(me, c); if (m) hits.push(m); }
  for (const [cx, cz, r] of world.circles) { if (Math.abs(cx - me.x) > 3 || Math.abs(cz - me.z) > 3) continue; const m = circleHit(me, cx, cz, r); if (m) hits.push(m); }
  for (const a of traffic) { if (Math.abs(a.x - me.x) > 5 || Math.abs(a.z - me.z) > 5) continue; const m = sat(me, { x: a.x, z: a.z, hx: a.hx, hz: a.hz, a: a.h }); if (m) hits.push(m); }
  let crash = 0;
  for (const [mx, mz] of hits) {
    p.x += mx; p.z += mz; me.x += mx; me.z += mz;
    const l = Math.hypot(mx, mz) || 1, head = (f[0] * mx + f[1] * mz) / l * Math.sign(p.v);
    if (head < -0.5) { crash = Math.max(crash, Math.abs(p.v)); if (Math.abs(p.v) > 2) shake = Math.min(1, Math.abs(p.v) / 10); p.v *= -0.25; } else p.v *= 0.9;
  }
  // a hard crash makes a passenger get out, angry and without paying
  if (crash > 4.5 && game.riders.length && clock.elapsedTime - lastEject > 1.5) {
    lastEject = clock.elapsedTime; const r = game.riders.splice(Math.floor(rnd() * game.riders.length), 1)[0];
    const door = { x: p.x - Math.cos(p.h) * 0.3 - Math.sin(p.h) * 1.3, z: p.z + Math.sin(p.h) * 0.3 - Math.cos(p.h) * 1.3 };
    spawnExit(door, r.dest, true); toast('Passagier stapt boos uit · niet betaald', 'bad'); hud();
  }
  const r = [-f[1], f[0]], W = [];
  [[1.53, 0.72], [1.53, -0.72], [-1.01, 0.72], [-1.01, -0.72]].forEach(([a, b]) => { const wx = p.x + f[0] * a + r[0] * b, wz = p.z + f[1] * a + r[1] * b; W.push((onWalk(wx, wz) ? WALK_Y : ROAD_Y) - holeDip(wx, wz)); });
  const ty = (W[0] + W[1] + W[2] + W[3]) / 4, tp = ((W[0] + W[1]) - (W[2] + W[3])) / 2 / WB, tr = ((W[0] + W[2]) - (W[1] + W[3])) / 2 / 1.44;
  p.vy += ((ty - p.y) * 180 - p.vy * 16) * dt; p.y += p.vy * dt;
  p.pitch += (tp - p.pitch) * Math.min(1, dt * 12);
  p.roll += (tr - p.roll) * Math.min(1, dt * 12);
  p.g.position.set(p.x, p.y - ROAD_Y + ROAD_Y, p.z);
  p.g.rotation.set(0, 0, 0); p.g.rotateY(p.h); p.g.rotateZ(p.pitch); p.g.rotateX(-p.roll * 0.8 - p.steer * p.v * 0.004);
  if (p.wheels) p.wheels.forEach(w => { if (w.front) w.pivot.rotation.y = p.steer; w.spin.rotation.z -= p.v * dt / 0.31; });
  return me;
}
let lastEject = -10;

// ---------- day and night: 5 minutes day, 5 minutes night ----------
let clockT = 20, envNow = -1, allMats = null;
function setEnv(v) {
  // three r160 has no scene.environmentIntensity, so set it per material (only when it changes)
  if (Math.abs(v - envNow) < 0.005) return; envNow = v;
  if (!allMats) { allMats = new Set(); scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => allMats.add(m)); }); }
  allMats.forEach(m => { if ('envMapIntensity' in m) m.envMapIntensity = v; });
}
const CYCLE = 600;
function dayNight(dt) {
  clockT += dt; const t = clockT % CYCLE;
  // 0..270 day, 270..300 dusk, 300..570 night, 570..600 dawn
  const n = t < 270 ? 0 : t < 300 ? (t - 270) / 30 : t < 570 ? 1 : 1 - (t - 570) / 30;
  scene.background.copy(DAY_SKY).lerp(NIGHT_SKY, n); scene.fog.color.copy(scene.background);
  sun.intensity = THREE.MathUtils.lerp(2.3, 0.35, n); sun.color.set(n > 0.5 ? '#8fa6d8' : '#ffe6c4');
  hemi.intensity = THREE.MathUtils.lerp(0.5, 0.12, n); setEnv(THREE.MathUtils.lerp(1.0, 0.06, n));
  renderer.toneMappingExposure = THREE.MathUtils.lerp(0.85, 1.0, n);
  const lit = THREE.MathUtils.smoothstep(n, 0.3, 0.8);
  nightMats.forEach(m => { const k = m.userData.night; m.emissiveIntensity = lit * (k === 'win' ? 1.4 : k === 'lamp' ? 2.5 : k === 'head' ? 2.2 : 1.5); });
  headlight.intensity = lit * 60;
  $('time').textContent = n < 0.5 ? '☀' : '☾';
}

// ---------- minimap ----------
const mm = $('minimap'), mx = mm.getContext('2d');
function minimap(t) {
  const s = mm.width / 230, ox = mm.width / 2, oz = mm.height / 2;
  mx.clearRect(0, 0, mm.width, mm.height);
  mx.strokeStyle = 'rgba(255,255,255,0.85)'; mx.lineWidth = 7; mx.lineJoin = 'round';
  mx.beginPath(); world.lane.points.forEach(([x, z], i) => i ? mx.lineTo(ox + x * s, oz + z * s) : mx.moveTo(ox + x * s, oz + z * s)); mx.closePath(); mx.stroke();
  mx.beginPath(); mx.moveTo(ox, oz + 67 * s); mx.lineTo(ox, oz + 110 * s); mx.stroke();
  mx.fillStyle = 'rgba(80,150,180,0.8)'; mx.fillRect(ox + 98 * s, 0, mm.width, mm.height);
  // waiting people
  waiting.forEach(p => { if (p.state !== 'wait') return; mx.fillStyle = '#ffcf1a'; mx.strokeStyle = '#1e1e1c'; mx.lineWidth = 1.5; mx.beginPath(); mx.arc(ox + p.x * s, oz + p.z * s, 3.5, 0, 7); mx.fill(); mx.stroke(); });
  // destinations your passengers want
  const wanted = new Set(game.riders.map(r => r.dest));
  wanted.forEach(d => { const pulse = 5 + Math.sin(t * 5) * 1.5; mx.strokeStyle = '#ffcf1a'; mx.lineWidth = 3; mx.beginPath(); mx.arc(ox + d.x * s, oz + d.z * s, pulse, 0, 7); mx.stroke(); });
  mx.save(); mx.translate(ox + player.x * s, oz + player.z * s); mx.rotate(-player.h); mx.fillStyle = '#b4d236'; mx.strokeStyle = '#1e1e1c'; mx.lineWidth = 1.5;
  mx.beginPath(); mx.moveTo(8, 0); mx.lineTo(-6, 5); mx.lineTo(-6, -5); mx.closePath(); mx.fill(); mx.stroke(); mx.restore();
}

// ---------- loop ----------
const clock = new THREE.Clock();
function loop() {
  const dt = Math.min(clock.getDelta(), 1 / 30), t = clock.elapsedTime;
  driveTraffic(dt);
  const me = physics(player, started ? dt : 0);
  updateWalkers(dt, me); updateWaiting(dt, t); updateZones(t);
  world.update(t); dayNight(started ? dt : 0);
  updateCam(dt);
  if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake * 0.3; camera.position.y += (Math.random() - 0.5) * shake * 0.3; shake = Math.max(0, shake - dt * 2.5); }
  sun.position.set(player.x + 24, 40, player.z + 16); sun.target.position.set(player.x, 0, player.z);
  $('speed').textContent = Math.round(Math.abs(player.v) * 3.6);
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) $('toast').className = ''; }
  updateBubbles(dt); minimap(t);
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
load();
window.__game = {
  sim(n, dt) { for (let i = 0; i < n; i++) { driveTraffic(dt); const me = physics(player, dt); updateWalkers(dt, me); updateWaiting(dt, clock.elapsedTime); dayNight(dt); } return { x: player.x, z: player.z, v: player.v, h: player.h, money: game.money, riders: game.riders.length }; },
  snap() { updateCam(1, true); }, get player() { return player; }, keys, begin, game, get world() { return world; }, renderer, scene, camera, setTime(s) { clockT = s; dayNight(0); }, waiting, walkers, traffic
};
