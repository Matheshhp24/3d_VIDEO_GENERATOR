// Steady response of a damped spring driven by a sinusoidal load.
// Closed form keeps render order, seeking and frame rate independent.
function harmonic(t, omega, phase, natural=21, damping=.54) {
  const ratio=omega/natural, k=1-ratio*ratio, drag=2*damping*ratio;
  return Math.sin(omega*t+phase-Math.atan2(drag,k))/Math.hypot(k,drag);
}
export function hairMotion(t, yaw, { wind=0, stride=0, movement=0, gestures=[] }={}) {
  const gust=wind*(.48+.28*harmonic(t,2.4,.7)+.17*harmonic(t,5.3,1.1)+.07*harmonic(t,12,0));
  let x=gust*Math.cos(yaw), z=gust*Math.sin(yaw)-movement*(.51+.17*Math.cos(stride*10));
  for (const {since,axis} of gestures) {
    if (since<0) continue;
    const bend=Math.sin(since*23)*Math.exp(-6*since);
    if (axis==='nod') z+=bend;
    else if (axis==='shake') x+=bend;
  }
  return [x*.0032,-.0006*movement*Math.sin(stride*10),z*.0032];
}

// Different strand lengths and orientations respond at different phases.
// Constrain a displaced segment to its rest length and the outer half-space
// of the scalp tangent plane. Vectors are in bind-space metres.
export function bendSegment(out, rest, normal, force, weight) {
  out.copy(rest).addScaledVector(force,weight);
  const height=out.dot(normal);
  if (height<.0004) out.addScaledVector(normal,.0004-height);
  return out.setLength(rest.length());
}

export function strandLoads(t,yaw,inputs) {
  return Array.from({length:8},(_,i)=>{
    const phase=i/7;
    const [x,y,z]=hairMotion(t-.042*phase,yaw,inputs);
    const flutter=inputs.wind*.00048*harmonic(t,10+phase*3,phase*4);
    return [x+flutter,y+.38*flutter,z+.52*flutter];
  });
}
