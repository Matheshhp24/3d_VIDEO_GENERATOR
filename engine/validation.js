// Story validation. Pure JavaScript (no three.js), used before anything is rendered.
import { resolveCharacter } from '../characters/character-registry.js';
import { WEATHER, TIME_OF_DAY } from './lighting-presets.js';

export const SCHEMA_VERSION = '1.0';
export const KEYS = {
  story: ['schemaVersion', 'title', 'duration', 'fps', 'characters', 'environments', 'props', 'scenes', 'audio'],
  character: ['id', 'preset', 'appearance', 'name'],
  environment: ['id', 'preset', 'timeOfDay', 'lighting', 'weather', 'options'],
  envOptions: ['signs', 'pedestrians', 'traffic', 'floorReflection'],
  prop: ['id', 'type', 'options'],
  scene: ['id', 'start', 'end', 'environment', 'lighting', 'weather', 'actors', 'props', 'camera', 'cameras', 'events', 'soundEffects', 'captions', 'hud', 'transition'],
  actor: ['character', 'mark', 'position', 'rotation', 'animation', 'expression', 'lookAt'],
  sceneProp: ['prop', 'mark', 'position', 'rotation', 'scale', 'holder', 'hidden', 'screen'],
  camera: ['type', 'target', 'from', 'focusFrom', 'position', 'lookAt', 'focalLength', 'speed', 'duration', 'focusDistance', 'dof', 'angle', 'distance', 'height', 'side', 'transition', 'time'],
  event: ['time', 'actor', 'prop', 'action', 'target', 'to', 'position', 'rotation', 'duration', 'speed', 'expression', 'vehicle', 'hand', 'effect', 'preset', 'screen', 'face', 'scale'],
  sound: ['type', 'time', 'volume', 'duration', 'pitch'],
  caption: ['text', 'start', 'end', 'position', 'size', 'color'],
  hud: ['type', 'text', 'sub', 'value', 'actor', 'start', 'end', 'from', 'to', 'prefix', 'suffix', 'position', 'color'],
  transition: ['type', 'duration'],
  audio: ['ambience', 'sfxVolume', 'voiceVolume', 'footsteps'],
};
export const PROP_ACTIONS = ['show', 'remove', 'move', 'rotate', 'place', 'attach', 'detach', 'screen', 'scale'];
export const SCENE_ACTIONS = ['effect', 'lighting', 'openDoor'];

const isNum = v => typeof v === 'number' && Number.isFinite(v);
const isVec = v => Array.isArray(v) && v.length === 3 && v.every(isNum);
const near = (a, b) => Math.abs(a - b) < .002;

