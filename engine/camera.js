// Turns a declarative shot into eye / look-at / lens values for one instant.
import * as THREE from 'three';
import { clamp, ease, lerp } from './timeline.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const RAD = Math.PI / 180;
export const focalToFov = mm => 2 * Math.atan(18 / mm) / RAD;

// ctx.subject(id) -> { head, height, yaw, radius, isCharacter } or null
function subjects(shot, ctx) {
  const t = shot.target;
  if (t === undefined || t === 'environment') return [ctx.subject('centre')];
  if (Array.isArray(t)) return typeof t[0] === 'number' ? [ctx.point(t)] : t.map(x => ctx.subject(x));
  return [ctx.subject(t)];
}

function solve(shot, def, k, ctx) {
  const list = subjects(shot, ctx), focal = shot.focalLength ?? def.focal;
  let fov = focalToFov(focal);
  const centre = list.reduce((s, x) => s.add(x.head), V()).divideScalar(list.length);
  const single = list.length === 1 ? list[0] : null;
  let frame = def.frame;
  if (single && !single.isCharacter && single.radius) frame = def.frame <= 1.6 ? Math.max(.22, single.radius * 4 * def.frame / .9) : Math.max(def.frame, single.radius * 4);
  if (list.length > 1) { const xs = list.map(s => s.head.x), zs = list.map(s => s.head.z); frame = Math.max(frame, (Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) + .75) * 16 / 9); }

  const at = centre.clone();
  if (single && !single.isCharacter) at.y = single.head.y;
  else if (def.aim === 'head') at.y -= .03;
  else if (def.aim === 'chest') at.y -= Math.min(.28, frame * .2);
  else if (def.aim === 'body') at.y = centre.y * .55 + .05;
  else if (def.aim === 'centre') at.y = list.every(s => s.isCharacter) && shot.target !== undefined ? centre.y * .6 : def.height > 3 ? .5 : 1.25;
  if (shot.lookAt) at.set(...shot.lookAt);

  let dist = shot.distance ?? (frame / 2) / Math.tan(fov * RAD / 2);
  let height = shot.height ?? (def.aim === 'centre' && def.move !== 'top' ? def.height : def.height);
  // face the subject, but never go behind the "stage": the default camera side is +z
  let az = shot.angle !== undefined ? shot.angle : single?.isCharacter ? clamp(Math.atan2(Math.sin(single.yaw), Math.cos(single.yaw)) / RAD, -80, 80) * .88 : 0;

  const amount = def.push * (shot.speed ?? 1);
  if (def.move === 'dolly') dist *= amount >= 0 ? 1 + amount * (1 - k) * 1.6 : 1 - amount * k;
  else if (def.move === 'orbit') az += amount * (k - .5) * 2;
  else dist *= 1 + amount * (1 - k);

  const eye = at.clone().add(V(Math.sin(az * RAD) * dist, height, Math.cos(az * RAD) * dist));
  if (def.move === 'top') eye.copy(at).add(V(0, dist * .4 + (shot.height ?? def.height), .02));
  if (def.move === 'follow') at.y += 0;
  if (def.move === 'ots') {
    const from = ctx.subject(shot.from), dir = from.head.clone().sub(centre).setY(0).normalize(), side = V(dir.z, 0, -dir.x);
    // something in the speaker's own hands: peer over the shoulder from just above the head
    const own = single && !single.isCharacter && from.head.distanceTo(centre) < 1;
    eye.copy(from.head).addScaledVector(dir, (own ? .16 : .62) - k * .08 * (shot.speed ?? 1)).addScaledVector(side, shot.side ?? (own ? .17 : .3)).add(V(0, own ? .2 : .1, 0));
  } else if (shot.side) { const s = V(Math.cos(az * RAD), 0, -Math.sin(az * RAD)); eye.addScaledVector(s, shot.side); at.addScaledVector(s, shot.side); }
  // A displayed phone must stay in front of the lens even if the named
  // shoulder is on the other side of the counter.
  if (single?.normal && def.move === 'ots' && !shot.position && !shot.lookAt) {
    const right = V(0, 1, 0).cross(single.normal).normalize();
    const up = single.normal.clone().cross(right);
    const distance = .226 - .014 * k;
    at.addScaledVector(up, .009);
    eye.copy(at).addScaledVector(single.normal, distance)
      .addScaledVector(right, shot.side ?? -.048).addScaledVector(up, .042);
    fov = 2 * Math.atan(single.radius * 1.47 / eye.distanceTo(at)) / RAD;
  }
  // An insert of a screen looks along the panel normal. Keep authored angles intact.
  if (single?.normal && ['extremeCloseUp', 'closeUp'].includes(shot.type) &&
      shot.angle === undefined && !shot.position && !shot.lookAt) {
    const offset = shot.distance ?? .135;
    eye.copy(at).addScaledVector(single.normal, offset);
    if (shot.distance === undefined) fov = 2 * Math.atan(single.radius * 1.15 / offset) / RAD;
  }
  if (shot.position) eye.set(...shot.position);

  // stay inside the set, widening the lens if the wall forces the camera closer
  const b = ctx.bounds;
  if (b && !shot.position) {
    const before = eye.distanceTo(at);
    eye.x = clamp(eye.x, b[0], b[1]); eye.z = clamp(eye.z, b[2], b[3]); eye.y = clamp(eye.y, .15, b[4]);
    const after = eye.distanceTo(at);
    if (after < before * .97 && def.move !== 'ots') fov = Math.min(76, 2 * Math.atan(Math.tan(fov * RAD / 2) * before / Math.max(after, .1)) / RAD);
  }
  let focus = shot.focusDistance ?? eye.distanceTo(def.aim === 'centre' ? at : centre);
  if (def.move === 'rack') { const a = ctx.subject(shot.focusFrom); focus = lerp(eye.distanceTo(a.head), focus, ease((k - .3) / .4)); }
  return { eye, at, fov, focus, dof: shot.dof ?? def.dof };
}

// shots: [{time,...}] sorted; t: seconds from the scene start
export function cameraAt(shots, t, sceneLength, registry, ctx) {
  let i = 0; for (let j = 0; j < shots.length; j++) if ((shots[j].time ?? 0) <= t) i = j;
  const run = (index, at) => {
    const shot = shots[index], start = shot.time ?? 0, end = shots[index + 1]?.time ?? sceneLength, def = registry.get(shot.type);
    return solve(shot, def, ease((at - start) / Math.max(.2, shot.duration ?? end - start)) * .6 + clamp((at - start) / Math.max(.2, shot.duration ?? end - start)) * .4, ctx);
  };
  const now = run(i, t), shot = shots[i];
  if (i && shot.transition === 'smooth') {
    const k = ease((t - (shot.time ?? 0)) / .9);
    if (k < 1) { const was = run(i - 1, shot.time ?? 0); now.eye.lerpVectors(was.eye, now.eye, k); now.at.lerpVectors(was.at, now.at, k); now.fov = lerp(was.fov, now.fov, k); now.focus = lerp(was.focus, now.focus, k); }
  }
  return now;
}
