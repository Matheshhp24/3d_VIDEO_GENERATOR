# Story script generation prompt

Copy this whole file into an AI chat, then add your story or voiceover transcript and the length of the audio.

---

## Your task

You write **one file, `story.js`**, for an existing 3D cinematic video engine. The engine renders it with:

```
node render.mjs --script ./stories/story.js --voice ./voiceover.wav
```

The output is a vertical 9:16 MP4 with sound. Append --quality ultra for the highest quality.

For a readable phone shot, declare a smartphone, place it with holder set to the reader and add a usePhone event for the same prop. Use overShoulder with from set to that character and target set to the prop. The lens moves close to the display and can exclude the shoulder. Use closeUp or extremeCloseUp for a straight-on insert and omit angle, position and lookAt. Use a separate reactionShot for the face. The right hand supports the phone with the thumb beside the display. Use the screen action to change the UI. With usePhone and a screen button, the left index finger taps once 1.16 seconds after the action begins. If the same phone has a screen event at least 0.7 seconds after usePhone begins, contact is timed 0.05 seconds before the first such event instead. Omit the button for reading only. Use the default phone scale and avoid simultaneous props or gestures in either hand.

Use conceptCar for a low, wide, central-seat sports coupe with optional options.color. Use car for a conventional sedan. Both travel along local +Z. Under environment options, floorReflection is an optional number from 0 to 1. Use 0.08 for polished indoor floors and 0.35 for a wet street without falling rain. The planar pass is active in standard and ultra.

Use notebook for a single closed binder, books for a stack and pottedPlant for a freestanding plant. The laptop and chair use fixed imported finishes. Leave room for a 0.64 m wide chair. Classroom actors starting in sit receive a seat automatically. Avoid adding a second chair there.

Walking and running automatically select recorded steps. Explicit one-shots are stepBoots, stepGrass, stepTile, stepWater and stepWood. Avoid doubling automatic footsteps. Moving engines and steps pan relative to the camera. Vehicle steering, braking and headlamps are automatic. Use night or sunset for headlights. Trees, ceiling fans, benches, HDR lighting and local reflections are set dressing, not new story keys. Use only registered asset names.

### Rules

1. Output only the contents of `story.js`: a single `export default { ... }` object.
2. The file is **data only**: no `import`, `require`, functions, `THREE`, `document`, `window` or `process`.
3. Never change or ask to change engine files (`render.mjs`, `engine/`, `characters/`, `environments/`, `props/`), and never write renderer or FFmpeg code.
4. Use **only** the names listed in this document. Do not invent presets, animations, props, sounds, marks, keys or asset files.
5. If the story needs something that is not listed (a child, a dog, a swimming pool, a specific landmark), do not fake a name. Use the nearest listed option or stage it off screen, and add a comment at the top of the file: `// UNSUPPORTED: <what> -> <what you did instead>`.
6. Do not write narration audio. The voiceover is supplied by the user. Add `captions` only if the user asks for subtitles.
7. Add sound effects for visible actions.
8. Do not use real people, real brands, or characters from films, games or books.

## Format

```js
export default {
  schemaVersion: '1.0',          // required, exactly this
  title: 'Short title',          // required
  duration: 30,                  // seconds; equals the voiceover length
  fps: 30,                       // optional: 24, 25, 30, 60
  characters:   [{ id, preset, appearance? }],
  environments: [{ id, preset, timeOfDay?, lighting?, weather?, options?: { signs: [..], pedestrians: 0-6, traffic: 0-5, floorReflection: 0-1 } }],
  props:        [{ id, type, options? }],
  audio:        { ambience?: false, footsteps?: false, sfxVolume?: 1, voiceVolume?: 1 },
  scenes: [{
    start, end, environment,     // scenes are back to back: first starts at 0, last ends at duration
    transition?: { type, duration },
    lighting?, weather?,
    actors: [{ character, mark | position: [x,y,z], rotation?, animation?, expression?, lookAt? }],
    props:  [{ prop, mark | position | holder, rotation?, scale?, hidden?, screen? }],
    camera: { type, target, ... }   // or cameras: [{ time, type, target, ... }, ...]
    events: [...], soundEffects: [...], captions: [...], hud: [...],
  }],
};
```

### Time

`start` and `end` are seconds from the start of the video. **Every other time is seconds from the start of its scene** (events, cameras, sounds, captions, HUD).

### Space

