// Builds the soundtrack: story effects, automatic footsteps / vehicles / ambience, the supplied voiceover,
// and ducking of everything else while the narration speaks. No narration is ever generated.
import { synth, SR } from './sfx.js';

export function createAudio({ story, registries, settings, fps }) {
  let voice = null, envelope = null;

  async function loadVoice(url, duration) {
    const ac = new OfflineAudioContext(1, SR, SR);
    const res = await fetch(url); if (!res.ok) throw new Error('voiceover could not be read');
    const buf = await ac.decodeAudioData(await res.arrayBuffer());
    const len = Math.ceil(duration * SR), mono = new Float32Array(buf.length);
    for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) mono[i] += d[i] / buf.numberOfChannels; }
    voice = new Float32Array(len);
    // node already tempo-fits with ffmpeg; this only absorbs rounding (or the whole difference without ffmpeg)
    const ratio = Math.abs(buf.length - len) < SR * .05 ? 1 : buf.length / len;
    for (let i = 0; i < len; i++) { const p = i * ratio, j = p | 0; if (j + 1 >= mono.length) break; voice[i] = mono[j] + (mono[j + 1] - mono[j]) * (p - j); }
    const n = Math.ceil(duration * fps), rms = Array.from({ length: n }, (_, i) => { let s = 0, a = Math.floor(i * SR / fps), b = Math.min(len, Math.floor((i + 1) * SR / fps)); for (let j = a; j < b; j++) s += voice[j] * voice[j]; return Math.sqrt(s / Math.max(1, b - a)); });
    const peak = [...rms].sort((x, y) => x - y)[Math.floor(n * .95)] || 1;
    envelope = rms.map(v => (v / peak < .08 ? 0 : Math.min(1, v / peak)));
    return envelope;
  }

  // every audible event with its absolute time
  function events(compiled) {
    const out = [], audio = story.audio || {};
    story.scenes.forEach((s, i) => {
      const len = s.end - s.start, envDecl = story.environments.find(e => e.id === s.environment), env = registries.environment.get(envDecl.preset);
      const weather = s.weather || envDecl.weather;
      const amb = audio.ambience === false ? null : env.ambience;
      if (amb) out.push({ t: s.start, name: amb, gain: .6, dur: len });
      if (!env.indoor && weather === 'rain') out.push({ t: s.start, name: 'rain', gain: 1, dur: len });
      if (!env.indoor && weather === 'wind') out.push({ t: s.start, name: 'wind', gain: 1, dur: len });
      for (const x of s.soundEffects || []) out.push({ t: s.start + x.time, name: x.type, gain: x.volume ?? 1, dur: x.duration, pitch: x.pitch });
      if (audio.footsteps !== false) for (const a of compiled[i].actors) for (const l of a.move) {
        const run = registries.animation.get(l.event.action).move > 2, step = run ? .33 : .54;
        const surface = !env.indoor && weather === 'rain' ? 'stepWater'
          : envDecl.preset === 'agricultural-field' ? 'stepGrass'
          : envDecl.preset === 'residential-house' ? 'stepWood'
          : env.indoor ? 'stepTile' : 'stepBoots';
        let variant = 0;
        for (let t = l.t0 + .15; t < Math.min(l.t1, len); t += step) {
          out.push({ t: s.start + t, name: registries.sound.has(surface) ? surface : 'footsteps', variant: variant++, scene: i, source: a.id, gain: run ? .7 : .42 });
        }
      }
      for (const p of compiled[i].props) for (const l of p.move) {
        const type = story.props.find(x => x.id === p.id).type, v = registries.prop.get(type).vehicle;
        if (v) out.push({ t: s.start + l.t0, name: v.engine, scene: i, source: p.id, gain: .8, dur: Math.min(len - l.t0, l.t1 - l.t0 + .4) });
      }
      for (const e of compiled[i].events) if (e.action === 'openDoor') out.push({ t: s.start + e.time + .5, name: 'door', gain: 1 });
    });
    return out;
  }

  async function mix(compiled, { sfxGain, voiceGain }) {
    const total = Math.ceil(story.duration * SR), bus = new Float32Array(total * 2), cache = new Map(), files = new Map();
    const ac = new OfflineAudioContext(1, SR, SR);
    for (const e of events(compiled)) {
      const def = registries.sound.get(e.name), dur = e.dur ?? def.duration;
      let data;
      const file = def.variants?.[(e.variant || 0) % def.variants.length] || def.file;
      if (file) {
        if (!files.has(file)) {
          const r = await fetch('/' + file);
          if (!r.ok) throw new Error('missing sound file ' + file);
          files.set(file, (await ac.decodeAudioData(await r.arrayBuffer())).getChannelData(0));
        }
        data = files.get(file); if (e.dur && data.length > e.dur * SR) data = data.subarray(0, Math.ceil(e.dur * SR));
      } else {
        const key = `${def.synth}|${dur}|${e.pitch}`; if (!cache.has(key)) cache.set(key, synth(def.synth, dur, e.pitch)); data = cache.get(key);
      }
      const at = Math.round(e.t * SR), g = def.gain * e.gain;
      const track = e.source && compiled[e.scene].spatial;
      const offset = track ? (e.t - story.scenes[e.scene].start) * fps : 0;
      for (let i = 0; i < data.length && at + i < total; i++) {
        if (at + i < 0) continue;
        const f = offset + i * fps / SR, k = Math.floor(f);
        const a = track?.[k]?.get(e.source), b = track?.[k + 1]?.get(e.source) || a;
        for (let ch = 0; ch < 2; ch++) {
          const level = a ? a[ch] + (b[ch] - a[ch]) * (f - k) : 1;
          bus[2 * (at + i) + ch] += data[i] * g * level;
        }
      }
    }
    const level = sfxGain * (story.audio?.sfxVolume ?? 1), vg = voiceGain * (story.audio?.voiceVolume ?? 1);
    const duck = 10 ** (settings.duckDb / 20), attack = 1 - Math.exp(-1 / (SR * .04)), release = 1 - Math.exp(-1 / (SR * .35));
    let gain = 1;
    for (let i = 0; i < total; i++) {
      const speaking = envelope && envelope[Math.min(envelope.length - 1, (i * fps / SR) | 0)] > .12;
      const target = speaking ? duck : 1; gain += (target - gain) * (target < gain ? attack : release);
      for (let j = 2 * i; j < 2 * i + 2; j++) {
        bus[j] = Math.tanh((bus[j] * level * gain + (voice?.[i] ?? 0) * vg) * .92);
      }
    }
    return bus;
  }
  return { loadVoice, mix, events, envelope: () => envelope };
}
