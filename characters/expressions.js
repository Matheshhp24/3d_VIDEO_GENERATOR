// Facial expressions as ARKit blend-shape weights, plus blinking and speech movement.
const both = (n, v) => ({ [n + 'Left']: v, [n + 'Right']: v });
export function registerExpressions(r) {
  const E = (n, weights) => r.expression.register(n, { weights });
  E('neutral', { ...both('MouthSmile', .06) });
  E('happy', { ...both('MouthSmile', .62), ...both('CheekSquint', .22), BrowInnerUp: .1 });
  E('laugh', { ...both('MouthSmile', .85), JawOpen: .3, ...both('EyeSquint', .5), ...both('CheekSquint', .4) });
  E('sad', { BrowInnerUp: .62, ...both('MouthFrown', .5), ...both('EyeLookDown', .25) });
  E('worried', { BrowInnerUp: .66, ...both('MouthFrown', .35), ...both('EyeSquint', .14) });
  E('surprised', { BrowInnerUp: .7, ...both('EyeWide', .48), ...both('BrowOuterUp', .38), JawOpen: .19 });
  E('angry', { ...both('BrowDown', .75), ...both('NoseSneer', .35), ...both('MouthFrown', .3), ...both('EyeSquint', .3) });
  E('confused', { BrowDownLeft: .55, BrowOuterUpRight: .7, MouthLeft: .25, MouthPucker: .18 });
  E('tired', { ...both('BrowDown', .45), ...both('EyeSquint', .4), ...both('EyeBlink', .2), ...both('MouthFrown', .2) });
  E('skeptical', { BrowDownLeft: .45, BrowOuterUpRight: .68, EyeSquintLeft: .35, MouthLeft: .33 });
  E('embarrassed', { BrowInnerUp: .55, ...both('EyeLookDown', .5), MouthPucker: .2, MouthLeft: .2 });
}
// Unequal blink intervals and a faster close than reopen, evaluated without frame history.
const smooth = v => { const x = Math.min(1, Math.max(0,v)); return x*x*(3-2*x); };
export function blink(t, seed) {
  const period = 10.7 + seed % 7 * .27, p = (t + seed*.71) % period;
  const pulse = x => smooth(x/.062) * (1-smooth((x-.075)/.119));
  return Math.max(pulse(p),pulse(p-3.47),pulse(p-5.83), seed%3 ? 0 : .8*pulse(p-6.14));
}

export function animateFace(w,t,seed,reading,voice) {
  const b = blink(t,seed), phase = seed + t*1.63;
  const drift = Math.sin(phase)*.4 + Math.sin(.63*phase)*.6;
  const beat = (t + seed*.31)/.74, i = Math.floor(beat);
  const gaze = j => Math.sin(j*7.41+seed)*.065;
  const shift = gaze(i)+(gaze(i+1)-gaze(i))*smooth((beat-i)*10);
  const add = (key,v) => { w[key] = Math.min(1,(w[key]||0)+v); };
  for (const side of ['Left','Right']) {
    const sign = side==='Left'?1:-1;
    add('EyeLookIn'+side,Math.max(0,reading*.115+sign*shift));
    add('EyeLookOut'+side,Math.max(0,-sign*shift));
    add('EyeLookDown'+side,reading*(.34+.05*Math.sin(phase*2)));
    add('EyeSquint'+side,.048+.038*drift+.07*reading);
    add('BrowOuterUp'+side,.045*(1+Math.sin(phase+sign*.29)));
    add('MouthDimple'+side,(.065+sign*.025)*(1+drift));
    add('CheekSquint'+side,.16*(w['MouthSmile'+side]||0));
    w['EyeWide'+side] = (w['EyeWide'+side]||0)*(1-b);
    w['EyeBlink'+side] = Math.max(w['EyeBlink'+side]||0,b);
  }
  add('BrowInnerUp',.045*(1+drift));
  if (voice) for (const [key,v] of Object.entries(voice)) add(key,v*(1-(w[key]||0)));
  return w;
}

// Blend neighbouring loudness samples. Lip shape follows the syllable rhythm.
export function mouth(t, envelope, fps) {
  const at = i => envelope[Math.max(0,Math.min(envelope.length-1,i))] || 0;
  const i = Math.floor(t*fps);
  const v = envelope ? .2*at(i-1)+.5*at(i)+.3*at(i+1)
    : Math.max(0, Math.sin(t*17.3)*.6 + Math.sin(t*7.1+1.3)*.5);
  const round = .5+.5*Math.sin(12.1*t+.61*Math.sin(4*t));
  return { JawOpen: v*(.45-.08*round), MouthFunnel: v*.22*round,
    MouthPucker: v*.11*round, ...both('MouthStretch',v*.16*(1-round)),
    ...both('MouthLowerDown',v*.12) };
}