Metres. `y` is up, the floor is `y = 0` (pavements may be 0.1 to 0.2). The default camera looks from `+z` towards `-z`; `+x` is screen right. `rotation` is in degrees: `0` faces the camera, `90` faces screen right, `-90` screen left, `180` away. Two people talking: place them about 1.2 to 2 m apart and turn them towards each other. A `mark` is a named spot of the environment preset.

### Cast and places

- A scene shows only the characters and props listed in it. Keep the same `id` for the same person or object across scenes.
- `appearance` keys: `age`, `height`, `skinTone`, `hairColor`, `bodyType`, `facialHair`, `clothing`, `garment`, `accessories`, `top: { color, pattern }`, `bottom: { color }`, `footwear: { color }`, `model`.
- Hair style comes from the model, so choose `model` to choose the hair.
- Keep the number of different characters small (up to 5).

### Events

Character event: `{ time, actor, action, ... }`. Extra fields: `to` (walk/run: `[x,y,z]` or a mark; handOver: the receiving actor id), `duration`, `prop`, `target`, `vehicle`, `expression`, `face` (an expression set together with the action), `rotation`, `screen`.

- `walk` and `run` need `to`; after arriving the character stands idle.
- A body action (talk, laugh, idle ...) lasts until the next one. `release` ends a hand action.
- `usePhone`, `read`, `drink` work without a `prop` only if the engine can supply one; list the prop yourself when it matters.
- `handOver`: `{ time, actor: 'a', action: 'handOver', prop: 'box', to: 'b' }`. Stand the two 1 m apart, facing each other.
- `drive` / `ride`: `{ time: 0, actor: 'a', action: 'ride', vehicle: 'bike' }`, then move the vehicle with a prop event. The vehicle must be in the scene's `props`.

Prop event (no `actor`): `{ time, prop, action }` with `show`, `remove`, `move` (`to`, `duration`), `rotate` (`rotation`), `place` (`position`), `attach` (`target` = actor), `detach`, `screen` (`screen`), `scale` (`scale`).

Screen content for a phone: `screen: { title: 'Messages', lines: ['Line 1', 'Line 2'], button: 'REPLY' }`.

Scene event: `{ time, action: 'effect', effect, target | position }`, `{ time, action: 'lighting', preset }`, `{ time, action: 'openDoor' }`.

### Camera

`{ time, type, target }` plus optional `from` (overShoulder), `focusFrom` (rackFocus), `angle` (degrees around the target; 0 = from +z), `distance`, `height` (relative to the look-at point), `side`, `focalLength` (14 to 200 mm), `speed`, `dof` (0 to 1), `position`, `lookAt`, `transition` (`'cut'` or `'smooth'`).

`target` is an actor id, a prop id, a mark, `'environment'`, `[x,y,z]`, or a list such as `['a', 'b']`. Change shot every 2 to 4 seconds. Open a new place with `establishing` or `wide`; use `closeUp` or `reactionShot` for emotion.

### Text overlays

- `captions`: `{ text, start, end, position?: 'top' | 'centre' | 'bottom', size?, color? }`
- `hud`: `{ type, start, end, text, ... }`; `speech` needs `actor`. Keep text short. Tamil and English both work.

### Sound

`soundEffects: [{ type, time, volume?, duration?, pitch? }]`. Footsteps, vehicle engines, doors, rain and room ambience are added automatically. Other sounds are ducked while the voiceover speaks.

## Validation rules (the engine rejects the file otherwise)

- `schemaVersion` is `'1.0'`; unknown keys are errors.
- Ids are unique; `camera` and `environment` are reserved.
- Scenes have `end > start`, no gaps or overlaps, and the last ends exactly at `duration`.
- Every scene has an environment and a camera.
- Every actor, prop, target, mark, preset, action and sound name must exist.
- Event, camera and sound times are from 0 to just under the scene length; captions and HUD must end within it.

## Reference lists

<!-- BEGIN GENERATED: node render.mjs --docs -->

### Character presets

- `indian-young-male`: male, 24, shirt-trousers, model male-adult-16
- `indian-young-female`: female, 23, saree, model female-adult-11
- `college-student-male`: male, 20, shirt-trousers, model male-adult-08
- `college-student-female`: female, 20, long-skirt, model female-adult-02
- `shopkeeper`: male, 45, veshti, model male-adult-08
- `middle-aged-man`: male, 46, shirt-trousers, model male-adult-08
- `middle-aged-woman`: female, 44, saree, model female-adult-02
- `office-employee-male`: male, 29, shirt-trousers, model male-adult-08
- `office-employee-female`: female, 28, saree, model female-adult-11
- `village-resident-male`: male, 36, lungi, model male-adult-10
- `village-resident-female`: female, 34, saree, model female-adult-11
- `farmer`: male, 50, veshti, model male-adult-10
- `delivery-worker`: male, 27, shirt-trousers, model male-adult-16
- `mechanic`: male, 33, shirt-trousers, model male-adult-04
- `elderly-man`: male, 70, veshti, model male-adult-08
- `elderly-woman`: female, 68, saree, model female-adult-02