export function validateStory(story, registries, { fileExists = () => true } = {}) {
  const errors = [], warnings = [], r = registries;
  const err = (where, msg) => errors.push(`${where}: ${msg}`);
  if (!story || typeof story !== 'object') return { errors: ['story: the file must `export default` an object'], warnings };
  const keys = (o, kind, where) => { for (const k of Object.keys(o || {})) if (!KEYS[kind].includes(k)) err(where, `unknown key "${k}" (allowed: ${KEYS[kind].join(', ')})`); };
  const has = (reg, name, where) => { if (!r[reg].has(name)) { err(where, `unsupported ${r[reg].kind} "${name}". Available: ${r[reg].names().join(', ')}`); return false; } return true; };
  const asset = (file, where) => { if (file && !fileExists(file)) err(where, `missing asset file "${file}" - restore it or fix the path in config/asset-manifest.json`); };
  const list = (v, where) => { if (v === undefined) return []; if (!Array.isArray(v)) { err(where, 'must be an array'); return []; } return v; };

  keys(story, 'story', 'story');
  if (story.schemaVersion !== SCHEMA_VERSION) err('schemaVersion', `must be "${SCHEMA_VERSION}"`);
  if (typeof story.title !== 'string' || !story.title) err('title', 'is required');
  if (!isNum(story.duration) || story.duration <= 0 || story.duration > 1800) err('duration', 'must be a number of seconds, greater than 0 and at most 1800');
  if (story.fps !== undefined && ![24, 25, 30, 60].includes(story.fps)) err('fps', 'must be 24, 25, 30 or 60');
  keys(story.audio, 'audio', 'audio');

  const ids = new Map();
  const declare = (id, kind, where) => {
    if (typeof id !== 'string' || !id) return err(where, 'needs a string "id"');
    if (id === 'camera' || id === 'environment') return err(where, `"${id}" is a reserved id`);
    if (ids.has(id)) return err(where, `duplicate id "${id}"`);
    ids.set(id, kind);
  };
  const characters = new Map(), environments = new Map(), props = new Map();
  list(story.characters, 'characters').forEach((c, i) => {
    const w = `characters[${i}]`; keys(c, 'character', w); declare(c.id, 'character', w);
    if (!has('character', c.preset, w)) return;
    try {
      const a = resolveCharacter(r, c); characters.set(c.id, a);
      const m = r.model.get(a.model);
      asset(m.file, w);
      if (m.tex) for (const k of ['body_color', 'body_normal', 'head_color', 'head_normal']) asset(`${m.tex}_${k}.${m.texExt || "jpg"}`, w);
      if (m.tex && m.opacity) asset(`${m.tex}_opacity.png`, w);
    } catch (e) { err(w, e.message); }
  });
  if (!list(story.environments, 'environments').length) err('environments', 'declare at least one environment');
  list(story.environments, 'environments').forEach((e, i) => {
    const w = `environments[${i}]`; keys(e, 'environment', w); declare(e.id, 'environment', w);
    if (!has('environment', e.preset, w)) return;
    environments.set(e.id, { ...e, def: r.environment.get(e.preset) });
    keys(e.options, 'envOptions', `${w}.options`);
    const reflect = e.options?.floorReflection;
    if (reflect !== undefined && (!isNum(reflect) || reflect < 0 || reflect > 1)) err(w, 'floorReflection must be a number from 0 to 1');
    if (e.timeOfDay !== undefined && !TIME_OF_DAY[e.timeOfDay]) err(w, `unknown timeOfDay "${e.timeOfDay}" (allowed: ${Object.keys(TIME_OF_DAY).join(', ')})`);
    if (e.lighting !== undefined) has('lighting', e.lighting, w);
    if (e.weather !== undefined && !WEATHER.includes(e.weather)) err(w, `unknown weather "${e.weather}" (allowed: ${WEATHER.join(', ')})`);
  });
  list(story.props, 'props').forEach((p, i) => {
    const w = `props[${i}]`; keys(p, 'prop', w); declare(p.id, 'prop', w);
    if (!has('prop', p.type, w)) return;
    const def = r.prop.get(p.type); props.set(p.id, def); asset(def.file, w);
  });

  // motion clips every story may need
  const clipsUsed = new Set();
  const useAnim = (name, charId, where) => {
    const a = r.animation.get(name), c = characters.get(charId);
    if (a.channel === 'body' && c) clipsUsed.add(a.clips[c.gender]);
    if (!c) return; if (a.channel === 'body') { if (!r.clip.has(a.clips[c.gender])) err(where, `animation "${name}" needs motion clip "${a.clips[c.gender]}" which is not in the asset manifest`); else asset(r.clip.get(a.clips[c.gender]).file, where); }
  };

  const scenes = list(story.scenes, 'scenes');
  if (!scenes.length) err('scenes', 'declare at least one scene');
  let cursor = 0;
  scenes.forEach((s, i) => {
    const w = `scenes[${i}]`; keys(s, 'scene', w);
    if (!isNum(s.start) || !isNum(s.end) || !(s.end > s.start)) return err(w, `invalid scene duration: start ${s.start}, end ${s.end} (end must be greater than start)`);
    if (!near(s.start, cursor)) err(w, `starts at ${s.start}s but the previous scene ends at ${cursor}s (no gaps or overlaps allowed)`);
    cursor = s.end;
    const len = s.end - s.start;
    const env = environments.get(s.environment);
    if (!env) err(w, `missing environment "${s.environment}" (declared: ${[...environments.keys()].join(', ') || 'none'})`);
    if (s.lighting !== undefined) has('lighting', s.lighting, w);
    if (s.weather !== undefined && !WEATHER.includes(s.weather)) err(w, `unknown weather "${s.weather}"`);
    const mark = (m, where) => { if (env && m !== undefined && !env.def.anchors[m]) err(where, `unknown mark "${m}" in environment preset "${env.preset}" (marks: ${Object.keys(env.def.anchors).join(', ')})`); };

    const inScene = new Set(), sceneProps = new Set();
    list(s.actors, `${w}.actors`).forEach((a, j) => {
      const aw = `${w}.actors[${j}]`; keys(a, 'actor', aw);
      if (!characters.has(a.character)) return err(aw, `unknown character id "${a.character}"`);
      if (inScene.has(a.character)) err(aw, `character "${a.character}" appears twice`);
      inScene.add(a.character);
      if (a.mark === undefined && a.position === undefined) err(aw, 'needs "mark" or "position"');
      mark(a.mark, aw);
      if (a.position !== undefined && !isVec(a.position)) err(aw, 'position must be [x, y, z]');
      if (a.animation !== undefined && has('animation', a.animation, aw)) useAnim(a.animation, a.character, aw);
      if (a.expression !== undefined) has('expression', a.expression, aw);
    });
    list(s.props, `${w}.props`).forEach((p, j) => {
      const pw = `${w}.props[${j}]`; keys(p, 'sceneProp', pw);
      if (!props.has(p.prop)) return err(pw, `unknown prop id "${p.prop}"`);
      sceneProps.add(p.prop); mark(p.mark, pw);
      if (p.position !== undefined && !isVec(p.position)) err(pw, 'position must be [x, y, z]');
      if (p.holder !== undefined && !inScene.has(p.holder)) err(pw, `holder "${p.holder}" is not an actor in this scene`);
      if (p.holder !== undefined && !props.get(p.prop).hold) err(pw, `prop "${p.prop}" cannot be hand-held`);
      if (p.mark === undefined && p.position === undefined && p.holder === undefined) err(pw, 'needs "mark", "position" or "holder"');
    });

    const target = (t, where, { optional = false } = {}) => {
      if (t === undefined) { if (!optional) err(where, 'needs a "target"'); return; }
      if (Array.isArray(t)) { if (!isVec(t)) t.forEach(x => target(x, where)); return; }
      if (t === 'camera' || t === 'environment') return;
      if (env?.def.anchors[t]) return;
      if (!inScene.has(t) && !sceneProps.has(t)) err(where, `invalid target "${t}": not an actor or prop of this scene, and not a mark (actors: ${[...inScene].join(', ') || 'none'}; props: ${[...sceneProps].join(', ') || 'none'})`);
    };
    const shots = s.cameras ? list(s.cameras, `${w}.cameras`) : s.camera ? [s.camera] : [];
    if (s.camera && s.cameras) err(w, 'use either "camera" or "cameras", not both');
    if (!shots.length) err(w, 'needs "camera" or "cameras"');
    shots.forEach((c, j) => {
      const cw = s.cameras ? `${w}.cameras[${j}]` : `${w}.camera`; keys(c, 'camera', cw);
      if (!has('camera', c.type, cw)) return;
      if (c.position !== undefined && !isVec(c.position)) err(cw, 'position must be [x, y, z]');
      target(c.target, cw, { optional: ['establishing', 'overhead', 'wide'].includes(c.type) || c.position !== undefined });
      if (c.type === 'overShoulder' && !inScene.has(c.from)) err(cw, 'overShoulder needs "from": an actor in this scene');
      if (c.type === 'rackFocus') target(c.focusFrom, cw);
      if (s.cameras && (!isNum(c.time ?? 0) || (c.time ?? 0) < 0 || (c.time ?? 0) >= len)) err(cw, `invalid camera time ${c.time}: must be 0 to ${len}`);
      if (c.focalLength !== undefined && !(c.focalLength >= 14 && c.focalLength <= 200)) err(cw, 'focalLength must be 14 to 200 (mm)');
      if (c.transition !== undefined && !['cut', 'smooth'].includes(c.transition)) err(cw, 'camera transition must be "cut" or "smooth"');
    });

    list(s.events, `${w}.events`).forEach((e, j) => {
      const ew = `${w}.events[${j}]`; keys(e, 'event', ew);
      if (!isNum(e.time) || e.time < 0 || e.time >= len) err(ew, `invalid event time ${e.time}: times are seconds from the scene start, 0 to ${len}`);
      if (e.duration !== undefined && !(e.duration > 0)) err(ew, 'duration must be greater than 0');
      if (e.action === 'handOver') { /* "to" names an actor */ } else if (typeof e.to === 'string') mark(e.to, ew); else if (e.to !== undefined && !isVec(e.to)) err(ew, '"to" must be [x, y, z] or a mark name');
      if (e.actor !== undefined && e.prop !== undefined && e.action && PROP_ACTIONS.includes(e.action) && !r.animation.has(e.action)) err(ew, 'a prop action must not name an "actor"');
      if (e.actor !== undefined) {
        if (!inScene.has(e.actor)) return err(ew, `unknown character id "${e.actor}" (not an actor in this scene)`);
        if (!has('animation', e.action, ew)) return;
        const a = r.animation.get(e.action); useAnim(e.action, e.actor, ew);
        for (const need of a.needs || []) {
          if (need === 'prop' && !sceneProps.has(e.prop)) err(ew, `"${e.action}" needs "prop": a prop listed in this scene's props`);
          if (need === 'to' && !inScene.has(e.to)) err(ew, `"${e.action}" needs "to": an actor in this scene`);
          if (need === 'target') target(e.target, ew);
          if (need === 'expression') has('expression', e.expression, ew);
          if (need === 'vehicle') { if (!sceneProps.has(e.vehicle)) err(ew, `"${e.action}" needs "vehicle": a vehicle prop in this scene`); else if (!props.get(e.vehicle).vehicle) err(ew, `"${e.vehicle}" is not a vehicle`); }
        }
        if (a.clips && a.move === undefined && e.to !== undefined) err(ew, `"${e.action}" does not move; use "walk" or "run" with "to"`);
        if (a.move !== undefined && e.to === undefined) err(ew, `"${e.action}" needs "to"`);
        if (e.prop !== undefined && !sceneProps.has(e.prop)) err(ew, `unknown prop "${e.prop}" in this scene`);
        if (e.target !== undefined) target(e.target, ew);
        if (e.face !== undefined) has('expression', e.face, ew);
      } else if (e.prop !== undefined) {
        if (!sceneProps.has(e.prop)) return err(ew, `unknown prop "${e.prop}" (list it in this scene's props)`);
        if (!PROP_ACTIONS.includes(e.action)) err(ew, `unsupported prop action "${e.action}" (allowed: ${PROP_ACTIONS.join(', ')})`);
        if (e.action === 'move' && e.to === undefined) err(ew, '"move" needs "to"');
        if (e.action === 'attach' && !inScene.has(e.target)) err(ew, '"attach" needs "target": an actor in this scene');
        if (e.action === 'attach' && !props.get(e.prop).hold) err(ew, `prop "${e.prop}" cannot be hand-held`);
        if (e.action === 'screen' && !props.get(e.prop).screen) err(ew, `prop "${e.prop}" has no screen`);
      } else {
        if (!SCENE_ACTIONS.includes(e.action)) err(ew, `an event needs "actor", "prop", or a scene action (${SCENE_ACTIONS.join(', ')}); got "${e.action}"`);
        if (e.action === 'effect') { has('effect', e.effect, ew); if (e.position !== undefined && !isVec(e.position)) err(ew, 'position must be [x, y, z]'); if (e.target !== undefined) target(e.target, ew); }
        if (e.action === 'lighting') has('lighting', e.preset, ew);
      }
    });
    list(s.soundEffects, `${w}.soundEffects`).forEach((x, j) => {
      const xw = `${w}.soundEffects[${j}]`; keys(x, 'sound', xw);
      if (has('sound', x.type, xw)) asset(r.sound.get(x.type).file, xw);
      if (!isNum(x.time) || x.time < 0 || x.time >= len) err(xw, `invalid sound time ${x.time}: 0 to ${len}`);
    });
    const span = (x, where) => { if (!isNum(x.start) || !isNum(x.end) || x.start < 0 || x.end > len + .001 || x.end <= x.start) err(where, `invalid times ${x.start}-${x.end}: must lie inside the scene (0 to ${len})`); };
    list(s.captions, `${w}.captions`).forEach((c, j) => { const cw = `${w}.captions[${j}]`; keys(c, 'caption', cw); span(c, cw); if (!c.text) err(cw, 'needs "text"'); });
    list(s.hud, `${w}.hud`).forEach((h, j) => { const hw = `${w}.hud[${j}]`; keys(h, 'hud', hw); span(h, hw); has('hud', h.type, hw); if (h.type === 'speech' && !inScene.has(h.actor)) err(hw, 'speech needs "actor": an actor in this scene'); });
    if (s.transition) { keys(s.transition, 'transition', `${w}.transition`); has('transition', s.transition.type, `${w}.transition`); if (s.transition.duration !== undefined && !(s.transition.duration > 0 && s.transition.duration <= len)) err(`${w}.transition`, 'duration must be greater than 0 and no longer than the scene'); }
  });
  if (isNum(story.duration) && scenes.length && !near(cursor, story.duration)) err('scenes', `invalid scene durations: scenes end at ${cursor}s but the story duration is ${story.duration}s`);
  return { errors, warnings };
}
