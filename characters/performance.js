import { flyaways } from './surface.js';
import * as THREE from 'three';
import {strandLoads} from './hair.js';

const V=(...p)=>new THREE.Vector3(...p);
const smooth=THREE.MathUtils.smoothstep;

// Body accents are additive, applied between the captured pose and the hand IK.
// Keep feet fixed when shifting a standing character's centre of mass.
export function performance(a,t,seed,state,clip,seated) {
  const phase=t*(1.39+.08*Math.sin(seed))+seed;
  const inhale=.65*Math.sin(phase)+.35*Math.sin(phase*2-.65);
  const gait=state.travelled/(clip.move||1)*Math.PI*2;
  const walking=state.moving && clip.move;
  const standing=!seated && !clip.seated && !walking && !clip.move;
  const settling=state.body.prev && (state.body.prev.to || state.body.prev.action==='sit') ? state.body.fade : 1;
  const shift=standing ? settling*( .011*Math.sin(.81*t+seed)+.004*Math.sin(1.53*t+seed)) : 0;
  const root=a.bone('Bip01'), spine=a.bone('Spine1');
  if(!root||!spine)return;
  if(shift){
    const feet=['L','R'].map(side=>[side,a.where(side+'_Foot'),a.where(side+'_Calf'),a.bone(side+'_Foot').getWorldQuaternion(new THREE.Quaternion())]);
    root.position.x+=shift*100;
    root.updateMatrixWorld(true);
    for(const [side,foot,knee,rotation] of feet){
      a.reach(side,foot,knee,1,'leg',true);
      const ankle=a.bone(side+'_Foot');
      ankle.quaternion.copy(ankle.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(rotation)).normalize();
    }
  }
  if (!seated && !clip.seated && a.shoes && (standing || state.body.event.action==='walk')) {
    // Find support on the actual soles after retargeting, leaving jumps and
    // seated motion alone. Move the whole rig, keeping joint lengths intact.
    a.root.updateMatrixWorld(true);
    const p=V(),shoes=a.shoes,count=shoes.geometry.attributes.position.count;
    let ground=Infinity;
    for(let i=0;i<count;i+=3){
      shoes.getVertexPosition(i,p).applyMatrix4(shoes.matrixWorld);
      ground=Math.min(ground,p.y);
    }
    a.root.position.y+=THREE.MathUtils.clamp(state.pos[1]-ground,-.045,.045);
    a.root.updateMatrixWorld(true);
  }
  const forward=V(0,0,1).applyQuaternion(a.root.quaternion);
  const up=V(0,1,0);
  const twist=(b,axis,angle)=>{
    if(!b)return;
    b.rotateOnAxis(axis.clone().transformDirection(b.matrixWorld.clone().invert()),angle);
    b.updateMatrixWorld(true);
  };
  twist(spine,forward,-shift*1.15+(walking ? .018*Math.sin(gait):0));
  twist(a.bone('Spine2'),up,walking ? .034*Math.cos(gait):.014*Math.sin(phase*.67));
  const phone=state.arm?.event.action==='usePhone';
  const read=phone ? smooth(state.arm.since,0,.55):0;
  a.lean(-.009*inhale+read*.045);
  for(const side of ['L','R']){
    twist(a.bone(side+'_Clavicle'),forward,(side==='L'?1:-1)*(.011*inhale+.024*read));
  }
  a.turnHead(-.005*inhale+.006*Math.sin(phase*1.4),.012*Math.sin(phase*.83));
}

// Keep the scalp stationary while free ends trail wind and head rotation.
// Hair vertices are in the unposed character's centimetre coordinate system.
export function bindHair(a,hair) {
  if(!hair)return;
  hair.geometry=hair.geometry.clone();
  const input=hair.geometry.attributes.position;
  const pos=new THREE.BufferAttribute(new Float32Array(input.count*3),3);
  for(let i=0;i<input.count;i++)pos.setXYZ(i,input.getX(i),input.getY(i),input.getZ(i));
  hair.geometry.setAttribute('position',pos);
  const rest=pos.array.slice();
  const comb=flyaways(hair);
  const skin=a.mesh.geometry.attributes.position;
  const buckets=new Map();
  const key=(x,y,z)=>x*100000+y*100+z;
  for(let i=0;i<skin.count;i++){
    if(skin.getY(i)<153)continue;
    const v=V().fromBufferAttribute(skin,i);
    const k=key(Math.floor(v.x/2),Math.floor(v.y/2),Math.floor(v.z/2));
    if(!buckets.has(k))buckets.set(k,[]);
    buckets.get(k).push(v);
  }
  const flex=[],band=[];
  for(let i=0;i<pos.count;i++){
    const p=V().fromBufferAttribute(pos,i);
    let d=10;
    for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
      const k=key(Math.floor(p.x/2)+x,Math.floor(p.y/2)+y,Math.floor(p.z/2)+z);
      for(const v of buckets.get(k)||[])d=Math.min(d,v.distanceToSquared(p));
    }
    flex.push(smooth(Math.sqrt(d),.12,2.6));
    band.push(Math.min(7,Math.floor(8*smooth(p.z,-8,12))));
  }
  pos.setUsage(THREE.DynamicDrawUsage);
  a.animateHair=(t,inputs)=>{
    const loads=strandLoads(t,a.root.rotation.y,inputs);
    const inertia=a.hairLag || [0,0];
    for(let i=0;i<pos.count;i++){
      const [x,y,z]=loads[band[i]],w=flex[i],j=i*3;
      pos.setXYZ(i,rest[j]+w*(120*x+1.18*inertia[0]),rest[j+1]+w*100*y,rest[j+2]+w*(120*z+1.18*inertia[1]));
    }
    comb(loads);
    pos.needsUpdate=true;
    hair.geometry.computeVertexNormals();
  };
}

// A short delayed sample of the head track supplies inertial drag without
// depending on the previously rendered frame.
const samples=new WeakMap();
export function headLag(clip,time) {
  const track=clip.tracks.find(t=>t.name==='Bip01_Head.quaternion');
  if(!track)return [0,0];
  if(!samples.has(track))samples.set(track,track.createInterpolant());
  const at=s=>new THREE.Quaternion().fromArray(samples.get(track).evaluate(Math.max(0,s)));
  const now=time%clip.duration;
  const delta=at(now).invert().multiply(at(now-.072));
  const clamp=v=>THREE.MathUtils.clamp(v,-.42,.42);
  return [clamp(delta.z*7),clamp(delta.y*7)];
}
