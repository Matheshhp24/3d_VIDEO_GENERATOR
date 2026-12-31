// Hand actions (inverse kinematics) and hand-held prop placement. Pure per-frame: nothing is remembered.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = k => (k = clamp(k), k * k * (3 - 2 * k));

export function frame(a) {
  const yaw = a.root.rotation.y, fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), right = V(-Math.cos(yaw), 0, Math.sin(yaw));
  const chest = a.where('Spine2');
  const at = (r, dy, f) => chest.clone().addScaledVector(right, r * a.scale).add(V(0, dy, 0)).addScaledVector(fwd, f * a.scale);
  return { yaw, fwd, right, chest, at };
}
const elbow = (a, f, side) => f.at(side === 'R' ? .6 : -.6, -.35, -.25);
const hand = (a, f, side, target, k) => a.reach(side, target, elbow(a, f, side), k);
const curl = (a, side, k) => { for (const n of [2, 3, 4]) for (const j of ['', '1', '2']) a.bone(`${side}_Finger${n}${j}`)?.rotateZ(-.7 * k); };

export function placeObject(prop, position, yaw, rot = [0, 0, 0]) {
  const o = prop.object; o.visible = true; o.position.copy(position);
  o.rotation.set(0, 0, 0); o.rotation.order = 'YXZ'; o.rotation.set(rot[0], yaw + rot[1], rot[2]);
}
// The display faces local +Z. The four fingers rest against the back.
export function phoneGrip(a, prop, since = 0) {
  const f = frame(a), o = prop.object;
  const lift = ease(since / .42);
  const centre = f.at(.062, -.088 + .075 * lift + .002 * Math.sin(2.4 * since), .365);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.39, f.yaw + Math.PI, 0, 'YXZ'));
  const axis = (x, y, z) => V(x, y, z).applyQuaternion(q);
  const size = o.scale.x;
  const point = (x, y, z) => centre.clone().addScaledVector(axis(x,y,z), size);
  const wrist = point(.103, -.067, .01);
  hand(a, f, 'R', wrist, 1);
  if (a.orientHand && a.bone('R_Finger2')) {
    const align = () => a.orientHand('R', axis(-.78, .54, -.26), axis(.56, .83, .29));
    align();
    const correction = point(.046, -.014, -.031).sub(a.where('R_Finger2'));
    hand(a, f, 'R', wrist.add(correction), 1);
    align();
    // Match the actual solved knuckle, including reach limits and nonuniform body scale.
    centre.add(a.where('R_Finger2').sub(point(.046, -.014, -.031)));
    // Wider body scaling also increases the thickness of the finger pads.
    const extraPad = (a.padClearance || 0) + .011 * Math.max(0, a.root.scale.x - a.scale);
    centre.addScaledVector(axis(0,0,1),extraPad);
    for (let digit = 1; digit <= 4; digit++) {
      const id = 'R_Finger' + digit;
      const slope = .32 - digit * .085;
      for (const suffix of ['', '1', '2']) {
        const depth = a.where(id + suffix).sub(centre).dot(axis(0,0,1));
        a.pointDigit(id + suffix, axis(-1, slope, clamp((-.015 * size - extraPad - depth) / .03, -.55, .52)));
      }
    }
    const edge = point(.046, -.001, .008);
    for (const suffix of ['', '1']) {
      const id = 'R_Finger0' + suffix;
      a.pointDigit(id, edge.clone().sub(a.where(id)));
    }
    const thumb = a.where('R_Finger02');
    const gap = thumb.clone().sub(centre).dot(axis(1,0,0)) - .046 * size;
    const reach = clamp(gap / (.025 * a.scale), -.2, .88);
    a.pointDigit('R_Finger02', axis(-reach, Math.sqrt(1 - reach * reach), -.12));
  }
  o.visible = true;
  o.position.copy(point(0, -.081, 0));
  o.quaternion.copy(q);
  o.updateMatrixWorld(true);
  // Keep the free hand below the bezel while reading.
  hand(a, f, 'L', f.at(-.18, -.29, .17), .85);
  return centre;
}

