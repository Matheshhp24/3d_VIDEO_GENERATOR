import {performance as animateBody} from '../characters/performance.js';
// Orchestrator: builds what the story declares and applies the timeline for one absolute time.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createKit } from '../environments/procedural-builder.js';
import { buildEnvironment } from '../environments/environment-registry.js';
import { createAvatarFactory } from '../characters/avatar.js';
import { resolveCharacter } from '../characters/character-registry.js';
import { ARM_POSES, holdProp, placeObject, frame as bodyFrame } from '../characters/interactions.js';
import { animateFace, mouth } from '../characters/expressions.js';
import { drivingState, compileScene, sceneAt, actorState, propState, resolvePlace, clamp, ease, lerp } from './timeline.js';
import { TIME_OF_DAY } from './lighting-presets.js';
import { blendPresets } from './lighting.js';
import { cameraAt } from './camera.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const RAD = Math.PI / 180;
const seedOf = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);

export async function createSceneManager({ story, registries, assets, materials, stage, lighting, rain, quality, envelope, fps }) {
  const { scene } = stage, owned = [];
  const kit = createKit({ THREE, RoundedBoxGeometry, mat: materials, quality, owned, place: assets.place });
  kit.place = assets.place;
  const ctx3 = { THREE, kit, mat: materials, quality };
  const avatars = createAvatarFactory({ registries, assets, quality });

  // ----- characters -----
  const cast = new Map();
  const declared = new Map(story.characters.map(c => [c.id, resolveCharacter(registries, c)]));
  const clipNames = new Set(['idle_neutral_01', 'f_idle_neutral_01', 'walk_neutral', 'f_walk_neutral', 'sit_table_idle_neutral_01', 'f_sit_table_idle_neutral_01']);
  for (const s of story.scenes) {
    const names = [...(s.actors || []).map(a => [a.character, a.animation || 'idle']), ...(s.events || []).filter(e => e.actor).map(e => [e.actor, e.action])];
    for (const [id, name] of names) { const a = registries.animation.get(name); if (a.clips) clipNames.add(a.clips[registries.model.get(declared.get(id).model).gender]); }
  }
  await Promise.all([...clipNames].map(n => assets.loadClip(n)));
  for (const [id, a] of declared) cast.set(id, await avatars.create(a, scene));

  const seats = new Map();
  for (const s of story.scenes) {
    if (story.environments.find(e => e.id === s.environment).preset !== 'classroom') continue;
    for (const actor of s.actors || []) if (actor.animation === 'sit' && !seats.has(actor.character)) {
      seats.set(actor.character, kit.chair(scene, [0, 0, 0]));
    }
  }
  // ----- environments -----
  const envs = new Map();
  const envDecl = new Map(story.environments.map(e => [e.id, e]));
  const lampsAt = e => { const p = e.lighting || TIME_OF_DAY[e.timeOfDay] || registries.environment.get(e.preset).time; return registries.lighting.get(p).lamps > .4; };
  const extras = new Map();   // background people and traffic per environment
  for (const e of story.environments) {
    const def = registries.environment.get(e.preset), options = e.options || {};
    const env = buildEnvironment(def, { ...ctx3, options, lamps: lampsAt(e) });
    env.group.visible = false; scene.add(env.group); envs.set(e.id, env);
    const people = [], traffic = [];
    const roster = ['middle-aged-man', 'office-employee-female', 'village-resident-male', 'college-student-female', 'delivery-worker', 'village-resident-female'];
    for (let i = 0; i < Math.min(6, options.pedestrians || 0) && def.walkPaths.length; i++) {
      const who = resolveCharacter(registries, { id: 'bg', preset: roster[(i + seedOf(e.id)) % roster.length] });
      await assets.loadClip(who.gender === 'female' ? 'f_walk_neutral' : 'walk_neutral');
      people.push(await avatars.create(who, scene));
    }
    const colours = ['#b7bcc2', '#2f4d7a', '#8a2b24', '#e8e8e4', '#2c2f33', '#3b6b55'];
    for (let i = 0; i < Math.min(5, options.traffic || 0) && def.drivePaths.length; i++) {
      const type = i % 2 ? 'autoRickshaw' : 'car';
      const built = registries.prop.get(type).build(ctx3, i % 2 ? {} : { color: colours[(i + seedOf(e.id)) % colours.length] });
      scene.add(built.group); built.group.visible = false; traffic.push(built);
    }
    extras.set(e.id, { people, traffic });
  }

  // ----- props -----
  async function makeProp(type, options = {}) {
    const def = registries.prop.get(type);
    let built;
    if (def.file) { const src = await assets.model(def.file); const group = new THREE.Group(), m = src.scene.clone(true); m.scale.setScalar(def.scale ?? 1); m.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); group.add(m); built = { group }; }
    else built = def.build(ctx3, options);
    built.group.visible = false; scene.add(built.group);
    return { def, built, options, object: built.group };
  }
  const props = new Map();
  for (const p of story.props || []) props.set(p.id, await makeProp(p.type, p.options));
  const autoProps = new Map();   // phone / paper / glass an action brings with it
  for (const s of story.scenes) for (const e of s.events || []) {
    if (!e.actor) continue; const a = registries.animation.get(e.action);
    if (a.prop && !e.prop && !autoProps.has(`${e.actor}:${a.prop}`)) autoProps.set(`${e.actor}:${a.prop}`, await makeProp(a.prop, a.prop === 'smartphone' ? { screen: e.screen || { title: '', lines: [] } } : {}));
  }

  // ----- effects -----
  const effects = story.scenes.map(s => (s.events || []).filter(e => e.action === 'effect' && !e.actor).map(e => { const built = registries.effect.get(e.effect).build(ctx3); built.group.visible = false; built.group.traverse(o => { o.userData.noAO = true; }); scene.add(built.group); return { e, built }; }));

  // soft contact shadow under characters and vehicles
  const blobTex = kit.canvasTexture(128, 128, g => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(0,0,0,.6)'); q.addColorStop(.6, 'rgba(0,0,0,.28)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const blobs = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blobMat); m.rotation.x = -Math.PI / 2; m.userData.noAO = true; m.visible = false; scene.add(m); return m; });

  const compiled = story.scenes.map((s, i) => compileScene(story, i, registries, envs.get(s.environment)));

  // ----- per-frame -----
  function lightingFor(index, local) {
    const s = story.scenes[index], decl = envDecl.get(s.environment), def = registries.environment.get(decl.preset);
    const weather = s.weather || decl.weather || 'clear';
    let name = s.lighting || decl.lighting || TIME_OF_DAY[decl.timeOfDay] || def.time;
    if (!def.indoor && weather === 'rain') name = 'rainy'; else if (!def.indoor && weather === 'cloudy') name = 'cloudy';
    let preset = registries.lighting.get(name), shown = name;
    for (const e of compiled[index].events.filter(e => e.action === 'lighting' && e.time <= local)) {
      const k = ease((local - e.time) / (e.duration ?? 2)), next = registries.lighting.get(e.preset);
      preset = blendPresets(preset, next, k); if (k >= .5) shown = e.preset;
    }
    if (weather === 'fog') preset = { ...preset, fog: preset.fog + .06 };
    return { preset, name: shown, weather, def };
  }

  function apply(t, frameNo) {
    const index = sceneAt(story, t), c = compiled[index], s = c.scene, local = clamp(t - s.start, 0, c.len - 1e-4);
    const env = envs.get(s.environment), lit = lightingFor(index, local);
    const raining = !lit.def.indoor && (lit.weather === 'rain' || lit.name === 'rainy');
    for (const [id, e] of envs) e.group.visible = id === s.environment;
    env.update(t);
    for (const a of cast.values()) a.setVisible(false);
    for (const p of [...props.values(), ...autoProps.values()]) p.object.visible = false;
    for (const x of extras.values()) { x.people.forEach(a => a.setVisible(false)); x.traffic.forEach(v => (v.group.visible = false)); }
    for (const list of effects) for (const f of list) f.built.group.visible = false;
    let blobCount = 0;
    const blob = (p, w, d, ry = 0) => { const m = blobs[blobCount++]; if (!m) return; m.visible = true; m.position.set(p.x, p.y + .016, p.z); m.scale.set(w, d, 1); m.rotation.z = ry; };
    blobs.forEach(m => (m.visible = false));

    // props at their timeline place
    const pstate = new Map();
    for (const track of c.props) {
      const st = propState(track, local), p = props.get(track.id); pstate.set(track.id, st);
      // custody changes caused by characters' hand actions
      for (const e of c.events) {
        if (!e.actor || e.prop !== track.id) continue;
        const at = e.time + (['pickUp', 'putDown', 'handOver'].includes(e.action) ? (e.duration ?? registries.animation.get(e.action).duration) * .5 : 0);
        if (local < at) continue;
        if (e.action === 'pickUp' || e.action === 'hold') { st.holder = e.actor; st.visible = true; }
        else if (e.action === 'handOver') st.holder = e.to;
        else if (e.action === 'putDown') { st.holder = null; st.putDown = e; }
      }
      p.object.visible = st.visible; p.object.position.set(...st.pos); p.object.rotation.set(0, st.yaw, 0); p.object.scale.setScalar(st.scale);
      if (p.def.vehicle && p.built.drive) {
        const scale = Math.max(.001, st.scale);
        const controls = drivingState(track, local, p.built.wheelbase, scale);
        p.built.drive(st.travelled / scale, controls, lit.preset.lamps);
      } else p.built.animate?.(t, st.travelled);
      if (st.screen) p.built.screen?.(st.screen);
    }

    // characters: root, motion clip, body adjustments
    for (const seat of seats.values()) seat.visible = false;
    const states = new Map();
    for (const track of c.actors) {
      const a = cast.get(track.id), st = actorState(track, local), gender = a.female ? 'female' : 'male';
      states.set(track.id, st); a.setVisible(true);
      a.root.position.set(...st.pos); a.root.rotation.set(0, st.yaw, 0);
      const seated = st.arm && registries.animation.get(st.arm.event.action).seats;
      const seat = seats.get(track.id);
      if (seat && env.def.name === 'classroom' && st.body.event.action === 'sit' && !seated) {
        seat.visible = true;
        seat.position.copy(a.root.position);
        seat.rotation.y = st.yaw;
      }
      const anim = ev => registries.animation.get(seated ? 'sit' : ev.action);
      const rate = a.appearance.age >= 62 ? .75 : 1, seed = seedOf(track.id) % 100 / 37;
      const time = (ev, since) => {
        const d = anim(ev);
        if (d.move) { // step length follows the distance covered, so feet do not slide
          return st.travelled / (d.move*(a.human ? a.height/1.78 : 1)) + seed * .1; }
        return (since + seed) * rate * (ev.speed ?? 1) * d.rate;
      };
      const cur = anim(st.body.event), prev = st.body.prev && anim(st.body.prev);
      a.pose(prev ? prev.clips[gender] : cur.clips[gender], prev ? time(st.body.prev, local - st.body.prev.time) : time(st.body.event, st.body.since),
        prev ? cur.clips[gender] : null, time(st.body.event, st.body.since), st.body.fade);
      if (a.human) animateBody(a,t,seed,st,cur,seated);
      let lean = a.appearance.age >= 62 ? .2 : 0; lean += (prev?.lean || 0)*(1-st.body.fade) + (cur.lean || 0)*(prev ? st.body.fade : ease(st.body.since / .25));
      a.lean(lean);
      for (const g of st.gestures) {
        const def = registries.animation.get(g.event.action), d = g.event.duration ?? def.duration, w = Math.sin(clamp(g.since / d) * Math.PI);
        if (def.gesture === 'nod') a.turnHead((.5-.5*Math.cos(g.since * 10)) * .24 * w, 0); else a.turnHead(0, Math.sin(g.since * 9) * .28 * w);
      }
    }

    // hand actions
    const sub = {
      time: t,
      prop: id => props.get(id), avatar: id => cast.get(id),
      auto: (type, a) => { const id = [...cast].find(([, v]) => v === a)[0]; return autoProps.get(`${id}:${type}`); },
      point: target => pointOf(target),
      dropSpot: (a, e) => {
        if (e.position) return V(...e.position);
        if (e.to !== undefined) { const p = resolvePlace(typeof e.to === 'string' ? { mark: e.to } : { position: e.to }, env.def.anchors).pos; return V(...p); }
        const f = bodyFrame(a); return V(a.root.position.x, .77, a.root.position.z).addScaledVector(f.fwd, .42);
      },
      mount: (a, vehicle) => {
        const v = vehicle.def.vehicle; vehicle.object.updateMatrixWorld(true);
        const world = p => vehicle.object.localToWorld(V(...p));
        a.root.rotation.y = vehicle.object.rotation.y; a.root.updateMatrixWorld(true);
        a.root.position.add(world(v.seat).sub(a.where('Pelvis')));
        a.root.updateMatrixWorld(true);
        const f = bodyFrame(a);
        for (const [side, i] of [['L', 0], ['R', 1]]) {
          a.reach(side, world(v.feet[i]), world(v.feet[i]).add(V(0, .7, 0)).addScaledVector(f.fwd, .6), 1, 'leg');
          a.reach(side, world(v.handles[i]), f.at(side === 'R' ? .7 : -.7, -.3, 0), 1); a.grip(side, .8);
        }
      },
    };
    function pointOf(target) {
      if (Array.isArray(target)) return V(...target);
      if (target === 'camera') return lastEye.clone();
      if (cast.has(target) && states.has(target)) return cast.get(target).where('Head').add(V(0, .05, 0));
      if (props.has(target) && pstate.has(target)) return props.get(target).object.position.clone().add(V(0, props.get(target).def.radius * .4, 0));
      const an = env.def.anchors[target]; return an ? V(an[0], 1.4, an[1]) : V(0, 1.4, 0);
    }
    const handled = new Set();
    let lastEye = V(0, 1.55, 4);
    for (const track of c.actors) {
      const st = states.get(track.id), a = cast.get(track.id); if (!st.arm) continue;
      const e = st.arm.event, def = registries.animation.get(e.action), custody = e.prop ? pstate.get(e.prop) : null;
      const since = st.arm.since, done = def.duration && since >= (e.duration ?? def.duration);
      if (done && custody && custody.holder !== track.id) continue;
      const change = def.pose === 'phone' && e.prop && c.events.find(x =>
        x.prop === e.prop && x.action === 'screen' && x.time >= e.time + .7);
      ARM_POSES[def.pose](a, { event: e, since, screen: custody?.screen || props.get(e.prop)?.options?.screen,
        tapAt: change ? change.time - e.time - .05 : undefined }, sub);
      if (e.prop && custody?.holder === track.id) handled.add(e.prop);
      if (def.pose === 'handOver' && e.prop && since < (e.duration ?? def.duration) * .5) handled.add(e.prop);
    }
    // carried props and set-down props
    for (const track of c.props) {
      const st = pstate.get(track.id), p = props.get(track.id);
      if (!st.visible || handled.has(track.id)) continue;
      if (st.holder && states.has(st.holder) && p.def.hold) holdProp(cast.get(st.holder), p, 1);
      else if (st.putDown) placeObject(p, sub.dropSpot(cast.get(st.putDown.actor), st.putDown), cast.get(st.putDown.actor).root.rotation.y);
    }
    for (const track of c.actors) {
      const a = cast.get(track.id), st = states.get(track.id);
      for (const u of a.updates) u(t);
      if (!(st.arm && registries.animation.get(st.arm.event.action).seats)) { const hips = a.where('Pelvis'); blob(V(hips.x, st.pos[1], hips.z), .85, .75); }
    }
    for (const track of c.props) { const st = pstate.get(track.id), p = props.get(track.id); if (st.visible && p.def.vehicle) { const q = p.object.position, r = p.def.radius; blob(V(q.x, st.pos[1], q.z), p.def.radius > 1.5 ? r * .95 : r * .8, r * 2, p.object.rotation.y); } }

    // background life
    const bg = extras.get(s.environment);
    bg.people.forEach((a, i) => {
      const paths = env.def.walkPaths, [from, to] = paths[i % paths.length], len = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const d = (t * 1.05 + (i * len) / bg.people.length + i * 1.7) % len, k = d / len;
      a.setVisible(true); a.root.position.set(lerp(from[0], to[0], k) + ((i % 3) - 1) * .25, 0, lerp(from[1], to[1], k)); a.root.rotation.set(0, Math.atan2(to[0] - from[0], to[1] - from[1]), 0);
      a.pose(a.female ? 'f_walk_neutral' : 'walk_neutral', d / 1.15 + i * .31); for (const u of a.updates) u(t);
      a.animateHair?.(t,{wind:lit.def.indoor ? .04 : raining ? 1.25 : .65,movement:1,stride:d});
      blob(a.root.position, .8, .7);
    });

    // doors
    env.doors.forEach(d => d.userData?.open?.(0));
    for (const e of c.events.filter(e => e.action === 'openDoor' && e.time <= local)) env.doors.forEach(d => d.traverse(o => o.userData.open?.(ease((local - e.time - .6) / 1))));

    // ----- camera (needs final poses) -----
    const shots = [...(s.cameras || [s.camera])].sort((a, b) => (a.time ?? 0) - (b.time ?? 0));
    const subject = id => {
      if (cast.has(id) && states.has(id)) { const a = cast.get(id), head = a.where('Head').add(V(0, .06, 0)); return { head, yaw: a.root.rotation.y, height: a.height, isCharacter: true }; }
      if (props.has(id) && pstate.has(id)) {
        const p = props.get(id), r = p.def.radius;
        if (p.def.screen) {
          const head = p.object.localToWorld(V(0, .081, .0048));
          return { head, normal: V(0, 0, 1).applyQuaternion(p.object.quaternion), radius: r * p.object.scale.x, yaw: p.object.rotation.y, isCharacter: false };
        }
        const head = p.object.position.clone().add(V(0, p.def.vehicle ? Math.min(1.2, r * .75) : r * .5, 0));
        return { head, yaw: p.object.rotation.y, radius: r, isCharacter: false };
      }
      const an = env.def.anchors[id] || env.def.anchors.centre; return { head: V(an[0], (an[3] || 0) + 1.45, an[1]), yaw: (an[2] || 0) * RAD, isCharacter: false };
    };
    const cam = cameraAt(shots, local, c.len, registries.camera, { subject, point: p => ({ head: V(...p), yaw: 0, isCharacter: false }), bounds: env.def.bounds });
    lastEye = cam.eye;
    // traffic: keep every lane clear that runs through a hero, or between the camera and what it looks at
    const flat = p => [p.x, p.z];
    const heroes = [...cast.keys()].filter(id => states.has(id)).map(id => flat(cast.get(id).root.position)).concat([...props.keys()].filter(id => pstate.has(id)).map(id => flat(props.get(id).object.position)));
    const near = ([x, z], [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * k, z - az - dz * k); };
    const blocked = (from, to) => {
      const eye = flat(cam.eye), at = flat(cam.target || cam.at);
      for (let i = 0; i <= 8; i++) if (near([lerp(eye[0], at[0], i / 8), lerp(eye[1], at[1], i / 8)], from, to) < 1.7) return true;
      return heroes.some(h => near(h, from, to) < 1.3);
    };
    bg.traffic.forEach((v, i) => {
      const paths = env.def.drivePaths, [from, to] = paths[i % paths.length], len = Math.hypot(to[0] - from[0], to[1] - from[1]);
      if (blocked(from, to)) return void (v.group.visible = false);
      const d = (t * (5.5 + (i % 3)) + (i * len) / bg.traffic.length + i * 3) % len, k = d / len;
      v.group.visible = true; v.group.position.set(lerp(from[0], to[0], k), 0, lerp(from[1], to[1], k)); v.group.rotation.y = Math.atan2(to[0] - from[0], to[1] - from[1]); if (v.drive) v.drive(d, { steer: 0, braking: false }, lit.preset.lamps); else v.animate?.(t, d);
      blob(v.group.position, 1.7, i % 2 ? 2.4 : 4.3, v.group.rotation.y);
    });


    // head turns and faces
    for (const track of c.actors) {
      const a = cast.get(track.id), st = states.get(track.id), seed = seedOf(track.id);
      if (st.look && (!st.arm || st.look.time > st.arm.event.time)) a.lookAt(pointOf(st.look.target), ease((local - st.look.time) / .4));
      else if (!st.moving && c.actors.length > 1 && !st.arm) {
        // people in a conversation glance at whoever is speaking
        const speaker = c.actors.find(o => o.id !== track.id && registries.animation.get(states.get(o.id).body.event.action).speaks);
        if (speaker) a.lookAt(cast.get(speaker.id).where('Head'), .5 * ease(states.get(speaker.id).body.since / .6));
      }
      const def = registries.animation.get(st.body.event.action);
      const expr = name => registries.expression.get(name || def.face || 'neutral').weights;
      const from = expr(st.face.previous), to = expr(st.face.expression), w = {};
      for (const k of new Set([...Object.keys(from), ...Object.keys(to)])) w[k] = lerp(from[k] || 0, to[k] || 0, st.face.fade);
      const reading = st.arm?.event.action === 'usePhone' ? ease(st.arm.since/.28) : 0;
      a.animateHair?.(t, {
        wind: lit.def.indoor ? .04 : raining ? 1.25 : .65,
        movement: st.moving ? 1 : 0, stride: st.travelled,
        gestures: st.gestures.map(g => ({since:g.since,axis:registries.animation.get(g.event.action).gesture}))
      });
      a.face(animateFace(w,t,seed,reading,def.speaks && mouth(t,envelope,fps)));
    }

    // effects
    for (const { e, built } of effects[index]) {
      const since = local - e.time; if (since < 0 || since > (e.duration ?? 2.5)) continue;
      built.group.visible = true; built.group.position.copy(e.target !== undefined ? pointOf(e.target) : V(...(e.position || [0, 1.5, 0]))); built.update(since);
    }

    // light where the camera looks
    const centre = V(cam.at.x, 0, cam.at.z);
    const { sunDir } = lighting.apply(lit.preset, lit.name, centre, t);
    lighting.probe(env.group, lit.name);
    rain.update(t, centre, raining);
    const reflect = envDecl.get(s.environment).options?.floorReflection ?? (raining ? .42 : 0);
    // wet ground
    env.group.traverse(o => { if (o.userData.ground && o.material) { if (raining || (reflect > .2 && !lit.def.indoor)) { o.userData.dry ||= o.material; o.userData.wet ||= Object.assign(o.userData.dry.clone(), { roughness: .28, color: o.userData.dry.color.clone().multiplyScalar(.6) }); o.material = o.userData.wet; } else if (o.userData.dry) o.material = o.userData.dry; } });
    // Sample the listener at the same camera pose as the encoded frame.
    const right = cam.at.clone().sub(cam.eye).cross(V(0, 1, 0)).normalize();
    const spatial = c.spatial ||= [];
    const frameSources = new Map();
    for (const [id, state] of [...states, ...pstate]) {
      const delta = V(...state.pos).sub(cam.eye);
      const attenuation = 1 / Math.max(1, delta.length() / 3);
      const pan = delta.normalize().dot(right) * .88;
      frameSources.set(id, [attenuation * Math.sqrt(1 - pan), attenuation * Math.sqrt(1 + pan)]);
    }
    spatial[Math.floor(local * fps + .5)] = frameSources;
    return { cam, index, local, lit, sunDir, reflect, warmth: lit.preset.sunK < 3600 ? .6 : 0 };
  }

  // free an environment that no later scene needs (only during sequential rendering)
  function release(index) {
    const id = story.scenes[index].environment;
    if (story.scenes.slice(index + 1).some(s => s.environment === id)) return false;
    const env = envs.get(id);
    if (env.released) return false;
    env.released = true;
    env.group.traverse(o => { if (!o.userData.sharedModel) o.geometry?.dispose(); });
    return true;
  }
  const headOf = id => cast.get(id)?.where('Head');
  return { apply, release, headOf, compiled };
}