### Appearance overrides

- `skinTone`: `fair`, `wheatish`, `medium`, `brown`, `deep`
- `hairColor`: `black`, `darkBrown`, `brown`, `saltPepper`, `grey`, `white`
- `bodyType`: `slim`, `average`, `heavy`, `broad`
- `garment (male)`: `shirt-trousers`, `veshti`, `lungi`
- `garment (female)`: `saree`, `long-skirt`, `western`
- `top.color / bottom.color / footwear.color`: any `#rrggbb`
- `top.pattern`: `solid`, `check`, `stripe`
- `facialHair`: `none`, `moustache`, `thick-moustache`
- `accessories`: `spectacles`, `towel`, `headTowel`, `backpack`, `bindi`, `jewellery`, `jasmine`, `bangles`, `cap`, `watch`, `idCard`
- `clothing`: `casual-shirt`, `formal-shirt`, `t-shirt`, `work-uniform`, `veshti-shirt`, `silk-saree`, `cotton-saree`
- `height`: 1.3 to 2.0 (metres)
- `age`: 18 to 95
- `model`: `male-adult-04`, `male-adult-08`, `male-adult-10`, `male-adult-16`, `male-adult-17`, `female-adult-02`, `female-adult-11`, `male-adult-09`, `male-adult-11`, `male-adult-14`, `mh-arun`, `mh-ravi`, `mh-dev`

Hair style belongs to the model: male-adult-04 = curly (full-beard); male-adult-08 = short-brushed-up; male-adult-10 = medium-thick; male-adult-16 = short-textured; male-adult-17 = tied-back (goatee); female-adult-02 = long-tied; female-adult-11 = bun; male-adult-09 = swept; male-adult-11 = cropped; male-adult-14 = receding; mh-arun = short-parted; mh-ravi = short-brushed; mh-dev = short-cropped.

### Environment presets and their marks

- `village-street`: outdoor, light morning, supports pedestrians, supports traffic; marks: centre, left, right, back, front, road, bench, shopFront, farEnd
- `urban-street`: outdoor, light morning, supports pedestrians, supports traffic; marks: centre, left, right, back, front, pavementLeft, pavementRight, roadside, farEnd
- `residential-house`: outdoor, light morning; marks: centre, left, right, back, front, doorstep, yard, gate, door
- `apartment`: indoor, light indoorWarm; marks: centre, left, right, back, front, sofa, window, table
- `office`: indoor, light indoorFluorescent; marks: centre, left, right, back, front, meetingLeft, meetingRight, deskLeft, deskRight, whiteboard
- `college-campus`: outdoor, light morning, supports pedestrians; marks: centre, left, right, back, front, bench, lawn, entrance
- `hostel`: indoor, light indoorWarm; marks: centre, left, right, back, front, bedLeft, bedRight, desk
- `classroom`: indoor, light indoorFluorescent; marks: centre, left, right, back, front, board, deskFront, teacher
- `grocery-shop`: indoor, light indoorWarm; marks: centre, left, right, back, front, counter, customer, aisle
- `tea-shop`: outdoor, light morning, supports pedestrians, supports traffic; marks: centre, left, right, back, front, counter, customer, bench, roadside
- `restaurant`: indoor, light indoorWarm; marks: centre, left, right, back, front, counter, tableLeft, tableRight
- `printing-shop`: indoor, light indoorFluorescent; marks: centre, left, right, back, front, counter, customer, printers
- `mechanic-workshop`: outdoor, light morning, supports traffic; marks: centre, left, right, back, front, bikeSpot, bench, entrance
- `warehouse`: indoor, light indoorFluorescent, supports pedestrians; marks: centre, left, right, back, front, bay, racks, cartons
- `construction-site`: outdoor, light midday, supports pedestrians; marks: centre, left, right, back, front, bricks, mixer, sign
- `bus-stand`: outdoor, light morning, supports pedestrians, supports traffic; marks: centre, left, right, back, front, waiting, bench, kerb
- `hospital`: indoor, light indoorFluorescent; marks: centre, left, right, back, front, reception, door, waiting
- `railway-side`: outdoor, light morning, supports pedestrians, supports traffic; marks: centre, left, right, back, front, trackside, wall
- `agricultural-field`: outdoor, light goldenHour, supports pedestrians; marks: centre, left, right, back, front, path, bund, well

