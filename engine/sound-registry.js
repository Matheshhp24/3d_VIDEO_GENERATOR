// Story-facing sound names -> synthesiser voice in engine/sfx.js (or an audio file from the asset manifest).
export function registerSounds(r) {
  const S = (n, synth, gain, duration, o = {}) => r.sound.register(n, { synth, gain, duration, ...o });
  // categories
  S('footsteps', 'step', .5, .25); S('traffic', 'traffic', .35, 8, { loop: true }); S('motorcycle', 'bike', .6, 2.5);
  S('car', 'engine', .55, 2.5); S('door', 'door', .6, .9); S('notification', 'ding', .5, .8); S('typing', 'typing', .5, 1.5);
  S('printer', 'printer', .5, 2); S('paper', 'paper', .55, .45); S('rain', 'rain', .45, 8, { loop: true }); S('wind', 'wind', .35, 8, { loop: true });
  S('crowd', 'crowd', .3, 8, { loop: true }); S('villageAmbience', 'village', .35, 8, { loop: true }); S('officeAmbience', 'office', .3, 8, { loop: true });
  S('shopAmbience', 'shop', .3, 8, { loop: true }); S('comedy', 'scratch', .5, .5);
  // accents
  for (const n of ['whoosh', 'swing', 'pop', 'tap', 'ding', 'sparkle', 'boing', 'zap', 'blip', 'tick', 'flip', 'rattle', 'thud', 'riser', 'whistle', 'gulp', 'ring', 'clank', 'shutter', 'bird', 'horn', 'rimshot', 'sadTrombone'])
    S(n, n, .55);
}
