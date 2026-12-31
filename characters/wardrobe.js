// Code-built clothes and accessories (saree, veshti/lungi, spectacles, moustache, towel, backpack ...).
// Moved from the original costume.js; garments follow the skeleton every frame and are deterministic.
import { strandLoads, bendSegment } from './hair.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const add = (p, geo, m, pos = [0, 0, 0]) => { const o = new THREE.Mesh(geo, m); o.position.set(...pos); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const pbr = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .55, ...o });
const group = (p, pos = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...pos); p.add(g); return g; };
const box = (p, w, h, d, m, pos, r = .006) => add(p, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), m, pos);
const ball = (p, r, m, pos) => add(p, new THREE.SphereGeometry(r, 20, 14), m, pos);
const rod = (p, a, b, r, m) => { const A = V(...a), d = V(...b).sub(A); const c = add(p, new THREE.CylinderGeometry(r, r, d.length(), 10), m, A.addScaledVector(d, .5).toArray()); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return c; };
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

export function cloth(base, gold, motif, repeat = 6) {
  const t = canvas(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,255,255,${rnd(i) * .07})`; g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 1.5, 8); }
    if (motif) for (let y = 30; y < h - 90; y += 64) for (let x = (y / 64 % 2) * 32 + 16; x < w; x += 64) { g.fillStyle = motif; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
    g.fillStyle = gold; g.fillRect(0, h - 70, w, 46); g.fillRect(0, h - 16, w, 8); g.fillRect(0, h - 86, w, 6);
    g.fillStyle = base; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, h - 47); g.lineTo(x + 16, h - 66); g.lineTo(x + 32, h - 47); g.lineTo(x + 16, h - 28); g.fill(); }
  });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(repeat, 1);
  return new THREE.MeshPhysicalMaterial({ map:t, roughness:.84, sheen:.32,
    sheenColor:new THREE.Color(base), sheenRoughness:.75, side:THREE.DoubleSide });
}

function grid(parent, cols, rows, mat) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(cols * rows * 3), uv = [], idx = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) uv.push(i / (cols - 1), 1 - j / (rows - 1));
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) { const a = j * cols + i; idx.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; parent.add(mesh);
  return { mesh, set(i, j, v) { const k = (j * cols + i) * 3; pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z; }, done() { geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); } };
}
const along = (p, s) => { const a = p[0].distanceTo(p[1]), b = p[1].distanceTo(p[2]), d = s * (a + b); return d < a ? [p[0].clone().lerp(p[1], d / a), p[1].clone().sub(p[0]).normalize()] : [p[1].clone().lerp(p[2], (d - a) / b), p[2].clone().sub(p[1]).normalize()]; };

// a wrapped garment from waist to ankle that follows both legs
export function skirt(a, scene, mat, { wide = 1, len = 1 } = {}) {
  const N = 113, L = 24, m = grid(scene, N, L, mat);
  const update = () => {
    const legs = ['L', 'R'].map(s => [a.where(s + '_Thigh'), a.where(s + '_Calf'), a.where(s + '_Foot')]);
    const yaw = a.root.rotation.y, side = V(Math.cos(yaw), 0, -Math.sin(yaw)), front = V(Math.sin(yaw), 0, Math.cos(yaw));
    const hips = legs[0][0].clone().add(legs[1][0]).multiplyScalar(.5);
    let prev = front;
    for (let j = 0; j < L; j++) {
      const k = j / (L - 1), s = Math.max(0, (k - .12) / .88) * .97 * len;
      const [pl, dl] = along(legs[0], s), [pr, dr] = along(legs[1], s);
      const c = pl.clone().add(pr).multiplyScalar(.5), d = dl.add(dr).normalize();
      if (-d.y > .7) d.set(0, -1, 0);   // standing or walking: level rings never cross each other
      if (k < .12) { c.y += (.12 - k) * (a.female ? 1.35 : .5); }
      const u = side.clone().addScaledVector(d, -side.dot(d)).normalize(), v = new THREE.Vector3().crossVectors(d, u).normalize();
      if (v.dot(prev) < 0) v.negate(); prev = v;
      const waist = Math.min(1, k / .2), bx = (.163 + .037 * waist - .025 * k) * wide, bz = (.128 + .022 * waist) * wide, pad = .11 - .04 * k;
      for (let i = 0; i < N; i++) {
        const th = i / (N - 1) * Math.PI * 2, dir = u.clone().multiplyScalar(Math.cos(th)).addScaledVector(v, Math.sin(th));
        const base = 1 / Math.hypot(Math.cos(th) / bx, Math.sin(th) / bz);
        const sup = Math.max(pl.clone().sub(c).dot(dir), pr.clone().sub(c).dot(dir)) + pad;
        const pleat = (.008*Math.sin(th*18+Math.sin(th*3+k*2))+.003*Math.sin(th*31+k)) *
          (.25+.75*k) * (Math.sin(th) > .3 ? 1.6 : .5);
        // men's shirts hang over the veshti, so its top stays inside the shirt; a saree is snug at the waist and widens below
        const open = Math.min(1, Math.max(0, (k - .1) / (a.female ? .22 : .3))), snug = Math.hypot(1, 0) / Math.hypot(Math.cos(th) / (a.female ? .15 : .14), Math.sin(th) / (a.female ? .12 : .105));
        m.set(i, j, c.clone().addScaledVector(dir, snug + (Math.max(base, sup * wide) - snug) * open + pleat * open));
      }
    }
    m.done(); return hips;
  };
  return { mesh: m.mesh, update };
}
// the loose end of the saree: front of the waist, across the chest, over the left shoulder and down the back
export function pallu(a, scene, mat) {
  const N = 9, M = 40, m = grid(scene, N, M, mat);
  const update = t => {
    const yaw = a.root.rotation.y, left = V(Math.cos(yaw), 0, -Math.sin(yaw)), front = V(Math.sin(yaw), 0, Math.cos(yaw)), up = V(0, 1, 0);
    const pelvis = a.where('Pelvis'), chest = a.where('Spine2'), arm = a.where('L_UpperArm');
    const at = (p, l, u, f) => p.clone().addScaledVector(left, l).addScaledVector(up, u).addScaledVector(front, f);
    const sh = arm.clone().lerp(chest, .35);
    const wind = Math.sin(t * 6.5), pts = [at(pelvis, -.12, .05, .15), at(chest, -.035, -.08, .165), at(chest, .065, .075, .145), at(sh, 0, .1, .02), at(sh, .01, .04, -.095), at(chest, .08, -.22, -.125), at(pelvis, .11 + wind * .008, -.12, -.145)];
    const ups = [left, left, left, left, left, left, left.clone().addScaledVector(up, .06 * wind)];
    const widths = [.16, .16, .14, .11, .13, .18, .26];
    const curve = new THREE.CatmullRomCurve3(pts);
    for (let j = 0; j < M; j++) {
      const k = j / (M - 1), s = k * (pts.length - 1), i0 = Math.min(Math.floor(s), pts.length - 2), f = s - i0;
      const p = curve.getPoint(k), tan = curve.getTangent(k);
      const w = ups[i0].clone().normalize().lerp(ups[i0 + 1].clone().normalize(), f); w.addScaledVector(tan, -w.dot(tan)).normalize();
      const width = widths[i0] + (widths[i0 + 1] - widths[i0]) * f;
      for (let i = 0; i < N; i++) { const x = i / (N - 1) - .5; m.set(i, j, p.clone().addScaledVector(w, x * width).addScaledVector(front, (j < M / 2 ? 1 : -1) * Math.cos(x * 7) * .006)); }
    }
    m.done();
  };
  return { mesh: m.mesh, update };
}

// everything between waist and ankle is inside the garment: drop those triangles so nothing pokes through the cloth
export function hideLegs(a, low = .13) {
  const geo = a.mesh.geometry, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, names = a.mesh.skeleton.bones.map(b => b.name);
  const waist = a.where('Pelvis').y + (a.female ? .12 : .05), v = new THREE.Vector3();
  const covered = i => {
    let best = 0, bi = 0; for (let k = 0; k < 4; k++) if (sw.getComponent(i, k) > best) { best = sw.getComponent(i, k); bi = si.getComponent(i, k); }
    if (/Hand|Finger|Forearm|UpperArm/.test(names[bi])) return false;
    a.mesh.getVertexPosition(i, v).applyMatrix4(a.mesh.matrixWorld);
    return v.y < waist && v.y > low;
  };
  const src = geo.index, n = src ? src.count : geo.attributes.position.count, at = i => (src ? src.getX(i) : i);
  const out = [], groups = geo.groups.length ? geo.groups : [{ start: 0, count: n, materialIndex: 0 }], ng = [];
  for (const g of groups) { const start = out.length; for (let i = g.start; i < g.start + g.count; i += 3) { const t = [at(i), at(i + 1), at(i + 2)]; if (!t.every(covered)) out.push(...t); } ng.push({ start, count: out.length - start, materialIndex: g.materialIndex }); }
  geo.setIndex(out); geo.clearGroups(); ng.forEach(g => geo.addGroup(g.start, g.count, g.materialIndex));
}

// ---------- accessories, placed on the bind pose and parented to bones
const ray = new THREE.Raycaster();
function surface(a, y, x = 0) {
  a.mesh.computeBoundingSphere(); ray.set(V(x, y, 1.5), V(0, 0, -1));
  const hit = ray.intersectObject(a.mesh, false)[0]; return hit ? hit.point.z : .1;
}
function eyes(a) { const l = a.where('LEye'), r = a.where('REye'); return { l, r, m: l.clone().add(r).multiplyScalar(.5) }; }
export function bindi(a, scene) {
  const e = eyes(a), y = e.m.y + .033, g = group(scene, [e.m.x, y, surface(a, y) + .002]);
  const red = new THREE.MeshStandardMaterial({ color: '#c3061a', roughness: .35 });
  ball(g, .0052, red, [0, -.008, 0]).scale.z = .25;
  for (const s of [-1, 1]) ball(g, .0042, pbr('#f4c445', { metalness: 1, roughness: .25 }), [s * .003, e.m.y - y - .048, -.004]).visible = s > 0;
  a.bone('Head').attach(g); return g;
}
export function jewels(a, scene) {
  const e = eyes(a), gold = pbr('#f4c445', { metalness: 1, roughness: .22 }), head = a.bone('Head');
  for (const s of [-1, 1]) { const g = group(scene, [s * .076, e.m.y - .055, e.m.z - .085]); ball(g, .011, gold, [0, 0, 0]); const d = add(g, new THREE.ConeGeometry(.014, .022, 14), gold, [0, -.022, 0]); head.attach(g); }
}
export function jasmine(a, scene) {
  const e = eyes(a), g = group(scene, [0, e.m.y - .005, e.m.z - .175]);
  const petal = new THREE.MeshStandardMaterial({ color: '#fbfaf2', roughness: .6 }), leaf = pbr('#3b7d2c', { roughness: .6 });
  for (let i = 0; i < 90; i++) { const k = i / 89, th = (k - .5) * 3.4, p = V(Math.sin(th) * .083, Math.cos(th) * .05 - .012 + (rnd(i) - .5) * .022, -Math.abs(Math.cos(th)) * .022 + (rnd(i + 5) - .5) * .02); ball(g, .0095 + rnd(i + 9) * .003, i % 11 === 5 ? leaf : petal, p.toArray()); }
  for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 9; i++) if (i < 6) ball(g, .007, i === 5 ? pbr('#ff8a1e') : petal, [s * (.07 + i * .0022), -.035 - i * .013, .012 + i * .004]);
  a.bone('Head').attach(g); return g;
}
export function spectacles(a, scene) {
  const e = eyes(a), z = Math.max(surface(a, e.l.y + .028, e.l.x), e.m.z + .02) + .008, g = group(scene, [e.m.x, e.m.y - .002, z]);
  const frame = pbr('#1b1b20', { metalness: .7, roughness: .3 }), half = Math.abs(e.l.x - e.r.x) / 2;
  for (const s of [-1, 1]) {
    add(g, new THREE.TorusGeometry(.024, .0024, 8, 36), frame, [s * half, 0, 0]);
    add(g, new THREE.CircleGeometry(.023, 32), new THREE.MeshPhysicalMaterial({ color: '#dff0ff', transparent: true, opacity: .13, roughness: .02, clearcoat: 1, depthWrite: false }), [s * half, 0, 0]).castShadow = false;
    rod(g, [s * (half + .024), .004, 0], [s * .082, .008, -.1], .0022, frame);
  }
  rod(g, [-half + .024, .006, 0], [half - .024, .006, 0], .0022, frame);
  a.bone('Head').attach(g); return g;
}
export function moustache(a, scene, color = '#140c08', size = 1) {
  const lip = a.where('MUpperLip'), y = lip.y + .009;
  const g = group(scene, [0, y, 0]);
  const hair = new THREE.MeshStandardMaterial({ color, roughness: .96, side: THREE.DoubleSide });
  // Sample the curved lip surface, then draw a continuous field of tapered hairs.
  const span = .031 * Math.sqrt(size);
  const samples = Array.from({ length: 25 }, (_, i) => {
    const k = i / 12 - 1;
    return surface(a, y - .008 * k * k, k * span);
  });
  const vertices = [], indices = [];
  for (let i = 0; i < Math.round(2100 * size); i++) {
    const k = rnd(i + 1) * 2 - 1, side = Math.sign(k);
    const u = (k + 1) * 12, j = Math.floor(u);
    const z = THREE.MathUtils.lerp(samples[j], samples[j+1], u - j);
    const width = (.000085 + .00012 * rnd(i + 41)) * (1 - .6 * Math.abs(k) ** 4);
    const length = (.003 + .004 * rnd(i + 51)) * size;
    const top = (.0035 - Math.abs(k) * .003 - .0015 * Math.exp(-85 * k * k)) * size - .009 * k * k;
    const base = top - rnd(i + 31) * .006 * size;
    const start = vertices.length / 3;
    for (let row = 0; row <= 3; row++) {
      const t = row / 3, w = width * (1 - .95 * t);
      const x = span * k + side * t * length * (.38 + rnd(i + 32) * .68);
      const h = base - length * t * (.8 - .38 * Math.abs(k));
      const d = z + .0005 + .0016 * rnd(i + 17) + .001 * Math.sin(t * Math.PI) - .003 * k * k * t;
      vertices.push(x - w, h, d, x + w, h, d);
      const n = start + row * 2;
      if (row) indices.push(n - 2, n, n - 1, n, n + 1, n - 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  add(g, geometry, hair).castShadow = false;
  a.bone('Head').attach(g);
  return g;
}
export function towel(a, scene, color = '#e8742a') {
  const sh = a.where('L_UpperArm'), x = sh.x - .06, top = sh.y + .055;
  const front = Math.max(surface(a, sh.y - .07, x), .06) + .012, back = -.12;
  const t = canvas(128, 512, (c, w, h) => { c.fillStyle = color; c.fillRect(0, 0, w, h); c.fillStyle = '#fff3dc'; for (const y of [18, 44, h - 56, h - 30]) c.fillRect(0, y, w, 9); for (let i = 0; i < 2200; i++) { c.fillStyle = `rgba(80,30,0,${rnd(i) * .12})`; c.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 2, 3); } });
  const curve = new THREE.CatmullRomCurve3([V(x + .01, top - .34, front + .004), V(x, top - .17, front + .012), V(x, top - .02, front * .6), V(x, top + .01, sh.z - .01), V(x, top - .05, back), V(x + .01, top - .27, back - .02)]);
  const N = 5, M = 40, m = grid(scene, N, M, new THREE.MeshStandardMaterial({ map: t, roughness: .95, side: THREE.DoubleSide }));
  for (let j = 0; j < M; j++) { const p = curve.getPoint(j / (M - 1)); for (let i = 0; i < N; i++) { const u = i / (N - 1) - .5; m.set(i, j, p.clone().add(V(u * .085, Math.sin(j * .7 + i) * .002, Math.sin(u * 9) * .004))); } }
  m.done(); a.bone('Spine2').attach(m.mesh); return m.mesh;
}
export function bangles(a, scene) {
  const gold = pbr('#f4c445', { metalness: 1, roughness: .22 }), red = pbr('#c0122c', { roughness: .25, clearcoat: 1 });
  for (const s of ['L', 'R']) {
    const e = a.where(s + '_Forearm'), h = a.where(s + '_Hand'), d = h.clone().sub(e).normalize();
    for (let i = 0; i < 6; i++) { const m = add(scene, new THREE.TorusGeometry(.031, .0042, 8, 28), i % 3 === 2 ? red : gold, e.clone().lerp(h, .74 + i * .036).toArray()); m.quaternion.setFromUnitVectors(V(0, 0, 1), d); a.bone(s + '_Forearm').attach(m); }
  }
}
// office backpack worn on the back; slip (0..1) drops it off one shoulder
export function backpack(scene) {
  const g = group(scene), body = group(g), black = pbr('#17181c', { roughness: .75 }), trim = pbr('#2c3038', { roughness: .6 });
  box(body, .3, .4, .15, black, [0, -.07, -.215], .06); box(body, .22, .17, .05, trim, [0, -.15, -.3], .025); box(body, .02, .12, .01, pbr('#c9ced6', { metalness: 1, roughness: .3 }), [0, .06, -.295], .004);
  const straps = [-1, 1].map(s => { const c = new THREE.CatmullRomCurve3([V(s * .085, .1, -.18), V(s * .095, .175, -.07), V(s * .1, .162, .05), V(s * .105, .02, .126), V(s * .125, -.19, .1), V(s * .11, -.25, -.14)]); const p = group(g); add(p, new THREE.TubeGeometry(c, 40, .01, 8), black, [0, 0, 0]); return p; });
  g.userData.wear = (a, slip = 0) => {
    const c = a.where('Spine2'), yaw = a.root.rotation.y; g.position.copy(c); g.rotation.set(0, yaw, 0);
    body.position.set(.09 * slip, -.16 * slip, -.02 * slip); body.rotation.z = -.42 * slip;
    straps[1].visible = slip < .35;
  };
  return g;
}

// a pink towel wound round the head (the mestri's thalapaagai)
export function headTowel(a, scene, color = '#ee6fa0') {
  const e = eyes(a), g = group(scene, [0, e.m.y + .05, e.m.z - .08]);
  const t = canvas(256, 256, (c, w, h) => { c.fillStyle = color; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.55)'; for (let y = 10; y < h; y += 42) c.fillRect(0, y, w, 6); for (let i = 0; i < 1800; i++) { c.fillStyle = `rgba(90,0,40,${rnd(i) * .14})`; c.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 2, 2); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 1);
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: .95 });
  for (let i = 0; i < 3; i++) { const r = add(g, new THREE.TorusGeometry(.089 - i * .007, .021, 12, 48), m, [0, i * .024, -i * .003]); r.rotation.set(Math.PI / 2 - .2 + (i - 1) * .11, (i - 1) * .07, i * 2.1); r.scale.set(1, 1.17, 1); }
  const top = add(g, new THREE.SphereGeometry(.078, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), m, [0, .045, -.012]); top.scale.set(1, .82, 1.17);
  ball(g, .026, m, [.07, .035, -.06]).scale.set(1, .8, 1.2);
  const tail = box(g, .012, .13, .05, m, [.096, -.05, -.07], .005); tail.rotation.z = .12;
  a.bone('Head').attach(g); return g;
}

export function cap(a, scene, color = '#1f3550') {
  const e = eyes(a), z = e.m.z - .078;
  a.mesh.computeBoundingSphere(); ray.set(V(0, 3, z), V(0, -1, 0));
  const top = ray.intersectObject(a.mesh, false)[0]?.point.y ?? e.m.y + .13;
  const g = group(scene, [0, top - .064, z]);
  const m = new THREE.MeshStandardMaterial({ color, roughness: .85, side: THREE.DoubleSide });
  add(g, new THREE.SphereGeometry(.098, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), m, [0, 0, 0]).scale.set(.98, .94, 1.14);
  add(g, new THREE.CylinderGeometry(.096, .096, .022, 28, 1, true), m, [0, -.01, 0]).scale.set(1, 1, 1.14);
  box(g, .12, .01, .08, m, [0, -.006, .128], .004).rotation.x = .16;
  a.bone('Head').attach(g); return g;
}
export function watch(a, scene) {
  const e = a.where('L_Forearm'), h = a.where('L_Hand'), d = h.clone().sub(e).normalize();
  const g = group(scene, e.clone().lerp(h, .9).toArray()); g.quaternion.setFromUnitVectors(V(0, 0, 1), d);
  add(g, new THREE.TorusGeometry(.028, .005, 8, 28), pbr('#22272c', { roughness: .8 })); box(g, .03, .012, .03, pbr('#8a9299', { metalness: .9, roughness: .3 }), [0, .03, 0], .004);
  a.bone('L_Forearm').attach(g); return g;
}
export function idCard(a, scene) {
  const c = a.where('Spine2'), z = surface(a, c.y - .02) + .006, g = group(scene, [0, c.y - .02, z]);
  const strap = pbr('#2457a5', { roughness: .8 }), top = a.where('Neck').y;
  for (const s of [-1, 1]) rod(g, [s * .05, top - (c.y - .02) - .02, -.04], [0, -.02, .004], .004, strap);
  box(g, .06, .085, .005, pbr('#f4f6f8', { roughness: .4 }), [0, -.066, .006], .004); box(g, .06, .022, .006, strap, [0, -.035, .007], .002);
  a.bone('Spine2').attach(g); return g;
}

// Grow swept locks on the head's own triangles. Work in metres, then bind to the skull.
export function scalp(a, material, rgb, style) {
  const head = a.bone('Head'), mesh = a.mesh, geo = mesh.geometry;
  if (!head || !Array.isArray(mesh.material)) return;
  const eye = eyes(a).m, cache = new Map(), positions = [], colours = [], strands = [];
  const colour = new THREE.Color().setRGB(...rgb.map(v => v/255),THREE.SRGBColorSpace);
  const read = i => {
    const id = geo.index ? geo.index.getX(i) : i;
    if (!cache.has(id)) cache.set(id,mesh.getVertexPosition(id,V()).applyMatrix4(mesh.matrixWorld));
    return cache.get(id);
  };
  const inv = head.matrixWorld.clone().invert();
  const push = (p,k) => {
    positions.push(...p.clone().applyMatrix4(inv).toArray());
    colours.push(...colour.clone().multiplyScalar(k).toArray());
  };
  for (const group of geo.groups) {
    if (mesh.material[group.materialIndex] !== material) continue;
    for (let i=group.start;i<group.start+group.count;i+=3) {
      const p=read(i), u=read(i+1).clone().sub(p), v=read(i+2).clone().sub(p);
      if (p.y < eye.y-.06) continue;
      const n=u.clone().cross(v), count=Math.floor(n.length()*96000+rnd(i));
      n.normalize();
      for (let j=0;j<count;j++) {
        const id=i*511+j, r=Math.sqrt(rnd(id)), t=rnd(id+41);
        const root=p.clone().addScaledVector(u,r*(1-t)).addScaledVector(v,r*t);
        const rel=root.clone().sub(eye);
        const recession=style==='receding' ? .022*THREE.MathUtils.smoothstep(rel.z,-.11,-.012):0;
        const line=.061+recession-.118*THREE.MathUtils.smoothstep(-rel.z,.025,.15)
          -.012*Math.abs(rel.x)/.09 + .004*Math.sin(54*rel.x);
        if (rel.y < line + .006*rnd(id+9) || n.y < -.5) continue;
        // Leave the ears exposed and brush the front hairline up and back.
        if (rel.y < .022 && Math.abs(rel.x) > .061 && rel.z > -.126) continue;
        const front = THREE.MathUtils.smoothstep(rel.z,-.072,.012);
        const flow=V(.34+.15*Math.sin(rel.x*31),-.55+1.23*front,-1);
        flow.addScaledVector(n,-flow.dot(n)).normalize();
        const side=flow.clone().cross(n).normalize();
        const length=(.008+.011*rnd(id+7))*(style==='swept'?1.48:style==='receding' ? .68:1);
        const width=.00039+.0007*rnd(id+5);
        const bend=.002+.004*rnd(id+3);
        const mid=root.clone().addScaledVector(flow,length*.45).addScaledVector(n,bend);
        const tip=root.clone().addScaledVector(flow,length).addScaledVector(n,bend*.63)
          .addScaledVector(side,.004*(rnd(id+8)-.5));
        const l=root.clone().addScaledVector(side,-width), h=root.clone().addScaledVector(side,width);
        const ml=mid.clone().addScaledVector(side,-width*.66), mh=mid.clone().addScaledVector(side,width*.66);
        const k=.55+1.69*rnd(id+12);
        strands.push({normal:n,base:mid.clone().sub(root),end:tip.clone().sub(root),
          flex:Math.min(1.65,(length/.018)**1.6),band:Math.floor(8*rnd(id+1))});
        push(l,k*.55); push(h,k*.55); push(ml,k);
        push(ml,k); push(h,k*.55); push(mh,k);
        push(ml,k); push(mh,k); push(tip,k*.77);
      }
    }
  }
  if (!positions.length) return;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  g.computeVertexNormals();
  const locks=add(head,g,new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.79,
    specularIntensity:.21,side:THREE.DoubleSide}));
  locks.castShadow=false;
  // Root vertices stay pinned. Apply the load in metres before converting to bone space.
  const attr=g.attributes.position, origin=V().applyMatrix4(inv);
  attr.setUsage(THREE.DynamicDrawUsage);
  const midShift=V(),tipShift=V(),midSlots=[2,3,5,6,7];
  const displace=(index,d) => {
    const j=index*3;
    attr.setXYZ(index,positions[j]+d.x,positions[j+1]+d.y,positions[j+2]+d.z);
  };
  a.animateHair=(t,inputs) => {
    const loads=strandLoads(t,a.root.rotation.y,inputs).map(v=>V(...v));
    for (let i=0;i<strands.length;i++) {
      const {normal,base,end,flex,band}=strands[i];
      bendSegment(midShift,base,normal,loads[band],.27*flex).sub(base).applyMatrix4(inv).sub(origin);
      bendSegment(tipShift,end,normal,loads[band],flex).sub(end).applyMatrix4(inv).sub(origin);
      for(const slot of midSlots) displace(9*i+slot,midShift);
      displace(9*i+8,tipShift);
    }
    attr.needsUpdate=true;
    g.computeVertexNormals();
  };
}
