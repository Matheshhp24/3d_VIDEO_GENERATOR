// Environment registry entry point. New places: api.registerEnvironment(name, { build, anchors, bounds, ... })
// from a module in extensions/ - no engine file changes.
export { registerEnvironments } from './sets.js';

// build one instance: a group plus the hooks the renderer needs
export function buildEnvironment(def, { THREE, kit, mat, options, lamps }) {
  const root = new THREE.Group(), sway = [];
  const own = { ...kit, root };
  const extra = def.build({ THREE, kit: own, mat, options, lamps, sway }) || {};
  return { group: root, def, update: t => sway.forEach(f => f(t)), doors: extra.doors || [] };
}
