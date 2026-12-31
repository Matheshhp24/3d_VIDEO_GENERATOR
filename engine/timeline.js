// Deterministic timeline: every value is a pure function of absolute time. No state survives between frames.
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = k => (k = clamp(k), k * k * (3 - 2 * k));
export const lerp = (a, b, k) => a + (b - a) * k;
export const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const RAD = Math.PI / 180;
export const lerpAngle = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export function sceneAt(story, t) {
  const s = story.scenes;
  for (let i = 0; i < s.length; i++) if (t < s[i].end) return i;
  return s.length - 1;
}
// "mark" or "position" -> { pos, yaw }
export function resolvePlace(spec, anchors) {
  const a = spec.mark !== undefined ? anchors[spec.mark] : null;
  const pos = spec.position ? [...spec.position] : a ? [a[0], a[3] || 0, a[1]] : [0, 0, 0];
  const yaw = (spec.rotation ?? (a ? a[2] || 0 : 0)) * RAD;
  return { pos, yaw };
}
const toPoint = (to, anchors) => (typeof to === 'string' ? [anchors[to][0], anchors[to][3] || 0, anchors[to][1]] : [...to]);

// movement legs with start/end points, from events carrying "to"
function legs(start, events, anchors, speedOf) {
  const out = []; let pos = start;
  for (const e of events) {
    const to = toPoint(e.to, anchors), from = positionOn(out, pos, start, e.time).pos;
    const dist = Math.hypot(to[0] - from[0], to[2] - from[2]);
    const duration = e.duration ?? Math.max(.1, dist / (e.speed ?? speedOf(e)));
    out.push({ t0: e.time, t1: e.time + duration, from, to, dist, yaw: Math.atan2(to[0] - from[0], to[2] - from[2]), event: e });
    pos = to;
  }
  return out;
}
function positionOn(list, _, start, t) {
  let pos = start, leg = null, travelled = 0;
  for (const l of list) {
    if (t < l.t0) break;
    const k = clamp((t - l.t0) / (l.t1 - l.t0));
    // ease only the ends, so walking speed stays constant in the middle
    const e = k < .1 ? k * k / .18 : k > .9 ? 1 - (1 - k) ** 2 / .18 : (k - .05) / .9;
    pos = lerp3(l.from, l.to, e); travelled += l.dist * e; leg = { ...l, k };
  }
  return { pos, leg, travelled };
}

// compile the per-scene tracks once; all queries after that are pure
export function compileScene(story, index, registries, env) {
  const scene = story.scenes[index], anchors = env.def.anchors, len = scene.end - scene.start;
  const events = [...(scene.events || [])].sort((a, b) => a.time - b.time);
  const actors = (scene.actors || []).map(a => {
    const own = events.filter(e => e.actor === a.character);
    const place = resolvePlace(a, anchors);
    const body = [{ time: -1, action: a.animation || 'idle' }], arms = [], head = [], face = [{ time: -1, expression: a.expression || null }];
    for (const e of own) {
      const def = registries.animation.get(e.action);
      if (def.channel === 'body') body.push(e);
      else if (def.channel === 'arms') arms.push(e);
      else if (def.channel === 'head') head.push(e);
      else face.push({ time: e.time, expression: e.expression });
      if (def.channel !== 'face' && e.face) face.push({ time: e.time, expression: e.face });
    }
    if (a.lookAt) head.unshift({ time: -1, action: 'lookAt', target: a.lookAt });
    const move = legs(place.pos, own.filter(e => e.to !== undefined && registries.animation.get(e.action).move), anchors, e => registries.animation.get(e.action).move);
    // after a walk finishes, fall back to idle unless another body action follows
    for (const l of move) if (l.t1 < len && !body.some(b => b.time > l.t0 && b.time <= l.t1 + .05)) body.push({ time: l.t1, action: 'idle' });
    body.sort((x, y) => x.time - y.time); face.sort((x, y) => x.time - y.time);
    return { id: a.character, place, move, body, arms, head, face };
  });
  const props = (scene.props || []).map(p => {
    const own = events.filter(e => e.prop === p.prop && e.actor === undefined);
    const place = resolvePlace(p, anchors);
    const move = legs(place.pos, own.filter(e => e.action === 'move'), anchors, () => 1.5);
    return { id: p.prop, decl: p, place, move, events: own };
  });
  return { scene, len, actors, props, events };
}