### Animations (character actions)

- `idle`: channel body
- `stand`: channel body
- `wait`: channel body
- `nervous`: channel body
- `lookAround`: channel body
- `walk`: channel body, needs "to"
- `run`: channel body, needs "to"
- `sit`: channel body
- `talk`: channel body
- `talkExcited`: channel body
- `talkRelaxed`: channel body
- `talkNervous`: channel body
- `sitTalk`: channel body
- `laugh`: channel body
- `wave`: channel body
- `clap`: channel body
- `cheer`: channel body
- `happy`: channel body
- `angry`: channel body
- `argue`: channel body
- `confused`: channel body
- `disappointed`: channel body
- `think`: channel body
- `surprised`: channel body
- `crouch`: channel body
- `work`: channel body
- `usePhone`: channel arms
- `pickUp`: channel arms, needs "prop", default 1.2s
- `putDown`: channel arms, needs "prop", default 1.2s
- `handOver`: channel arms, needs "prop" + "to", default 1.4s
- `hold`: channel arms, needs "prop"
- `openDoor`: channel arms, default 1.4s
- `point`: channel arms, default 1.8s
- `type`: channel arms
- `read`: channel arms
- `eat`: channel arms
- `drink`: channel arms
- `drive`: channel arms, needs "vehicle"
- `ride`: channel arms, needs "vehicle"
- `release`: channel arms
- `nod`: channel head, default 1.2s
- `shakeHead`: channel head, default 1.3s
- `lookAt`: channel head, needs "target"
- `expression`: channel face, needs "expression"

### Expressions

`neutral`, `happy`, `laugh`, `sad`, `worried`, `surprised`, `angry`, `confused`, `tired`, `skeptical`, `embarrassed`

### Props

- `smartphone`: object, 1-hand holdable, has a screen
- `laptop`: object, 2-hand holdable
- `table`: furniture, not holdable
- `chair`: furniture, not holdable
- `printer`: furniture, not holdable
- `paper`: object, 2-hand holdable
- `shoppingBag`: object, 1-hand holdable
- `drillMachine`: object, 1-hand holdable
- `toolbox`: object, 1-hand holdable
- `notebook`: object, 2-hand holdable
- `pottedPlant`: object, not holdable
- `books`: object, 2-hand holdable
- `parcel`: object, 2-hand holdable
- `groceries`: object, 2-hand holdable
- `refrigerator`: furniture, not holdable
- `teaGlass`: object, 1-hand holdable
- `monitor`: object, not holdable
- `keyboard`: object, not holdable
- `wallet`: object, 2-hand holdable
- `envelope`: object, 2-hand holdable
- `motorcycle`: vehicle, not holdable, can be ridden or driven
- `conceptCar`: vehicle, not holdable, can be ridden or driven
- `car`: vehicle, not holdable, can be ridden or driven
- `autoRickshaw`: vehicle, not holdable, can be ridden or driven
- `bus`: vehicle, not holdable, can be ridden or driven

Prop actions: `show`, `remove`, `move`, `rotate`, `place`, `attach`, `detach`, `screen`, `scale`. Scene actions: `effect`, `lighting`, `openDoor`.

### Camera modes

- `establishing`: high wide view of the place, slow push
- `wide`: full body with surroundings
- `mediumShot`: waist up
- `closeUp`: face and shoulders
- `extremeCloseUp`: eyes and mouth, or a small object
- `tracking`: follows a moving target
- `dollyIn`: moves towards the target
- `dollyOut`: moves away from the target
- `orbit`: circles the target (speed = degrees over the shot)
- `overShoulder`: past the shoulder of "from" onto the target
- `overhead`: looks straight down
- `lowAngle`: from below, looking up
- `highAngle`: from above, looking down
- `reactionShot`: quick push on a face
- `rackFocus`: focus travels from "focusFrom" to the target

### Lighting presets

`morning`, `midday`, `goldenHour`, `sunset`, `cloudy`, `rainy`, `night`, `indoorWarm`, `indoorFluorescent`, `cinematicDramatic`

timeOfDay: `dawn`, `morning`, `noon`, `afternoon`, `golden`, `evening`, `night`. weather: `clear`, `cloudy`, `rain`, `fog`, `wind`.

