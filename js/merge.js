// Merge many small static meshes into a few big ones (one per material and map chunk).
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/addons/BufferGeometryUtils.js';

// colour is baked into vertex colours, so materials that differ only in colour share one draw call
function matKey(m) {
  return [m.type, Math.round(m.roughness * 10), Math.round(m.metalness * 10), m.map ? m.map.uuid : '', m.transparent ? 't' + m.opacity : '', m.side, m.flatShading ? 'f' : '', m.vertexColors ? 'v' : '', m.emissive ? m.emissive.getHexString() + m.emissiveIntensity : '', m.userData.night || ''].join('|');
}
function clean(g, mat) {
  const out = new THREE.BufferGeometry();
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  const col = mat && mat.color ? mat.color : new THREE.Color(1, 1, 1);
  const src = mat && mat.vertexColors && g.attributes.color;
  for (let i = 0; i < n; i++) { c[i * 3] = col.r * (src ? src.getX(i) : 1); c[i * 3 + 1] = col.g * (src ? src.getY(i) : 1); c[i * 3 + 2] = col.b * (src ? src.getZ(i) : 1); }
  out.setAttribute('color', new THREE.BufferAttribute(c, 3));
  out.setAttribute('position', g.attributes.position);
  if (!g.attributes.normal) g.computeVertexNormals();
  out.setAttribute('normal', g.attributes.normal);
  out.setAttribute('uv', g.attributes.uv || new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  return out;
}
function slice(g, start, count) {
  const out = new THREE.BufferGeometry();
  ['position', 'normal', 'uv', 'color'].forEach(n => { const a = g.attributes[n]; out.setAttribute(n, new THREE.BufferAttribute(a.array.slice(start * a.itemSize, (start + count) * a.itemSize), a.itemSize)); });
  return out;
}
function collect(root, relMatrix, skip, chunk) {
  const buckets = new Map(), victims = [];
  root.updateMatrixWorld(true);
  const inv = relMatrix ? relMatrix.clone().invert() : null;
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.keep) return;
    for (let p = o; p; p = p.parent) { if (!p.visible) return; if (skip && skip(p)) return; }
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    const m = o.matrixWorld.clone(); if (inv) m.premultiply(inv);
    g.applyMatrix4(m); const groups = o.geometry.groups;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const pieces = Array.isArray(o.material) && groups.length ? groups.map(gr => [slice(clean(g, mats[gr.materialIndex]), gr.start, gr.count), mats[gr.materialIndex]]) : [[clean(g, mats[0]), mats[0]]];
    const wp = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
    const ck = chunk ? Math.floor(wp.x / chunk) + ',' + Math.floor(wp.z / chunk) : '';
    pieces.forEach(([pg, mat]) => {
      if (!mat || !mat.visible) return;
      const k = matKey(mat) + '#' + ck;
      if (!buckets.has(k)) { const shared = mat.clone(); if (shared.color) shared.color.set(1, 1, 1); shared.vertexColors = true; buckets.set(k, { mat: shared, geos: [], shadow: o.castShadow }); }
      buckets.get(k).geos.push(pg);
    });
    victims.push(o);
  });
  return { buckets, victims };
}
function build(buckets) {
  const meshes = [];
  buckets.forEach(b => {
    const g = mergeGeometries(b.geos, false); if (!g) return;
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, b.mat); m.castShadow = b.shadow !== false; m.receiveShadow = true; m.matrixAutoUpdate = false;
    meshes.push(m);
  });
  return meshes;
}

// world: merge everything under root (in world space), grouped per 60 m chunk for culling
export function mergeWorld(root, chunk = 60) {
  const { buckets, victims } = collect(root, null, null, chunk);
  victims.forEach(v => v.parent && v.parent.remove(v));
  build(buckets).forEach(m => root.add(m));
}

// vehicle: merge in the object's own space, but keep objects marked as wheels separate
export function mergeVehicle(obj) {
  obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.updateMatrixWorld(true);
  const wheels = []; obj.traverse(o => { if (o.userData.wheel) wheels.push(o); });
  const { buckets } = collect(obj, obj.matrixWorld, p => p.userData.wheel, 0);
  const g = new THREE.Group(); build(buckets).forEach(m => { m.matrixAutoUpdate = true; g.add(m); });
  g.userData.wheels = wheels.map(w => {
    const m = w.matrixWorld.clone(); const pos = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(pos, q, s);
    const pivot = new THREE.Group(); pivot.position.copy(pos); g.add(pivot);
    const merged = new THREE.Group(); const sub = collect(w, w.matrixWorld, null, 0); build(sub.buckets).forEach(x => { x.matrixAutoUpdate = true; merged.add(x); });
    pivot.add(merged);
    return { pivot, spin: merged, front: pos.x > 0 };
  });
  return g;
}

// merge a person into body + animated parts, all with one shared material
const PEOPLE_MAT = new THREE.MeshStandardMaterial({ roughness: 0.75, flatShading: true, vertexColors: true, side: THREE.DoubleSide });
function flat(root, rel, skip) {
  root.updateMatrixWorld(true); const inv = rel.clone().invert(); const geos = [];
  root.traverse(o => {
    if (!o.isMesh) return; for (let p = o; p && p !== root; p = p.parent) { if (skip(p)) return; }
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld.clone().premultiply(inv));
    const mats = Array.isArray(o.material) ? o.material : [o.material]; geos.push(clean(g, mats[0]));
  });
  return geos.length ? mergeGeometries(geos, false) : null;
}
export function mergePerson(src) {
  src.position.set(0, 0, 0); src.rotation.set(0, 0, 0); src.updateMatrixWorld(true);
  const parts = src.userData.parts, G = new THREE.Group(); G.scale.copy(src.scale);
  const partSet = new Set(Object.values(parts));
  const body = flat(src, src.matrixWorld, p => partSet.has(p));
  if (body) { const m = new THREE.Mesh(body, PEOPLE_MAT); m.castShadow = true; G.add(m); }
  const out = {};
  Object.entries(parts).forEach(([k, P]) => {
    const g = flat(P, P.matrixWorld, () => false); const np = new THREE.Group(); np.position.copy(P.position); np.rotation.copy(P.rotation); np.visible = P.visible; G.add(np); out[k] = np;
    if (g) { const m = new THREE.Mesh(g, PEOPLE_MAT); m.castShadow = k.startsWith('leg'); np.add(m); }
  });
  G.userData.parts = out; return G;
}
export function nightMaterials(obj, list = []) { obj.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.userData && m.userData.night && !list.includes(m)) list.push(m); }); }); return list; }
