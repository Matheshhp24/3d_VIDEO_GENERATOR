// Sound effects synthesised in code (no downloads). Deterministic: the noise generator is reseeded per voice.
const SR = 48000;
const SOUNDS = (() => {
  let seed = 1;
  const reseed = () => { seed = 1; };
  const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
  const TAU = 2 * Math.PI;
  // build a sound from fn(t, k 0..1) with 4 ms fade in/out
  const make = (d, fn) => { reseed(); const a = new Float32Array(Math.ceil(d * SR)); for (let i = 0; i < a.length; i++) { const t = i / SR; a[i] = fn(t, t / d) * Math.min(1, t / .004, (d - t) / .004); } return a; };
  const osc = () => { let p = 0; return f => Math.sin(p += TAU * f / SR); };
  const lp = () => { let y = 0; return (x, f) => y += (x - y) * Math.min(1, TAU * f / SR); };
  const air = (d, f0, f1) => { const a = lp(), b = lp(), h = lp(); return make(d, (t, k) => { const f = f0 * (f1 / f0) ** k, x = b(a(noise(), f), f); return (x - h(x, f * .35)) * Math.sin(Math.PI * k) ** 2 * 2.6; }); };
  const notes = (d, list, step, decay) => make(d, t => list.reduce((s, f, i) => { const u = t - i * step; return u < 0 ? s : s + (Math.sin(TAU * f * u) + .3 * Math.sin(TAU * f * 2.01 * u)) * Math.exp(-u * decay) * .35; }, 0));
  return {
    bird: (d = .7, p = 1) => make(d, t => { const u = t % .23; return u < .11 ? Math.sin(2 * Math.PI * (3200 * p * u + 9000 * u * u)) * Math.sin(Math.PI * u / .11) * .5 : 0; }),
    horn: (d = .35, p = 1) => { const a = osc(), b = osc(), f = lp(); return make(d, () => f(Math.sign(a(415 * p)) * .25 + Math.sign(b(523 * p)) * .2, 1800)); },
    bike: (d = 2, p = 1) => { const o = osc(), f = lp(); return make(d, (t, k) => f(o((62 + 34 * Math.sin(Math.PI * k)) * p) > .5 ? 1 : noise() * .25, 650) * Math.sin(Math.PI * k) * 1.3); },
    amb: (d = 8) => { const a = lp(), b = lp(); return make(d, (t, k) => b(a(noise(), 420), 420) * (1.4 + .4 * Math.sin(t * .9)) * Math.min(1, k * 8, (1 - k) * 8)); },
    door: (d = .9) => { const o = osc(), f = lp(); return make(d, (t, k) => f(Math.sign(o(95 + 60 * k + 25 * Math.sin(t * 31))), 1300) * .5 * Math.sin(Math.PI * k)); },
    whoosh: (d = .45) => air(d, 350, 3500),
    swing: (d = .35) => air(d, 2400, 500),
    pop: (d = .14, p = 1) => { const o = osc(); return make(d, (t, k) => o((300 + 900 * k) * p) * Math.exp(-t * 25)); },
    tap: (d = .05, p = 1) => { const o = osc(); return make(d, t => (o(1400 * p) * .6 + noise() * .4) * Math.exp(-t * 120)); },
    ding: (d = .8, p = 1) => notes(d, [1319 * p, 1976 * p], .09, 6),
    sparkle: (d = .8) => notes(d, [1568, 2093, 2637, 3136, 4186], .07, 9),
    boing: (d = .5, p = 1) => { const o = osc(); return make(d, (t, k) => o((180 + 240 * k + 90 * Math.sin(t * 60) * (1 - k)) * p) * (1 - k)); },
    zap: (d = .25, p = 1) => { const o = osc(); return make(d, (t, k) => Math.sign(o((1800 - 1500 * k) * p)) * .35 * (1 - k)); },
    blip: (d = .09, p = 1) => { const o = osc(); return make(d, (t, k) => o(880 * p * (k < .5 ? 1 : 1.5)) * (1 - k) * .8); },
    tick: (d = .03) => make(d, t => (noise() * .5 + Math.sin(TAU * 2500 * t)) * Math.exp(-t * 200)),
    flip: (d = .16) => air(d, 1500, 6000),
    rattle: (d = .9) => { const f = lp(); return make(d, t => f(noise(), 2500) * (Math.sin(TAU * 11 * t) > .3 ? 1 : 0) * 1.4); },
    thud: (d = .3) => { const o = osc(); return make(d, (t, k) => (o(150 - 90 * k) + noise() * .25 * Math.exp(-t * 60)) * Math.exp(-t * 14)); },
    riser: (d = 1.4) => { const o = osc(), a = air(d, 200, 5000); return make(d, (t, k) => o(150 + 900 * k * k) * k * .35 + a[Math.min(a.length - 1, t * SR | 0)] * k); },
    whistle: (d = .45) => { const o = osc(); return make(d, t => o(2300 + 180 * Math.sin(TAU * 28 * t)) * .5 * (t > .17 && t < .23 ? 0 : 1)); },
    run: (d = 1.5) => { const f = lp(); return make(d, t => { const u = t % .16; return f(noise(), 700) * Math.exp(-u * 45) * 2.2; }); },
    hum: (d = 2) => { const a = osc(), b = osc(), f = lp(); return make(d, (t, k) => (a(110) * .25 + b(220.7) * .12 + f(noise(), 500) * .5) * Math.min(1, k * 6, (1 - k) * 6)); },
    computing: (d = 1.5) => { const o = osc(); return make(d, t => o([660, 990, 780, 1320, 880, 1180][(t * 14 | 0) % 6]) * .3 * (t * 14 % 1 < .6 ? 1 : 0)); },
    gulp: (d = .22) => { const o = osc(); return make(d, (t, k) => o(420 - 260 * Math.sin(Math.PI * k)) * Math.sin(Math.PI * k)); },
    pant: (d = .3) => air(d, 900, 600),
    ring: (d = .7) => make(d, t => (Math.sin(TAU * 1100 * t) + Math.sin(TAU * 1400 * t)) * .3 * (Math.sin(TAU * 18 * t) > 0 ? 1 : .15)),
    clank: (d = .4) => notes(d, [2210, 3370, 4930], 0, 14),
    step: (d = .25, p = 1) => { const f = lp(); return make(d, t => f(noise(), 900 * p) * Math.exp(-t * 38) * 2.6 + Math.sin(TAU * 85 * t) * Math.exp(-t * 45) * .5); },
    traffic: (d = 8) => { const a = lp(), b = lp(); return make(d, (t, k) => b(a(noise(), 300), 300) * (2 + Math.sin(t * .7) + .6 * Math.sin(t * 1.9)) * Math.min(1, k * 8, (1 - k) * 8)); },
    engine: (d = 2.5, p = 1) => { const o = osc(), f = lp(); return make(d, (t, k) => f(Math.sign(o((48 + 30 * Math.sin(Math.PI * k)) * p)) * .5 + noise() * .2, 420) * Math.sin(Math.PI * k) * 1.4); },
    typing: (d = 1.5) => make(d, t => { const i = Math.floor(t / .11), u = t - i * .11 - ((i * 7) % 5) * .008; return u < 0 ? 0 : (noise() * .5 + Math.sin(TAU * (1900 + (i % 4) * 230) * u)) * Math.exp(-u * 210) * .8; }),
    printer: (d = 2) => { const o = osc(), f = lp(); return make(d, (t, k) => (f(noise(), 1600) * (Math.sin(TAU * 7 * t) > 0 ? .9 : .25) + o(180 + 60 * (Math.sin(TAU * 3.5 * t) > 0)) * .25) * Math.min(1, k * 10, (1 - k) * 10)); },
    paper: (d = .45) => { const f = lp(), g = lp(); return make(d, (t, k) => { const x = noise(); return (f(x, 6000) - g(x, 1500)) * Math.sin(Math.PI * k) * (Math.sin(t * 190) > -.2 ? 1 : .3); }); },
    rain: (d = 8) => { const f = lp(), g = lp(); return make(d, (t, k) => { const x = noise(); return (f(x, 5200) - g(x, 500) * .6) * .7 * Math.min(1, k * 8, (1 - k) * 8); }); },
    wind: (d = 8) => { const f = lp(), g = lp(); return make(d, (t, k) => g(f(noise(), 500), 500) * (2.2 + 1.4 * Math.sin(t * .8)) * Math.min(1, k * 6, (1 - k) * 6)); },
    crowd: (d = 8) => { const f = lp(), g = lp(); return make(d, (t, k) => { const x = noise(); return (f(x, 1100) - g(x, 250)) * (1 + .5 * Math.sin(t * 5.1) * Math.sin(t * 1.7)) * Math.min(1, k * 8, (1 - k) * 8); }); },
    village: (d = 8) => { const a = lp(); return make(d, (t, k) => { const u = t % 1.9, v = t % 3.3, chirp = (w, f0) => w < .12 ? Math.sin(TAU * (f0 * w + 9000 * w * w)) * Math.sin(Math.PI * w / .12) * .22 : 0; return (a(noise(), 350) * .7 + chirp(u, 3100) + chirp(u - .2, 3500) + chirp(v - 1.4, 2500)) * Math.min(1, k * 8, (1 - k) * 8); }); },
    office: (d = 8) => { const a = lp(); return make(d, (t, k) => { const u = t % .73; return (a(noise(), 260) * 1.1 + Math.sin(TAU * 120 * t) * .04 + (Math.floor(t / .73) % 3 === 0 ? noise() * Math.exp(-u * 260) * .25 : 0)) * Math.min(1, k * 8, (1 - k) * 8); }); },
    shop: (d = 8) => { const a = lp(), b = lp(); return make(d, (t, k) => { const u = t % 2.6; return (b(a(noise(), 700), 700) * .8 + Math.sin(TAU * 2400 * u) * Math.exp(-u * 16) * .08) * Math.min(1, k * 8, (1 - k) * 8); }); },
    scratch: (d = .5) => { const o = osc(), f = lp(); return make(d, (t, k) => f(Math.sign(o(700 - 500 * k + 260 * Math.sin(t * 55))) * .5 + noise() * .3, 2600) * (1 - k)); },
    rimshot: (d = .7) => make(d, t => [0, .14].reduce((s, a) => { const u = t - a; return u < 0 ? s : s + Math.sin(TAU * (170 - 60 * u) * u) * Math.exp(-u * 28); }, 0) + (t > .32 ? noise() * Math.exp(-(t - .32) * 9) * .45 : 0)),
    sadTrombone: (d = 1.5) => { const o = osc(), f = lp(); return make(d, (t, k) => { const n = Math.min(3, Math.floor(t / .32)), base = [233, 220, 208, 196][n]; return f(Math.sign(o(base * (1 + (n === 3 ? .02 * Math.sin(t * 34) : 0)))), 900) * .5; }); },
    shutter: (d = .2) => make(d, t => noise() * (Math.exp(-t * 90) + (t > .09 ? Math.exp(-(t - .09) * 90) : 0))),
  };
})();
export function synth(name, duration, pitch) {
  if (!SOUNDS[name]) throw new Error('unknown synth voice ' + name);
  return SOUNDS[name](duration, pitch);
}
export { SR };