// Sample the distal pad in the deformed mesh, including its skin thickness.
const pads = new WeakMap();
function pad(a, normal) {
  const mesh = a.mesh;
  let vertices = pads.get(mesh);
  if (!vertices) {
    const index = mesh.geometry.attributes.skinIndex, tip = mesh.skeleton.bones.indexOf(a.bone('L_Finger12'));
    vertices = [];
    for (let i = 0; i < index.count; ++i) if (index.getX(i) === tip) vertices.push(i);
    pads.set(mesh, vertices);
  }
  let closest = Infinity;
  const p = V(), result = a.where('L_Finger12');
  for (const i of vertices) {
    // Facial morph weights belong to a different channel and may still be from
    // the preceding frame. Evaluate only the skeletal deformation of the pad.
    mesh.applyBoneTransform(i,p.fromBufferAttribute(mesh.geometry.attributes.position,i)).applyMatrix4(mesh.matrixWorld);
    if (p.dot(normal) < closest) { closest = p.dot(normal); result.copy(p); }
  }
  return result;
}

// Time is relative to first contact. Keep the other digits folded below the display.
export function tapPhone(a, phone, dt) {
  if (!a.bone('L_Finger12') || !a.mesh?.skeleton) return;
  const f = frame(a), q = phone.quaternion;
  const axis = (x,y,z) => V(x,y,z).applyQuaternion(q);
  const lift = ease((dt + .69) / .46) * (1 - ease((dt - .23) / .49));
  const press = ease((dt + .21) / .21) * (1 - ease((dt - .067) / .16));
  const normal = axis(0,0,1);
  const target = phone.localToWorld(V(-.012, .022, .005))
    .add(axis(-.087 * (1-lift), -.14 * (1-lift), .026 * (1-press) + .048 * (1-lift)));
  const wrist = target.clone().addScaledVector(axis(-.095,-.106,.073),a.scale);
  function solve() {
    a.reach('L',wrist,elbow(a,f,'L'),1,'arm',true);
    a.orientHand('L', axis(.64,.7,-.31), axis(-.65,.74,.16));
    for (const [j,z] of [['',-.49],['1',-.88],['2',-1.48]]) {
      a.pointDigit('L_Finger1'+j,axis(.62,.7,z - .19*press));
    }
    for (let d=2; d<=4; d++) {
      const id = 'L_Finger'+d, bend = .12*(d-2) + .09*press;
      a.pointDigit(id,axis(.32,.47-bend,-.77));
      a.pointDigit(id+'1',axis(-.43,-.41-bend,-.56));
      a.pointDigit(id+'2',axis(-.64,-.65,.22));
    }
    a.pointDigit('L_Finger0',axis(.93,.07,-.37));
    a.pointDigit('L_Finger01',axis(.77,.27,-.49));
    a.pointDigit('L_Finger02',axis(.64,.39,-.53));
  }
  solve();
  for (let i=0;i<4;i++) {
    const err = target.clone().sub(pad(a,normal));
    if (err.lengthSq()<1e-8) break;
    wrist.add(err);
    solve();
  }
}