### Sound effects

`footsteps`, `traffic`, `motorcycle`, `car`, `door`, `notification`, `typing`, `printer`, `paper`, `rain`, `wind`, `crowd`, `villageAmbience`, `officeAmbience`, `shopAmbience`, `comedy`, `whoosh`, `swing`, `pop`, `tap`, `ding`, `sparkle`, `boing`, `zap`, `blip`, `tick`, `flip`, `rattle`, `thud`, `riser`, `whistle`, `gulp`, `ring`, `clank`, `shutter`, `bird`, `horn`, `rimshot`, `sadTrombone`, `stepBoots`, `stepTile`, `stepWood`, `stepWater`, `stepGrass`

### Effects

`steam`, `smoke`, `dust`, `sparkle`, `confetti`

### Transitions

`cut`, `fade`, `dipWhite`, `crossfade`, `wipe`, `iris`

### HUD types

- `title`: large centred headline (text, sub)
- `lowerThird`: name strip near the bottom (text, sub)
- `tag`: small rounded label (text)
- `card`: white card with a label and a big value (text, value)
- `speech`: speech bubble above a character (text, actor)
- `counter`: number that counts up (text, from, to, prefix, suffix)

### Allowed keys (anything else is rejected)

- `story`: schemaVersion, title, duration, fps, characters, environments, props, scenes, audio
- `character`: id, preset, appearance, name
- `environment`: id, preset, timeOfDay, lighting, weather, options
- `envOptions`: signs, pedestrians, traffic, floorReflection
- `prop`: id, type, options
- `scene`: id, start, end, environment, lighting, weather, actors, props, camera, cameras, events, soundEffects, captions, hud, transition
- `actor`: character, mark, position, rotation, animation, expression, lookAt
- `sceneProp`: prop, mark, position, rotation, scale, holder, hidden, screen
- `camera`: type, target, from, focusFrom, position, lookAt, focalLength, speed, duration, focusDistance, dof, angle, distance, height, side, transition, time
- `event`: time, actor, prop, action, target, to, position, rotation, duration, speed, expression, vehicle, hand, effect, preset, screen, face, scale
- `sound`: type, time, volume, duration, pitch
- `caption`: text, start, end, position, size, color
- `hud`: type, text, sub, value, actor, start, end, from, to, prefix, suffix, position, color
- `transition`: type, duration
- `audio`: ambience, sfxVolume, voiceVolume, footsteps

<!-- END GENERATED -->

## Complete working example

<!-- BEGIN EXAMPLE -->

```js
// Smallest complete story: copy this shape.
export default {
  schemaVersion: '1.0',
  title: 'Example Story',
  duration: 12,
  characters: [
    { id: 'hero', preset: 'indian-young-male', appearance: { age: 24, clothing: 'casual-shirt', bodyType: 'average' } },
  ],
  environments: [{ id: 'location1', preset: 'village-street', timeOfDay: 'morning' }],
  props: [{ id: 'phone', type: 'smartphone' }],
  scenes: [
    {
      start: 0, end: 6, environment: 'location1',
      actors: [{ character: 'hero', position: [0, 0, -3], animation: 'walk' }],
      camera: { type: 'tracking', target: 'hero', focalLength: 35 },
      events: [
        { time: 0, actor: 'hero', action: 'walk', to: [0, 0, 0], duration: 3 },
        { time: 3.4, actor: 'hero', action: 'lookAt', target: 'camera' },
      ],
      soundEffects: [{ type: 'bird', time: 1 }],
      captions: [{ text: 'Example text', start: 1, end: 4 }],
    },
    {
      start: 6, end: 12, environment: 'location1', transition: { type: 'fade', duration: 0.4 },
      actors: [{ character: 'hero', mark: 'centre' }],
      props: [{ prop: 'phone', holder: 'hero' }],
      events: [
        { time: 0.3, actor: 'hero', action: 'usePhone', prop: 'phone', screen: { title: 'Messages', lines: ['Are you there?'], button: 'REPLY' } },
        { time: 3, actor: 'hero', action: 'expression', expression: 'happy' },
      ],
      cameras: [
        { time: 0, type: 'mediumShot', target: 'hero' },
        { time: 3, type: 'closeUp', target: 'hero' },
      ],
    },
  ],
};
```

<!-- END EXAMPLE -->

## Before you answer

Check: scene times add up to the duration; every id used in a scene is declared; every name appears in the lists above; anything unsupported is noted in a comment at the top.
