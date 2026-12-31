// Machine-readable capability manifest and the documentation, generated from the live registries.
import fs from 'node:fs';
import path from 'node:path';
import { KEYS, PROP_ACTIONS, SCENE_ACTIONS, SCHEMA_VERSION } from './validation.js';
import { SKIN, HAIR, BODY, GARMENTS, PATTERNS, FACIAL_HAIR, ACCESSORIES, CLOTHING } from '../characters/character-registry.js';
import { WEATHER, TIME_OF_DAY } from './lighting-presets.js';

export function capabilities(r) {
  return {
    schemaVersion: SCHEMA_VERSION,
    rendering: {
      floorReflection: { path: 'environment.options.floorReflection', range: [0,1], presets: ['standard','ultra'] },
      importedProps: ['conceptCar', 'chair', 'laptop', 'notebook', 'pottedPlant'].filter(name => r.prop.has(name)),
      automaticFootsteps: ['stepBoots', 'stepGrass', 'stepTile', 'stepWater', 'stepWood'].filter(name => r.sound.has(name)),
    },
    characterPresets: Object.fromEntries(r.character.all().map(c => [c.name, { gender: c.gender, age: c.age, model: c.model, garment: c.garment, accessories: c.accessories }])),
    characterModels: Object.fromEntries(r.model.all().map(m => [m.name, { gender: m.gender, hairstyle: m.hair, builtInFacialHair: m.facialHair }])),
    appearance: { skinTone: Object.keys(SKIN), hairColor: Object.keys(HAIR), bodyType: Object.keys(BODY), garment: GARMENTS, pattern: PATTERNS, facialHair: FACIAL_HAIR, accessories: ACCESSORIES, clothing: Object.keys(CLOTHING), height: [1.3, 2.0], age: [18, 95] },
    environments: Object.fromEntries(r.environment.all().map(e => [e.name, { indoor: e.indoor, defaultLighting: e.time, marks: Object.keys(e.anchors), walkPaths: e.walkPaths.length > 0, roads: e.drivePaths.length > 0 }])),
    animations: Object.fromEntries(r.animation.all().map(a => [a.name, { channel: a.channel, needs: a.needs || [], moves: !!a.move, duration: a.duration ?? null }])),
    expressions: r.expression.names(),
    props: Object.fromEntries(r.prop.all().map(p => [p.name, { category: p.category, hands: p.hold?.hands ?? 0, screen: !!p.screen, vehicle: !!p.vehicle }])),
    propActions: PROP_ACTIONS, sceneActions: SCENE_ACTIONS,
    cameraModes: Object.fromEntries(r.camera.all().map(c => [c.name, c.description])),
    lightingPresets: r.lighting.names(), weather: WEATHER, timeOfDay: Object.keys(TIME_OF_DAY),
    soundEffects: r.sound.names(), effects: r.effect.names(), transitions: r.transition.names(),
    hudTypes: Object.fromEntries(r.hud.all().map(h => [h.name, h.description])),
    allowedKeys: KEYS,
  };
}

const bullets = o => Object.entries(o).map(([k, v]) => `- \`${k}\`: ${v}`).join('\n');
const inline = a => a.map(x => `\`${x}\``).join(', ');
export function reference(r) {
  const c = capabilities(r);
  return [
    '### Character presets', bullets(Object.fromEntries(Object.entries(c.characterPresets).map(([k, v]) => [k, `${v.gender}, ${v.age}, ${v.garment}, model ${v.model}`]))),
    '### Appearance overrides',
    bullets({ skinTone: inline(c.appearance.skinTone), hairColor: inline(c.appearance.hairColor), bodyType: inline(c.appearance.bodyType), 'garment (male)': inline(GARMENTS.male), 'garment (female)': inline(GARMENTS.female), 'top.color / bottom.color / footwear.color': 'any `#rrggbb`', 'top.pattern': inline(PATTERNS), facialHair: inline(FACIAL_HAIR), accessories: inline(ACCESSORIES), clothing: inline(c.appearance.clothing), height: '1.3 to 2.0 (metres)', age: '18 to 95', model: inline(Object.keys(c.characterModels)) }),
    'Hair style belongs to the model: ' + Object.entries(c.characterModels).map(([k, v]) => `${k} = ${v.hairstyle}${v.builtInFacialHair !== 'none' ? ` (${v.builtInFacialHair})` : ''}`).join('; ') + '.',
    '### Environment presets and their marks', bullets(Object.fromEntries(Object.entries(c.environments).map(([k, v]) => [k, `${v.indoor ? 'indoor' : 'outdoor'}, light ${v.defaultLighting}${v.walkPaths ? ', supports pedestrians' : ''}${v.roads ? ', supports traffic' : ''}; marks: ${v.marks.join(', ')}`]))),
    '### Animations (character actions)', bullets(Object.fromEntries(Object.entries(c.animations).map(([k, v]) => [k, `channel ${v.channel}${v.moves ? ', needs "to"' : ''}${v.needs.length ? `, needs ${v.needs.map(n => `"${n}"`).join(' + ')}` : ''}${v.duration ? `, default ${v.duration}s` : ''}`]))),
    '### Expressions', inline(c.expressions),
    '### Props', bullets(Object.fromEntries(Object.entries(c.props).map(([k, v]) => [k, [v.category, v.hands ? `${v.hands}-hand holdable` : 'not holdable', v.screen && 'has a screen', v.vehicle && 'can be ridden or driven'].filter(Boolean).join(', ')]))),
    'Prop actions: ' + inline(PROP_ACTIONS) + '. Scene actions: ' + inline(SCENE_ACTIONS) + '.',
    '### Camera modes', bullets(c.cameraModes),
    '### Lighting presets', inline(c.lightingPresets), 'timeOfDay: ' + inline(c.timeOfDay) + '. weather: ' + inline(c.weather) + '.',
    '### Sound effects', inline(c.soundEffects),
    '### Effects', inline(c.effects), '### Transitions', inline(c.transitions),
    '### HUD types', bullets(c.hudTypes),
    '### Allowed keys (anything else is rejected)', bullets(Object.fromEntries(Object.entries(KEYS).map(([k, v]) => [k, v.join(', ')]))),
  ].join('\n\n');
}

// docs keep hand-written text; only the part between the markers is regenerated
export function writeDocs(root, r) {
  const block = `<!-- BEGIN GENERATED: node render.mjs --docs -->\n\n${reference(r)}\n\n<!-- END GENERATED -->`;
  const example = fs.readFileSync(path.join(root, 'stories/example.js'), 'utf8').replace(/\r/g, '').trim();
  for (const name of ['AI_SCRIPT_GENERATION_PROMPT.md', 'STORY_SCRIPT_API.md']) {
    const file = path.join(root, 'docs', name); let s = fs.readFileSync(file, 'utf8').replace(/\r/g, '');
    s = s.replace(/<!-- BEGIN GENERATED[\s\S]*?<!-- END GENERATED -->/, () => block);
    s = s.replace(/<!-- BEGIN EXAMPLE -->[\s\S]*?<!-- END EXAMPLE -->/, () => `<!-- BEGIN EXAMPLE -->\n\n\`\`\`js\n${example}\n\`\`\`\n\n<!-- END EXAMPLE -->`);
    fs.writeFileSync(file, s);
  }
  fs.writeFileSync(path.join(root, 'docs/capabilities.json'), JSON.stringify(capabilities(r), null, 2) + '\n');
  console.log('docs and capabilities.json regenerated');
}