export function actorState(track, t) {
  const { pos, leg, travelled } = positionOn(track.move, null, track.place.pos, t);
  let yaw = track.place.yaw;
  for (const l of track.move) {
    if (t < l.t0) break;
    yaw = lerpAngle(yaw, l.yaw, ease((t - l.t0) / .35));
    if (t > l.t1 && l.event.rotation !== undefined) yaw = lerpAngle(yaw, l.event.rotation * RAD, ease((t - l.t1) / .4));
  }
  // explicit turns on body events
  for (const b of track.body) if (b.time >= 0 && b.time <= t && b.rotation !== undefined && b.to === undefined) yaw = lerpAngle(yaw, b.rotation * RAD, ease((t - b.time) / .5));
  let i = 0; for (let j = 0; j < track.body.length; j++) if (track.body[j].time <= t) i = j;
  const cur = track.body[i], prev = track.body[i - 1];
  const blend = Math.max(0, Math.min(1,(t-cur.time)/.48));
  const fade = prev ? blend**3*(10-15*blend+6*blend**2) : 1;
  const last = list => { let out = null; for (const e of list) if (e.time <= t) out = e; return out; };
  const arm = last(track.arms);
  const heads = track.head.filter(e => e.time <= t);
  let fi = 0; for (let j = 0; j < track.face.length; j++) if (track.face[j].time <= t) fi = j;
  return {
    pos, yaw, travelled, moving: !!leg && leg.k < 1,
    body: { event: cur, since: t - Math.max(0, cur.time), prev: fade < 1 ? prev : null, fade, start: Math.max(0, cur.time) },
    arm: arm && arm.action !== 'release' ? { event: arm, since: t - arm.time } : null,
    gestures: heads.filter(e => e.action !== 'lookAt' && t - e.time < (e.duration ?? 1.3)).map(e => ({ event: e, since: t - e.time })),
    look: last(track.head.filter(e => e.action === 'lookAt')),
    face: { expression: track.face[fi].expression, previous: track.face[fi - 1]?.expression ?? null, fade: fi ? ease((t - track.face[fi].time) / .25) : 1 },
  };
}

export function propState(track, t) {
  const { pos, travelled } = positionOn(track.move, null, track.place.pos, t);
  const s = { pos, travelled, yaw: track.place.yaw, visible: !track.decl.hidden, holder: track.decl.holder || null, scale: track.decl.scale ?? 1, screen: track.decl.screen || null, moving: false };
  for (const e of track.events) {
    if (e.time > t) break;
    const k = ease((t - e.time) / (e.duration ?? .4));
    switch (e.action) {
      case 'show': s.visible = true; break;
      case 'remove': s.visible = false; break;
      case 'place': s.holder = null; s.visible = true; if (e.to ?? e.position) s.placed = [...(e.position ?? e.to)]; break;
      case 'attach': s.holder = e.target; s.visible = true; break;
      case 'detach': s.holder = null; break;
      case 'rotate': s.yaw = lerpAngle(s.yaw, e.rotation * RAD, k); break;
      case 'scale': s.scale = lerp(s.scale, e.scale, k); break;
      case 'screen': s.screen = e.screen; break;
    }
  }
  for (const l of track.move) {
    if (t < l.t0) break;
    s.moving = t < l.t1;
    s.yaw = lerpAngle(s.yaw, l.yaw, ease((t - l.t0) / .5));
    if (l.event.rotation !== undefined && t > l.t1) s.yaw = lerpAngle(s.yaw, l.event.rotation * RAD, ease((t - l.t1) / .5));
  }
  if (s.placed) s.pos = s.placed;
  return s;
}

// Estimate steering from heading change per metre, independent of playback order.
export function drivingState(track, t, wheelbase, scale = 1) {
  const h = .045, a = propState(track, t - h), b = propState(track, t), c = propState(track, t + h);
  const delta = c.yaw - a.yaw;
  const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
  const metres = (c.travelled - a.travelled) / scale;
  const steer = metres < .001 ? 0 : clamp(Math.atan(wheelbase * turn / metres), -.52, .52);
  const braking = b.travelled - a.travelled > c.travelled - b.travelled + .001;
  return { steer, braking };
}
