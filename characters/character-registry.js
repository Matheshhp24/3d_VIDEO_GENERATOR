// Character presets and the appearance options a story may override. Data only.
export const SKIN = { fair: [.93, .83, .75], wheatish: [.86, .73, .62], medium: [.8, .65, .54], brown: [.72, .57, .46], deep: [.62, .48, .39] };
export const HAIR = { black: [22, 19, 17], darkBrown: [52, 36, 26], brown: [92, 62, 40], saltPepper: [112, 108, 106], grey: [168, 166, 164], white: [214, 212, 208] };
export const BODY = { slim: [.93, 1, .91], average: [1, 1, 1], heavy: [1.1, .99, 1.17], broad: [1.09, 1.01, 1.08] };
export const GARMENTS = { male: ['shirt-trousers', 'veshti', 'lungi'], female: ['saree', 'long-skirt', 'western'] };
export const PATTERNS = ['solid', 'check', 'stripe'];
export const FACIAL_HAIR = ['none', 'moustache', 'thick-moustache'];
export const ACCESSORIES = ['spectacles', 'towel', 'headTowel', 'backpack', 'bindi', 'jewellery', 'jasmine', 'bangles', 'cap', 'watch', 'idCard'];
export const APPEARANCE_KEYS = ['model', 'age', 'gender', 'height', 'bodyType', 'skinTone', 'hairColor', 'hairstyle', 'facialHair', 'garment', 'top', 'bottom', 'footwear', 'accessories', 'expression', 'clothing'];
// named clothing shortcuts
export const CLOTHING = {
  'casual-shirt': { garment: 'shirt-trousers', top: { color: '#3f6fa8', pattern: 'check' }, bottom: { color: '#2c3440' } },
  'formal-shirt': { garment: 'shirt-trousers', top: { color: '#dfe7f0', pattern: 'solid' }, bottom: { color: '#24262c' } },
  't-shirt': { garment: 'shirt-trousers', top: { color: '#d29a22', pattern: 'solid' }, bottom: { color: '#253550' } },
  'work-uniform': { garment: 'shirt-trousers', top: { color: '#2f5f8a', pattern: 'solid' }, bottom: { color: '#2b3038' } },
  'veshti-shirt': { garment: 'veshti', top: { color: '#e9e4d6', pattern: 'solid' } },
  'silk-saree': { garment: 'saree', top: { color: '#a3122f' } },
  'cotton-saree': { garment: 'saree', top: { color: '#1f6e8c' } },
};