// keep a held prop in the hands
function bifoldGrip(a,prop,t){
  const f=frame(a), o=prop.object, lift=ease(t/.86)-.72*ease((t-2)/.85);
  const centre=f.at(0,-.135+.105*lift,.34+.017*lift);
  const angle=.69-.52*ease((t-.18)/.91)+.15*ease((t-1.76)/.63);
  prop.built.fold?.(angle);
  o.rotation.set(-.16-.17*lift,f.yaw,.035*Math.sin(3*t),'YXZ');
  const axis=(...xyz)=>V(...xyz).applyQuaternion(o.quaternion);
  const up=axis(0,1,0), scale=o.scale.x;
  o.position.copy(centre).addScaledVector(up,-.045*scale);
  for(const side of ['R','L']){
    const s=side==='R'?-1:1;
    const inward=axis(-s*Math.cos(angle),0,Math.sin(angle));
    const normal=axis(s*Math.sin(angle),0,Math.cos(angle));
    const vec=(x,y,z)=>inward.clone().multiplyScalar(x).addScaledVector(up,y).addScaledVector(normal,z);
    const edge=centre.clone().addScaledVector(inward,-.10*scale);
    const wrist=edge.clone().add(vec(-.083,-.066,-.022));
    const pad=.016+(a.padClearance||0);
    for(let i=0;i<3;i++){
      a.reach(side,wrist,elbow(a,f,side),1,'arm',true);
      if(!a.orientHand||!a.bone(side+'_Finger2'))break;
      a.orientHand(side,vec(.76,.56,.37),vec(-.44,.85,-.37).multiplyScalar(-s));
      wrist.add(edge.clone().add(vec(-.013,-.009-.009*s+.003*Math.sin(t*3+s),pad+.004)).sub(a.where(side+'_Finger2')));
    }
    if(!a.pointDigit||!a.bone(side+'_Finger2'))continue;
    for(let d=1;d<=4;d++)for(const suffix of ['','1','2']){
      const id=side+'_Finger'+d+suffix;
      const depth=a.where(id).sub(edge).dot(normal);
      a.pointDigit(id,vec(1,.21-.077*d+.07*s,clamp((pad-depth)/.031,-.62,.66)));
    }
    for(const suffix of ['','1','2']){
      const id=side+'_Finger0'+suffix;
      a.pointDigit(id,edge.clone().add(vec(suffix ? .046 : -.013,.024,-.026)).sub(a.where(id)));
    }
  }
  a.lookAt(centre,.54*(1-ease((t-2.02)/.46)));
}
export function holdProp(a, prop, k = 1, since = 1) {
  if(prop.def.hold?.pose==='bifold')return bifoldGrip(a,prop,since);
  if (prop.def.screen) return phoneGrip(a, prop, .5);
  const h = prop.def.hold || { hands: 1, lift: 0, rot: [0, 0, 0] }, f = frame(a);
  if (h.hands === 2) {
    const p = f.at(0, -.14 + h.lift * .3, .36), half = Math.min(.2, (prop.def.radius || .15) * .8);
    hand(a, f, 'R', p.clone().addScaledVector(f.right, half), k); hand(a, f, 'L', p.clone().addScaledVector(f.right, -half), k);
    a.grip('R', .35 * k); a.grip('L', .35 * k);
    placeObject(prop, p.clone().add(V(0, h.lift * .5, 0)), f.yaw, h.rot);
  } else if (h.lift <= -.2) {                       // hanging from the hand: bags, toolbox
    a.grip('R', .9);
    placeObject(prop, a.where('R_Finger2').add(V(0, h.lift, 0)), f.yaw, h.rot);
  } else {
    const p = f.at(.14, -.1, .32);
    hand(a, f, 'R', p, k); a.grip('R', .5 * k);
    const grip = a.where('R_Finger2').add(V(0, h.lift, 0));
    grip.addScaledVector(f.fwd, h.forward || 0).addScaledVector(f.right, -(h.inward || 0));
    placeObject(prop, grip, f.yaw, h.rot);
  }
}

