# Story script API (schema 1.0)

A story is one `.js` file that default-exports a plain object. It is loaded as data: imports, functions and engine or browser globals are rejected.

The full field-by-field contract (format, time, space, events, camera, overlays, validation rules) is in [AI_SCRIPT_GENERATION_PROMPT.md](AI_SCRIPT_GENERATION_PROMPT.md). The machine-readable list of everything available is [capabilities.json](capabilities.json).

## Command line

| Command | Result |
|---|---|
| `node render.mjs --script stories/x.js` | standard quality MP4 in `output/` |
| `... --voice voiceover.wav` | adds the narration, fitted to the story duration (needs ffmpeg to keep pitch) |
| `... --quality preview\|standard\|ultra` | 540x960 fast, 1080x1920, 1080x1920 with motion blur |
| `... --output file.mp4 --fps 30 --resolution 1080x1920` | output settings |
| `... --voice-gain 1.2 --sfx-gain 0.7 --silent` | audio settings |
| `... --validate` | checks the story and its assets only |
| `... --sheet sheet.jpg --times 1,4,9 --cols 3` | contact sheet of single frames |
| `node render.mjs --capabilities` | prints the capability manifest |
| `node render.mjs --docs` | regenerates the lists below and `capabilities.json` |

## Errors

Validation reports every problem with its location, for example:

```
scenes[1].events[0]: unsupported animation "fly". Available: idle, stand, ...
scenes: invalid scene durations: scenes end at 20s but the story duration is 25s
```

## Adding your own assets

- **Sound file:** put it in `assets/sounds/` and add `"myHorn": { "file": "assets/sounds/horn.wav", "gain": 0.6, "duration": 1 }` under `sounds` in `config/asset-manifest.json`.
- **HDRI sky:** add an `.hdr` file under `hdri` in the manifest.
- **New presets, props, animations, environments:** see [ENGINE_ARCHITECTURE.md](ENGINE_ARCHITECTURE.md), "Extensions".

Run `node render.mjs --docs` afterwards so the lists stay current. Only add assets you have the right to use, and record the licence in `assets/CREDITS.md`.

## Reference lists

### Phone use and portrait shots

For a full-size handset, omit scale. Use a smartphone as the target of an overShoulder shot with the reader specified in from. The camera keeps the screen facing the viewer even when the specified shoulder would obscure it. A closeUp or extremeCloseUp of a smartphone follows the screen normal unless position, angle or lookAt overrides the shot. The reading action stabilizes the wrist and finger joints, leaving the display clear. A second object held in the same hand can still conflict. With usePhone and a screen button, the left index finger taps once 1.16 seconds after the action begins. If the same phone has a screen event at least 0.7 seconds after usePhone begins, contact is timed 0.05 seconds before the first such event instead. Omit the button for reading only. Swiping is unsupported. For a portrait use closeUp, or use extremeCloseUp with a distance around 1.1 m for a 100 mm lens. Add a lookAt event targeting camera for direct eye contact.

### Imported props and floor reflections

Use conceptCar for a central-seat sports coupe, notebook for a closed binder and pottedPlant for a decorative plant. Car paint accepts options.color. Use environment options.floorReflection from 0 to 1 for standard or ultra planar reflections. Outdoor values above 0.2 darken the ground. Rain defaults to 0.42. Preview skips the planar pass.

The engine selects recorded footsteps for motion. Explicit sound names are stepBoots, stepGrass, stepTile, stepWater and stepWood. Preserve exported credits on publication.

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

## Example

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