export function registerCharacters(r) {
  const C = (name, gender, model, age, height, o) => r.character.register(name, {
    gender, model, age, height, bodyType: 'average', skinTone: 'medium', hairColor: 'black', facialHair: 'none',
    garment: gender === 'male' ? 'shirt-trousers' : 'saree', top: { color: '#3f6fa8', pattern: 'solid' }, bottom: { color: '#2c3440' },
    footwear: { color: '#3a281c' }, accessories: [], expression: 'neutral', ...o,
  });
  const m = 'male', f = 'female', top = (color, pattern = 'solid') => ({ color, pattern }), b = color => ({ color });
  C('indian-young-male', m, 'male-adult-16', 24, 1.73, { top: top('#d29a22'), bottom: b('#253550') });
  C('indian-young-female', f, 'female-adult-11', 23, 1.62, { top: top('#0f7b55'), accessories: ['bindi', 'jewellery'] });
  C('college-student-male', m, 'male-adult-08', 20, 1.72, { bodyType: 'slim', top: top('#425f8c', 'check'), accessories: ['backpack'] });
  C('college-student-female', f, 'female-adult-02', 20, 1.6, { bodyType: 'slim', garment: 'long-skirt', top: top('#e8a01e'), bottom: b('#24485c'), accessories: ['backpack', 'bindi'] });
  C('shopkeeper', m, 'male-adult-08', 45, 1.69, { bodyType: 'heavy', skinTone: 'brown', facialHair: 'thick-moustache', hairColor: 'saltPepper', garment: 'veshti', top: top('#d8d2c0'), accessories: ['towel'] });
  C('middle-aged-man', m, 'male-adult-08', 46, 1.7, { bodyType: 'broad', skinTone: 'brown', facialHair: 'moustache', top: top('#8a6a48', 'check'), bottom: b('#2a2622') });
  C('middle-aged-woman', f, 'female-adult-02', 44, 1.58, { bodyType: 'heavy', skinTone: 'brown', top: top('#a3154f'), accessories: ['bindi', 'jewellery', 'jasmine', 'bangles'] });
  C('office-employee-male', m, 'male-adult-08', 29, 1.75, { top: top('#cfdceb'), bottom: b('#23262d'), footwear: b('#17130f'), accessories: ['idCard', 'watch'] });
  C('office-employee-female', f, 'female-adult-11', 28, 1.63, { top: top('#24507a'), accessories: ['bindi', 'idCard'] });
  C('village-resident-male', m, 'male-adult-10', 36, 1.69, { skinTone: 'brown', facialHair: 'moustache', garment: 'lungi', top: top('#7c3f34', 'check') });
  C('village-resident-female', f, 'female-adult-11', 34, 1.57, { skinTone: 'brown', top: top('#c2360f'), accessories: ['bindi', 'jewellery', 'bangles'] });
  C('farmer', m, 'male-adult-10', 50, 1.68, { bodyType: 'slim', skinTone: 'deep', hairColor: 'saltPepper', facialHair: 'thick-moustache', garment: 'veshti', top: top('#7f8f6c'), accessories: ['headTowel', 'towel'] });
  C('delivery-worker', m, 'male-adult-16', 27, 1.72, { skinTone: 'brown', top: top('#2f7d5b'), bottom: b('#23303f'), accessories: ['cap', 'backpack'] });
  C('mechanic', m, 'male-adult-04', 33, 1.72, { bodyType: 'broad', skinTone: 'brown', top: top('#2f4f73'), bottom: b('#2b3038'), accessories: ['towel'] });
  C('elderly-man', m, 'male-adult-08', 70, 1.64, { bodyType: 'slim', skinTone: 'brown', hairColor: 'white', facialHair: 'moustache', garment: 'veshti', top: top('#e9e4d6'), accessories: ['spectacles', 'towel'] });
  C('elderly-woman', f, 'female-adult-02', 68, 1.5, { skinTone: 'brown', hairColor: 'grey', top: top('#6d5a7a'), accessories: ['spectacles', 'bindi'] });
}

// preset + story overrides -> one flat appearance. Throws with a readable message.
export function resolveCharacter(r, decl) {
  const preset = r.character.get(decl.preset), over = { ...(decl.appearance || {}) };
  for (const k of Object.keys(over)) if (!APPEARANCE_KEYS.includes(k)) throw new Error(`unknown appearance key "${k}" (allowed: ${APPEARANCE_KEYS.join(', ')})`);
  let clothing = {};
  if (over.clothing !== undefined) {
    if (!CLOTHING[over.clothing]) throw new Error(`unknown clothing "${over.clothing}" (allowed: ${Object.keys(CLOTHING).join(', ')})`);
    clothing = CLOTHING[over.clothing]; delete over.clothing;
  }
  const a = { ...preset, ...clothing, ...over };
  for (const k of ['top', 'bottom', 'footwear']) a[k] = { ...preset[k], ...clothing[k], ...over[k] };
  const model = r.model.get(a.model);
  const oneOf = (value, list, what) => { if (!list.includes(value)) throw new Error(`unsupported ${what} "${value}" (allowed: ${list.join(', ')})`); };
  if (model.gender !== preset.gender) throw new Error(`model "${a.model}" is ${model.gender} but preset "${decl.preset}" is ${preset.gender}`);
  oneOf(a.skinTone, Object.keys(SKIN), 'skinTone'); oneOf(a.hairColor, Object.keys(HAIR), 'hairColor'); oneOf(a.bodyType, Object.keys(BODY), 'bodyType');
  oneOf(a.garment, GARMENTS[preset.gender], `${preset.gender} garment`); oneOf(a.facialHair, FACIAL_HAIR, 'facialHair'); oneOf(a.top.pattern || 'solid', PATTERNS, 'pattern');
  for (const x of a.accessories) oneOf(x, ACCESSORIES, 'accessory');
  if (a.hairstyle !== undefined && a.hairstyle !== model.hair) throw new Error(`hairstyle "${a.hairstyle}" is not available on model "${a.model}" (it has "${model.hair}"). Hair is part of the 3D model: pick another model (${r.model.all().filter(x => x.gender === model.gender).map(x => `${x.name}: ${x.hair}`).join(', ')})`);
  if (!(a.height >= 1.3 && a.height <= 2.0)) throw new Error('height must be 1.3 to 2.0 metres');
  if (!(a.age >= 18 && a.age <= 95)) throw new Error('age must be 18 to 95 (only adult models are available)');
  return a;
}