// pose(a, arm, ctx): arm = { event, since }. ctx: { prop(id), avatar(id), point(target), time, auto(type) }
export const ARM_POSES = {
  phone(a, arm, ctx) {
    const prop = arm.event.prop ? ctx.prop(arm.event.prop) : ctx.auto('smartphone', a);
    const centre = phoneGrip(a, prop, arm.since);
    const data = arm.event.screen || arm.screen;
    const dt = arm.since - (arm.tapAt ?? 1.16);
    if (data?.button) tapPhone(a, prop.object, dt);
    if (data) prop.built.screen?.(data, dt >= 0 && dt < .09);
    a.lookAt(centre, .38);
  },
  pickUp(a, arm, ctx) {
    const d = arm.event.duration ?? 1.2, k = arm.since / d, f = frame(a), prop = ctx.prop(arm.event.prop);
    if (k < .5) { hand(a, f, 'R', prop.object.position.clone().add(V(0, .06, 0)), ease(k * 2)); a.lookAt(prop.object.position, ease(k * 3)); }
    else { a.grip('R', .7); holdProp(a, prop, ease((k - .25) * 1.6)); }
  },
  putDown(a, arm, ctx) {
    const d = arm.event.duration ?? 1.2, k = arm.since / d, f = frame(a), prop = ctx.prop(arm.event.prop), spot = ctx.dropSpot(a, arm.event);
    if (k < .5) holdProp(a, prop, 1);
    else { hand(a, f, 'R', spot.clone().add(V(0, .08, 0)), ease((1 - k) * 2)); }
    if (k < 1) a.lookAt(spot, .6 * Math.sin(Math.PI * clamp(k)));
    if (k >= .25 && k < .5) hand(a, f, 'R', f.at(.14, -.1, .32).lerp(spot.clone().add(V(0, .08, 0)), ease((k - .25) * 4)), 1);
  },
  handOver(a, arm, ctx) {
    const d = arm.event.duration ?? 1.4, k = arm.since / d, other = ctx.avatar(arm.event.to), prop = ctx.prop(arm.event.prop), f = frame(a);
    const meet = a.where('Spine2').lerp(other.where('Spine2'), .5).add(V(0, -.12, 0));
    if (k < .5) { hand(a, f, 'R', meet, ease(k * 2.2)); a.grip('R', .45); placeObject(prop, a.where('R_Finger2').add(V(0, (prop.def.hold?.lift || 0) * .5, 0)), f.yaw, prop.def.hold?.rot); }
    else if (k < 1) hand(a, f, 'R', meet, ease((1 - k) * 2));
    if (k < 1.1) { const g = frame(other); if (k < .5) { hand(other, g, 'R', meet, ease(k * 2.2)); } a.lookAt(other.where('Head'), .5); }
  },
  hold(a, arm, ctx) { holdProp(a, ctx.prop(arm.event.prop), ease(arm.since / .4), arm.since); },
  openDoor(a, arm) {
    const d = arm.event.duration ?? 1.4, k = arm.since / d; if (k >= 1) return;
    const f = frame(a); hand(a, f, 'R', f.at(.12, -.28, .48 - .12 * ease((k - .5) * 2)), Math.sin(Math.PI * k)); a.grip('R', .7 * Math.sin(Math.PI * k));
  },
  point(a, arm, ctx) {
    const d = arm.event.duration ?? 1.8, k = arm.since / d; if (k >= 1) return;
    const w = Math.min(ease(arm.since / .3), ease((d - arm.since) / .3)), f = frame(a);
    const shoulder = a.where('R_UpperArm'), target = arm.event.target ? ctx.point(arm.event.target) : f.at(.3, .1, 2);
    const wrist = shoulder.clone().add(target.clone().sub(shoulder).normalize().multiplyScalar(.52 * a.scale));
    a.reach('R', wrist, elbow(a, f, 'R'), w); curl(a, 'R', w);
  },
  type(a, arm) {
    const k = ease(arm.since / .4), f = frame(a);
    for (const [side, s, ph] of [['R', 1, 0], ['L', -1, 1.9]]) hand(a, f, side, f.at(s * .13, -.27 + Math.max(0, Math.sin(arm.since * 13 + ph)) * .025, .38), k);
    a.lookAt(f.at(0, -.05, .7), .45 * k);
  },
  read(a, arm, ctx) {
    const prop = arm.event.prop ? ctx.prop(arm.event.prop) : ctx.auto('paper', a), k = ease(arm.since / .4), f = frame(a);
    const p = f.at(0, .01, .33);
    hand(a, f, 'R', p.clone().addScaledVector(f.right, .12).add(V(0, -.11, 0)), k); hand(a, f, 'L', p.clone().addScaledVector(f.right, -.12).add(V(0, -.11, 0)), k);
    placeObject(prop, p, f.yaw, [1.15, Math.PI, 0]); a.lookAt(p, .7 * k);
  },
  eat(a, arm) {
    const f = frame(a), c = (1 - Math.cos(arm.since * 3)) / 2, k = ease(arm.since / .4);
    const mouth = a.where('Head').addScaledVector(f.fwd, .12).add(V(0, -.03, 0));
    hand(a, f, 'R', f.at(.14, -.26, .34).lerp(mouth, ease(c)), k); a.grip('R', .5);
  },
  drink(a, arm, ctx) {
    const prop = arm.event.prop ? ctx.prop(arm.event.prop) : ctx.auto('teaGlass', a), f = frame(a), k = ease(arm.since / .4);
    const sip = ease(Math.sin(arm.since * 1.6) * 1.4);
    const mouth = a.where('Head').addScaledVector(f.fwd, .14).addScaledVector(f.right, .04).add(V(0, -.07, 0));
    hand(a, f, 'R', f.at(.16, -.1, .3).lerp(mouth, sip), k); a.grip('R', .6);
    placeObject(prop, a.where('R_Finger2').add(V(0, -.035, 0)), f.yaw, [-.5 * sip, 0, 0]);
  },
  drive(a, arm, ctx) { ctx.mount(a, ctx.prop(arm.event.vehicle)); },
  ride(a, arm, ctx) { ctx.mount(a, ctx.prop(arm.event.vehicle)); },
  none() {},
};
