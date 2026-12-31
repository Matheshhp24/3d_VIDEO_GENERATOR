import { complexion } from './surface.js';
import { bindHair, headLag } from './performance.js';
// Generic rigged character: loads any registered model, dresses it from an appearance, poses it
// deterministically (two-clip cross-fade), sets face shapes and solves limb IK. No story knowledge here.
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { paintSuit, paintBody, paintHead, paintHairCards, skinRoughness } from './appearance.js';
import { BODY, HAIR, SKIN } from './character-registry.js';
import * as wear from './wardrobe.js';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const texture = (src, srgb) => { const t = new THREE.Texture(src); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };

export function createAvatarFactory({ registries, assets, quality }) {
  // The male heads already have textured scalp geometry. Additional hair
  // cards on these rigs produce a row of opaque horizontal bands.
  const hiddenCards = new THREE.MeshBasicMaterial({ visible: false });
  const painted = new Map(), detailMaps = new Map();
  const maxSize = quality.width < 1000 ? 1024 : 2048;

  async function materials(modelDef, a) {
    const key = JSON.stringify([modelDef.name, a.skinTone, a.hairColor, a.top, a.bottom, a.footwear]);
    if (painted.has(key)) return painted.get(key);
    const tx = k => assets.image(modelDef.tex + '_' + (modelDef.texExt ? k.replace('.jpg','.'+modelDef.texExt) : k));
    const [bc, bn, hc, hn] = await Promise.all([tx('body_color.jpg'), tx('body_normal.jpg'),
      modelDef.detail ? assets.image(modelDef.detail + '_head_color.png') : tx('head_color.jpg'), tx('head_normal.jpg')]);
    if (modelDef.detail && !detailMaps.has(modelDef.detail)) {
      const [head, body] = await Promise.all(['head', 'body'].map(async part => {
        const spec = await assets.image(modelDef.detail + '_' + part + '_specular.png');
        return texture(skinRoughness(spec, part === 'head', maxSize));
      }));
      detailMaps.set(modelDef.detail, { head, body });
    }
    const maps = detailMaps.get(modelDef.detail);
    const op = modelDef.opacity && modelDef.gender === 'female' ? await tx('opacity.png') : null;
    const std = o => new THREE.MeshStandardMaterial({ roughness: .74, metalness: 0, envMapIntensity: .85, ...o });
    const female = modelDef.gender === 'female';
    const mats = {
      body: std({ normalScale: new THREE.Vector2(1.23,1.23), map: texture(paintBody(bc, modelDef.atlas, a, maxSize, modelDef.skinGain), true), normalMap: texture(bn), roughness: maps ? 1 : .74, roughnessMap: maps?.body || null }),
      head: std({ map: texture(paintHead(hc, female, a, maxSize, modelDef.skinGain), true), normalMap: texture(hn), normalScale: new THREE.Vector2(1.32, 1.32), roughness: maps ? 1 : .58, roughnessMap: maps?.head || null }),
      opacity: op && new THREE.MeshPhysicalMaterial({ specularIntensity: .045, map: texture(paintHairCards(op, a, maxSize), true), alphaTest: .38, alphaToCoverage: true, roughness: .92, side: THREE.DoubleSide }),
    };
    painted.set(key, mats); return mats;
  }

  // appearance: output of resolveCharacter(). `scene` receives garments that are rebuilt every frame.
  async function create(appearance, scene) {
    const a = appearance, def = registries.model.get(a.model);
    const source = await assets.model(def.file);
    const model = cloneSkinned(source.scene);
    const glb = !def.tex;
    const mats = glb ? null : await materials(def, a);
    const human = def.profile === 'makehuman', partsByName = {};
    let mesh = null;
    model.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
      if (o.morphTargetInfluences) { o.morphTargetInfluences = o.morphTargetInfluences.map(() => 0); mesh = o; }
      if (human) {
        partsByName[o.name]=o;
        o.material=o.material.clone();
        if (o.name==='Skin') {
          const tone=SKIN[a.skinTone]||SKIN.medium;
          o.material.color.setRGB(...tone.map((v,i)=>v*[.94,.85,.81][i]));
          o.material.normalScale.setScalar(a.age>36 ? .73 : .48);
          o.material.roughness=.56;
          complexion(o);
          if (def.skinGain>1) o.material.color.multiplyScalar(def.skinGain);
        }
        if (o.name==='Outfit' && o.material.map?.image) {
          o.material.map=texture(paintSuit(o.material.map.image,def.outfit,a,maxSize),true);
          o.material.map.flipY=false;
        }
        if(o.name==='Brows')o.material.alphaTest=.53;
        if(o.name==='Shoes' && a.footwear)o.material.color.set(a.footwear.color).multiplyScalar(1.7);
        if (o.name==='Hair') {
          const tint=HAIR[a.hairColor]||HAIR.black;
          o.material.color.setRGB(...tint.map(x=>.17+x/165));
          o.material.alphaTest=.24;
          o.material.roughness=.63;
        }
      }
      mesh ||= o;
      if (mats) o.material = [].concat(o.material).map(m => m.name.split('_')[1] === 'opacity' && !mats.opacity ? hiddenCards : mats[m.name.split('_')[1]] || mats.body);
    });
    if(human) mesh=partsByName.Skin;
    const root = new THREE.Group(); root.name = 'character';
    model.scale.setScalar(def.scale ?? .01); root.add(model); scene.add(root);
    root.updateMatrixWorld(true);
    const nativeHeight = new THREE.Box3().setFromObject(model, true).max.y || 1.75;
    const s = a.height / nativeHeight, girth = BODY[a.bodyType];
    root.scale.set(s * girth[0], s * girth[1], s * girth[2]); root.updateMatrixWorld(true);

    const map = def.boneMap || {};
    const bone = n => model.getObjectByName(map[n] || 'Bip01_' + n) || model.getObjectByName('Bip01' + n) || model.getObjectByName(n);
    // Calibrate once because the FBX pivot is at the base of the skull.
    const headBind = bone('Head');
    const restFrame=headBind?.getWorldQuaternion(Q());
    const opticalAxis = headBind && V().set(0, 0, 1).applyQuaternion(headBind.getWorldQuaternion(Q()).invert());
    const bind = []; model.traverse(o => o.isBone && bind.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]));
    const rest = new Map(bind.map(([bone, , q]) => [bone, q]));
    const mixer = new THREE.AnimationMixer(model);
    const second = new Map();
    const reset = () => { mixer.stopAllAction(); for (const [b, p, q, sc] of bind) { b.position.copy(p); b.quaternion.copy(q); b.scale.copy(sc); } };

    function clip(name) {
      if (glb) { const own = def.animations?.[name] || name, c = THREE.AnimationClip.findByName(source.animations, own); if (c) return c; }
      return assets.clip(name, def.retarget);
    }
    // clipA at timeA blended towards clipB at timeB with weight w; fresh from the bind pose every call
    function pose(nameA, timeA, nameB = null, timeB = 0, w = 0) {
      reset();
      const play = (c, t, weight) => { const act = mixer.clipAction(c); act.reset(); act.setEffectiveWeight(weight); act.play(); act.time = ((t % c.duration) + c.duration) % c.duration; };
      play(clip(nameA), timeA, nameB ? 1 - w : 1);
      if (nameB) { let c = clip(nameB); if (nameB === nameA) { if (!second.has(nameB)) second.set(nameB, c.clone()); c = second.get(nameB); } play(c, timeB, w); }
      mixer.update(0);
      if(human) {
        const lag=headLag(clip(nameA),timeA);
        api.hairLag=nameB ? headLag(clip(nameB),timeB).map((v,i)=>lag[i]+w*(v-lag[i])) : lag;
        // Shorten the neck to accommodate the fitted wardrobe's lower neckline.
        headBind.position.x-=1.65;
        headBind.scale.y*=1.035;
      }
      root.updateMatrixWorld(true);
    }

    const dict = mesh?.morphTargetDictionary, keys = dict ? Object.keys(dict) : [];
    const indexCache = {};
    function face(weights) {
      if (!dict) return;
      if (human) {
        for(const side of ['Left','Right']){
          const eye=bone(side[0]+'Eye');
          const yaw=((weights['EyeLookIn'+side]||0)-(weights['EyeLookOut'+side]||0))*(side==='Left'?-1:1);
          const pitch=(weights['EyeLookDown'+side]||0)-(weights['EyeLookUp'+side]||0);
          if(eye){
            const rotation=Q().setFromEuler(new THREE.Euler(pitch*.58,yaw*.49,0));
            const bind=headBind.getWorldQuaternion(Q()).multiply(restFrame.clone().invert());
            rotateWorld(eye,bind.clone().multiply(rotation).multiply(bind.invert()));
          }
        }
        const pair=key=>((weights[key+'Left']||0)+(weights[key+'Right']||0))*.5;
        weights={...weights, MouthSmile:pair('MouthSmile'), MouthFrown:pair('MouthFrown'),
          MouthStretch:pair('MouthStretch'),InnerLeft:weights.BrowInnerUp||0,InnerRight:weights.BrowInnerUp||0,
          MouthPucker:(weights.MouthPucker||0)+(weights.MouthFunnel||0)};
      }
      mesh.morphTargetInfluences.fill(0);
      for (const [n, v] of Object.entries(weights)) { const i = indexCache[n] ??= dict[keys.find(k => k === n || k.endsWith('_' + n))] ?? -1; if (i >= 0) mesh.morphTargetInfluences[i] = v; }
      if (human) partsByName.Brows.morphTargetInfluences.splice(0,keys.length,...mesh.morphTargetInfluences);
    }

    function aim(b, child, to, k) {
      const from = child.getWorldPosition(V()).sub(b.getWorldPosition(V())).normalize();
      const dq = Q().setFromUnitVectors(from, to.clone().normalize());
      const wq = b.getWorldQuaternion(Q()), pq = b.parent.getWorldQuaternion(Q());
      b.quaternion.slerp(pq.invert().multiply(dq).multiply(wq), k);
      b.updateMatrixWorld(true);
    }
    // two-bone IK. limb 'arm' or 'leg', side 'L' or 'R': end joint goes to `target`, middle joint towards `pole`
    const CHAINS = { arm: ['UpperArm', 'Forearm', 'Hand'], leg: ['Thigh', 'Calf', 'Foot'] };
    function reach(side, target, pole, k = 1, limb = 'arm', localSolve = false) {
      if (k <= 0) return;
      root.updateMatrixWorld(true);
      const [up, mid, end] = CHAINS[limb].map(n => bone(`${side}_${n}`));
      if (!up || !mid || !end) return;
      // Solve precision contacts in the upper arm parent space. World-space
      // quaternions are distorted by non-uniform body proportions.
      const inverse = localSolve ? up.parent.matrixWorld.clone().invert() : null;
      const pos = b => localSolve ? b.getWorldPosition(V()).applyMatrix4(inverse) : b.getWorldPosition(V());
      if (localSolve) {
        target = target.clone().applyMatrix4(inverse);
        pole = pole.clone().applyMatrix4(inverse);
      }
      const s0 = pos(up), e = pos(mid), h = pos(end);
      const l1 = s0.distanceTo(e), l2 = e.distanceTo(h);
      const dir = V().copy(target).sub(s0), d = clamp(dir.length(), Math.abs(l1 - l2) + .01, l1 + l2 - .002); dir.normalize();
      const bend = V().copy(pole).sub(s0); bend.addScaledVector(dir, -bend.dot(dir)).normalize();
      const cos = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
      const elbow = V().copy(s0).addScaledVector(dir, l1 * cos).addScaledVector(bend, l1 * Math.sqrt(1 - cos * cos));
      if (localSolve) {
        const orient = (b,child,direction) => {
          const local = direction.transformDirection(up.parent.matrixWorld)
            .transformDirection(b.parent.matrixWorld.clone().invert());
          const from = child.position.clone().normalize().applyQuaternion(b.quaternion);
          b.quaternion.premultiply(Q().setFromUnitVectors(from,local)).normalize();
          b.updateMatrixWorld(true);
        };
        orient(up,mid,elbow.clone().sub(s0));
        orient(mid,end,target.clone().sub(pos(mid)));
        return;
      }
      aim(up, mid, elbow.clone().sub(s0), k);
      aim(mid, end, V().copy(s0).addScaledVector(dir, d).sub(mid.getWorldPosition(V())), k);
    }
    function rotateWorld(b, q) { const wq = b.getWorldQuaternion(Q()), pq = b.parent.getWorldQuaternion(Q()); b.quaternion.copy(pq.invert().multiply(q).multiply(wq)); b.updateMatrixWorld(true); }
    // turn head (and a little neck) towards a world point, limited to a natural range
    function lookAt(point, k = 1) {
      const h = bone('Head'); if (!h) return;
      root.updateMatrixWorld(true);
      const eyes = bone('LEye') && bone('REye')
        ? bone('LEye').getWorldPosition(V()).lerp(bone('REye').getWorldPosition(V()), .5)
        : h.getWorldPosition(V());
      const want = V().copy(point).sub(eyes).normalize();
      const facing = opticalAxis.clone().applyQuaternion(h.getWorldQuaternion(Q()));
      const dq = Q().setFromUnitVectors(facing, want), angle = 2 * Math.acos(clamp(Math.abs(dq.w), 0, 1));
      rotateWorld(h, Q().slerp(dq, k * Math.min(1, .85 / Math.max(angle, .001))));
    }
    // small head gestures on top of the clip: nod (pitch) and shake (yaw)
    function turnHead(pitch, yaw) {
      const h = bone('Head'); if (!h) return;
      const right = V().set(1, 0, 0).applyQuaternion(root.getWorldQuaternion(Q()));
      rotateWorld(h, Q().setFromAxisAngle(V().set(0, 1, 0), yaw).multiply(Q().setFromAxisAngle(right, pitch)));
    }
    // forward bend of the upper body (age stoop, leaning back in surprise)
    function lean(angle) {
      const sp = bone('Spine1'); if (!sp || !angle) return;
      const right = V().set(1, 0, 0).applyQuaternion(root.getWorldQuaternion(Q()));
      rotateWorld(sp, Q().setFromAxisAngle(right, angle));
    }
    function grip(side, k = 1) {
      for (let f = 0; f < 5; f++) for (const j of ['', '1', '2']) { const b = bone(`${side}_Finger${f}${j}`); if (b) b.rotateZ((f ? -.75 : -.2) * k); }
      root.updateMatrixWorld(true);
    }
    const where = n => { root.updateMatrixWorld(true); const b = bone(n); return b ? b.getWorldPosition(V()) : root.getWorldPosition(V()).add(V().set(0, a.height * .8, 0)); };

    // Wrist and phalanges use the rig's bind axes. Never accumulate clip curls.
    function orientHand(side, direction, thumbSide) {
      const wrist = bone(side + '_Hand');
      if (!wrist) return;
      for (let digit = 0; digit < 5; digit++) for (const suffix of ['', '1', '2']) {
        const joint = bone(side + '_Finger' + digit + suffix);
        if (rest.has(joint)) joint.quaternion.copy(rest.get(joint));
      }
      const inverse = wrist.parent.matrixWorld.clone().invert();
      const x = direction.clone().transformDirection(inverse);
      const y = thumbSide.clone().transformDirection(inverse).cross(x).normalize();
      const z = x.clone().cross(y);
      wrist.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      wrist.updateMatrixWorld(true);
    }
    function pointDigit(name, direction) {
      const joint = bone(name);
      if (!joint) return;
      const local = direction.clone().transformDirection(joint.matrixWorld.clone().invert());
      joint.quaternion.multiply(Q().setFromUnitVectors(V().set(1, 0, 0), local));
      joint.updateMatrixWorld(true);
    }
    const api = { human, shoes:partsByName.Shoes, padClearance:def.padClearance, orientHand, pointDigit, root, model, mesh, female: def.gender === 'female', height: a.height, scale: s, appearance: a, pose, face, reach, lookAt, turnHead, lean, grip, bone, where, clipDuration: n => clip(n).duration, updates: [], extras: [] };

    // dress while standing at the origin in the bind pose
    if (!glb || human) {
      reset(); root.updateMatrixWorld(true);
      const parts = new Set(a.accessories);
      if(human)bindHair(api,partsByName.Hair);
      const track = make => { const before = new Set(scene.children); make(); for (const c of scene.children) if (!before.has(c)) api.extras.push(c); };
      if (def.detail && !parts.has('cap') && !parts.has('headTowel')) {
        wear.scalp(api, mats.head, HAIR[a.hairColor],def.hair);
      }
      const skirted = a.garment === 'saree' || a.garment === 'long-skirt' || a.garment === 'veshti' || a.garment === 'lungi';
      if (skirted) {
        const lower = human ? partsByName.Outfit : mesh;
        lower.geometry = lower.geometry.clone(); wear.hideLegs({...api,mesh:lower});
        const colour = a.garment === 'saree' ? [a.top.color, '#e8b83a', 'rgba(255,200,90,.45)', 4] : a.garment === 'long-skirt' ? [a.bottom.color, '#d9a63a', null, 4] : a.garment === 'veshti' ? ['#f1ede2', '#c99a22', null, 3] : ['#56719a', '#d8d2bd', null, 3];
        const cloth = wear.cloth(...colour);
        track(() => { const sk = wear.skirt(api, scene, cloth, { wide: girth[0] }); api.updates.push(() => sk.update()); });
        if (a.garment === 'saree') track(() => { const p = wear.pallu(api, scene, cloth); api.updates.push(t => p.update(t)); });
      }
      if (a.facialHair !== 'none') track(() => wear.moustache(api, scene, a.hairColor === 'black' ? '#140c08' : `rgb(${a.hairColor === 'grey' || a.hairColor === 'white' ? '190,188,182' : '96,88,80'})`, a.facialHair === 'thick-moustache' ? 1.3 : .8));
      for (const p of ['spectacles', 'towel', 'headTowel', 'bindi', 'jasmine', 'bangles', 'cap', 'watch', 'idCard']) if (parts.has(p)) track(() => wear[p](api, scene));
      if (parts.has('jewellery')) track(() => wear.jewels(api, scene));
      if (parts.has('backpack')) track(() => { const b = wear.backpack(scene); api.updates.push(() => b.userData.wear(api)); });
    }
    api.setVisible = v => { root.visible = v; for (const x of api.extras) x.visible = v; };
    return api;
  }
  return { create };
}
