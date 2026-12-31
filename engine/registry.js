// Registries: the only way content reaches the engine. No three.js or DOM imports here, so Node
// (validation, docs, capability manifest) and the browser (rendering) read the same definitions.
import { registerCharacters } from '../characters/character-registry.js';
import { registerAnimations } from '../characters/animation-registry.js';
import { registerExpressions } from '../characters/expressions.js';
import { registerEnvironments } from '../environments/environment-registry.js';
import { registerProps } from '../props/prop-registry.js';
import { registerLighting } from './lighting-presets.js';
import { registerCameras } from './camera-modes.js';
import { registerSounds } from './sound-registry.js';
import { registerEffects, registerTransitions, registerHud } from './effects-registry.js';

export function createRegistry(kind) {
  const map = new Map();
  return {
    kind,
    register(name, def, { replace = false } = {}) {
      if (!name || typeof name !== 'string') throw new Error(`${kind}: a name is required`);
      if (map.has(name) && !replace) throw new Error(`${kind} "${name}" is already registered`);
      map.set(name, { name, ...def });
    },
    has: name => map.has(name),
    get(name) {
      const d = map.get(name);
      if (!d) throw new Error(`Unknown ${kind} "${name}". Available: ${[...map.keys()].join(', ')}`);
      return d;
    },
    names: () => [...map.keys()],
    all: () => [...map.values()],
  };
}

export function createRegistries(manifest) {
  const r = {
    model: createRegistry('character model'), character: createRegistry('character preset'),
    animation: createRegistry('animation'), clip: createRegistry('motion clip'), expression: createRegistry('expression'),
    environment: createRegistry('environment preset'), prop: createRegistry('prop'), lighting: createRegistry('lighting preset'),
    camera: createRegistry('camera mode'), sound: createRegistry('sound effect'), effect: createRegistry('effect'),
    transition: createRegistry('transition'), hud: createRegistry('HUD element'),
  };
  for (const [name, def] of Object.entries(manifest.models || {})) r.model.register(name, def);
  for (const [name, def] of Object.entries(manifest.clips || {})) r.clip.register(name, def);
  registerCharacters(r); registerAnimations(r); registerExpressions(r); registerEnvironments(r);
  registerProps(r); registerLighting(r); registerCameras(r); registerSounds(r);
  registerEffects(r); registerTransitions(r); registerHud(r);

  // assets declared in config/asset-manifest.json, no code needed
  for (const [name, def] of Object.entries(manifest.characters || {})) r.character.register(name, def, { replace: true });
  for (const [name, def] of Object.entries(manifest.props || {})) r.prop.register(name, { category: 'manifest', ...def }, { replace: true });
  for (const [name, def] of Object.entries(manifest.sounds || {})) r.sound.register(name, def, { replace: true });
  for (const [name, def] of Object.entries(manifest.animations || {})) r.animation.register(name, def, { replace: true });
  return r;
}

// Public extension API. An extension module is:  export default api => { api.registerProp('x', {...}) }
export function extensionApi(r) {
  const reg = kind => (name, def, o) => r[kind].register(name, def, o);
  return {
    registerCharacter: reg('character'), registerModel: reg('model'), registerEnvironment: reg('environment'),
    registerProp: reg('prop'), registerAnimation: reg('animation'), registerClip: reg('clip'), registerEffect: reg('effect'),
    registerExpression: reg('expression'), registerLighting: reg('lighting'), registerSound: reg('sound'), registerCamera: reg('camera'),
  };
}
