// Loads and caches every file asset named in the manifest. A missing file is a hard error with the fix.
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

const BLANK = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpRHQAAAABJRU5ErkJggg==';
const missing = (file, e) => new Error(`missing or unreadable asset "${file}": restore the file or fix its path in config/asset-manifest.json (${e?.message || e || 'load failed'})`);

export function createAssets(manifest, registries, quality = 'standard') {
  const manager = new THREE.LoadingManager(); manager.setURLModifier(u => (/\.tga$/i.test(u) ? BLANK : u));
  const fbx = new FBXLoader(manager), gltf = new GLTFLoader(manager);
  const url = f => '/' + f.replace(/^\/+/, '');
  const cache = new Map();
  const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
  const clips = new Map(), sets = new Map(), hdri = new Map(), pending = [];

  // a request issued while the page is busy parsing can be dropped by the browser: try again before failing
  const retry = async (load, tries = 4) => { for (let i = 1; ; i++) { try { return await load(); } catch (e) { if (i >= tries) throw e; console.log('retrying asset', i, e.message); await new Promise(r => setTimeout(r, 150 * i)); } } };
  const fetchImage = file => { let n = 0; return retry(() => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(missing(file)); i.src = url(file) + (n++ ? `?retry=${n}` : ''); })); };
  const image = file => once('img:' + file, () => fetchImage(file));
  const model = file => once('model:' + file, async () => {
    try {
      if (/\.(glb|gltf)$/i.test(file)) { const g = await retry(() => gltf.loadAsync(url(file))); return { scene: g.scene, animations: g.animations }; }
      const m = await retry(() => fbx.loadAsync(url(file))); return { scene: m, animations: m.animations };
    } catch (e) { throw missing(file, e); }
  });
  // motion capture: keep bone rotations and hip height, drop root travel so the timeline owns movement
  async function loadClip(name) {
    if (clips.has(name)) return;
    const def = registries.clip.get(name);
    const src = await model(def.file);
    const c = (def.clip ? THREE.AnimationClip.findByName(src.animations, def.clip) : src.animations[0]).clone();
    c.tracks = c.tracks.filter(t => !/Footsteps|MotionExtractionHelper|\.scale$/.test(t.name) && (!/\.position$/.test(t.name) || t.name === 'Bip01.position'));
    const root = c.tracks.find(t => t.name === 'Bip01.position');
    if (root) { const x0 = root.values[0]; for (let i = 0; i < root.values.length; i += 3) { root.values[i] -= x0; root.values[i + 2] = 0; } }
    clips.set(name, c);
  }
  const retargeted = new Map();
  // retarget = { boneMap: { "Head": "mixamorigHead", ... } } : rename Rocketbox bone tracks onto another rig
  function clip(name, retarget) {
    const c = clips.get(name); if (!c) throw new Error(`motion clip "${name}" was not loaded`);
    if (!retarget?.boneMap) return c;
    const key = name + JSON.stringify(retarget.boneMap);
    if (!retargeted.has(key)) {
      const tracks = [];
      for (const t of c.tracks) { const [b, prop] = t.name.split('.'), to = retarget.boneMap[b.replace(/^Bip01_?/, '') || 'Root']; if (to && prop === 'quaternion') { const x = t.clone(); x.name = `${to}.quaternion`; tracks.push(x); } }
      retargeted.set(key, new THREE.AnimationClip(name, c.duration, tracks));
    }
    return retargeted.get(key);
  }
  function loadTexture(file, srgb, rx, ry) {
    // Share the GPU source across different UV transforms.
    const base = once('source:' + srgb + ':' + file, () => {
      const texture = new THREE.Texture();
      pending.push(image(file).then(img => { texture.image = img; texture.needsUpdate = true; }));
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = 8;
      if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
      return texture;
    });
    return once(['tex', file, srgb, rx, ry].join(':'), () => {
      const texture = base.clone();
      texture.repeat.set(rx, ry);
      return texture;
    });
  }
  // PBR set from the manifest: diffuse + normal (+ roughness / ao when listed)
  function textureSet(name, rx, ry) {
    const entry = manifest.textures?.[name]; if (!entry) throw new Error(`texture set "${name}" is not in the asset manifest`);
    const key = `${name}:${rx}:${ry}`;
    const d = entry.high && (quality === 'ultra' || (quality === 'standard' && !entry.high.diffuse.includes('_4k')))
      ? { ...entry, ...entry.high } : entry;
    if (!sets.has(key)) {
      const maps = { diffuse: loadTexture(d.diffuse, true, rx, ry), normal: loadTexture(d.normal, false, rx, ry) };
      for (const channel of ['roughness', 'metalness', 'ao', 'height']) {
        if (d[channel]) maps[channel] = loadTexture(d[channel], false, rx, ry);
      }
      sets.set(key, maps);
    }
    return sets.get(key);
  }
  async function loadHdri(preset) {
    const file = manifest.hdri?.[preset]; if (!file) return null;
    if (!hdri.has(preset)) { try { const t = await once('hdr:' + file, () => new HDRLoader().loadAsync(url(file))); t.mapping = THREE.EquirectangularReflectionMapping; hdri.set(preset, t); } catch (e) { throw missing(file, e); } }
    return hdri.get(preset);
  }
  // Builders are synchronous. Resolve each requested model once before frame zero.
  function place(id, parent, size, axis = 'y', node, ceiling = false, configure) {
    const file = manifest.scenery[id];
    if (!file) throw missing(id);
    pending.push(model(file).then(({ scene }) => {
      const source = node ? scene.getObjectByName(node) : scene;
      if (!source) throw missing(file, node);
      const item = source.clone(true);
      const bounds = new THREE.Box3().setFromObject(item, true);
      const scale = size / bounds.getSize(new THREE.Vector3())[axis];
      if (!(scale > 0 && Number.isFinite(scale))) throw missing(file, 'invalid bounds');
      const offset = bounds.getCenter(new THREE.Vector3());
      offset.y = ceiling ? bounds.max.y : bounds.min.y;
      item.position.sub(offset).multiplyScalar(scale);
      item.scale.multiplyScalar(scale);
      item.traverse(o => { if (o.isMesh) { o.userData.sharedModel = true; o.castShadow = o.receiveShadow = true; } });
      configure?.(item);
      parent.add(item);
    }));
    return parent;
  }
  const ready = async () => { await Promise.all(pending); };
  return { place, image, model, loadClip, clip, textureSet, loadHdri, hdri: preset => hdri.get(preset), ready };
}
