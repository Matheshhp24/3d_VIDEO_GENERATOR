// Shared PBR material library. Textures are loaded once; materials are cached by their parameters.
import * as THREE from 'three';

export function createMaterials(assets) {
  const cache = new Map(), shared = new Set();
  const cached = (key, make) => { let m = cache.get(key); if (!m) { m = make(); cache.set(key, m); shared.add(m); } return m; };
  const std = (color, o = {}) => cached(`s|${color}|${JSON.stringify(o)}`, () => new THREE.MeshPhysicalMaterial({ color, roughness: .6, metalness: 0, ...o }));

  function textured(name, rx = 1, ry = 1, color = '#ffffff', o = {}) {
    return cached(`t|${name}|${rx}|${ry}|${color}|${JSON.stringify(o)}`, () => {
      const { flat, ...rest } = o, set = assets.textureSet(name, rx, ry);
      return new THREE.MeshPhysicalMaterial({
        color, map: flat ? null : set.diffuse, normalMap: set.normal,
        roughnessMap: set.roughness || null, aoMap: set.ao || null,
        metalnessMap: set.metalness || null, metalness: set.metalness ? 1 : 0,
        displacementMap: rest.displacementScale ? set.height || null : null,
        roughness: .85, ...rest
      });
    });
  }
  // the library: every visible surface type in one place
  const lib = {
    pbr: std, textured,
    paint: (c, rx = 2, ry = 2) => textured('painted_plaster_wall', rx, ry, c, { roughness: .92 }),
    plaster: (c, rx = 2, ry = 2) => textured('plastered_wall_02', rx, ry, c, { roughness: .95 }),
    asphalt: (rx = 3, ry = 12, c = '#77787c') => textured('asphalt_02', rx, ry, c, { roughness: .92 }),
    concrete: (rx = 5, ry = 5, c = '#b9b3a8') => textured('concrete_floor_worn_001', rx, ry, c, { roughness: .93 }),
    earth: (rx = 10, ry = 10, c = '#efdbbc') => textured('red_dirt_mud_01', rx, ry, c, { roughness: 1, normalScale: new THREE.Vector2(.76,.76) }),
    tiles: (rx = 5, ry = 5, c = '#cbbdaf') => textured('floor_tiles_06', rx, ry, c, { roughness: .4, clearcoat: .2 }),
    terracotta: (rx = 4, ry = 4, c = '#ffffff') => textured('patterned_terracotta_tiling', rx, ry, c, { roughness: .5 }),
    roof: (rx = 3, ry = 2, c = '#ffffff') => textured('clay_roof_tiles_02', rx, ry, c, { roughness: .8 }),
    wood: (rx = 2, ry = 1, c = '#a88a6a') => textured('wood_table_worn', rx, ry, c, { roughness: .7 }),
    oak: (rx = 2, ry = 2, c = '#b08a60') => textured('oak_veneer_01', rx, ry, c, { roughness: .5 }),
    metal: (c = '#aeb5bd', roughness = .32) => std(c, { metalness: .9, roughness }),
    iron: () => std('#2f353a', { metalness: .7, roughness: .5 }),
    plastic: (c, roughness = .38) => std(c, { roughness, clearcoat: .35, clearcoatRoughness: .3 }),
    carPaint: c => std(c, { roughness: .28, metalness: .35, clearcoat: 1, clearcoatRoughness: .06 }),
    rubber: () => std('#17191b', { roughness: .93 }),
    glass: (c = '#9fc0cf', opacity = .28) => std(c, { transparent: true, opacity, roughness: .04, metalness: .1, clearcoat: 1, depthWrite: false }),
    darkGlass: () => std('#2b3d4b', { roughness: .08, metalness: .55, clearcoat: 1 }),
    paper: (c = '#f6f4ea') => std(c, { roughness: .9 }),
    cloth: c => std(c, { roughness: .92, sheen: .5, sheenColor: new THREE.Color(c) }),
    leaf: c => std(c, { roughness: .8, side: THREE.DoubleSide }),
    glow: (c, i = 1) => std('#000000', { emissive: c, emissiveIntensity: i }),
  };
  lib.shared = shared;
  return lib;
}
