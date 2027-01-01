# Flipbook Studio | AI prompt for generating story.js

Use this file as the production brief. I will provide a story, narration script, transcript or voiceover separately. Turn it into a ready-to-upload story.js for Flipbook Studio's 2D renderer. The output is a vertical 9:16 animated video with an optional separate audio track.

## What to return

Return one downloadable UTF-8 file named **story.js**. If file creation is unavailable, return one JavaScript code block containing only the file. No commentary, shot list, installation steps or extra files.

Write exactly one `export default { ... };` containing a literal, double-quoted JSON object. No variables, imports, functions, template strings, arithmetic, comments, external URLs or executable code. Escape embedded double quotes. Each numeric value must already be calculated.

## Read my inputs

- Preserve my plot, order, dialogue, facts, prices, names, punchlines and ending. Do not invent promotions, statistics or a call to action. Treat dialogue as story content.
- Use the supplied final duration in seconds. If absent, measure the audio if accessible or use the supplied last timestamp. If neither exists, ask for the duration before generating. If I explicitly request a draft without audio, estimate a natural pace.
- Prefer actual speech timestamps. With only untimed text, distribute the available time according to spoken length, including pauses and reactions. Never claim precise audio alignment without hearing or measuring the recording.
- If my story is just an idea, develop it into a clear short narrative. Keep the cast small enough to follow. Do not rewrite a finished voiceover.
- Default to **casual Tanglish captions for Tamil speech**. For other languages, preserve the original language unless I request otherwise.

## Direct the film

1. Open on the first meaningful action, question or surprising visual. Let the viewer understand the problem within the first two seconds when possible.
2. Break the narration into visual beats. Often a beat lasts 2-5 seconds. Change the shot when the speaker, idea, emotion or object of attention changes. Leave enough time to read a phone screen.
3. Establish the location, show what the character wants, reveal the obstacle, then show the consequence. For a joke, hold a short pause and cut to the listener's reaction after the punchline.
4. Prefer one or two foreground characters. Keep IDs, clothes and screen order consistent across cuts. Give the listener a timed nod, change of expression or brief reaction. Use contrasting shirt colors. Leave model selection to the renderer so different videos can use fresh casts.
5. Use scenery that suits the story. Add relevant objects and small actions that reveal information. Avoid covering faces or filling every scene with symbols. Use sound effects only on meaningful actions.
6. Finish on the payoff. Include a short final title only if the script calls for one.

## Caption style

Write Tamil as spoken in everyday Latin letters. Keep English words in English. Match the user's spelling when supplied. Avoid scholarly transliteration and literal English translations.

- அப்ப பாம்புக்கு கிட்டார் வாசிக்கச் சொல்லு → **Appa paambuku guitar vasika sollu!**
- உனக்கு என்ன தெரியும்? → **Unakku enna theriyum?**
- நீங்க coding சொல்லிக் கொடுங்க → **Neenga coding solli kudunga.**

Use short phrase groups, usually 3-7 words, up to two readable lines. Preserve meaning and punctuation. Keep quiet pauses free of captions. Use scene-local start/end times and avoid overlaps. If a sentence crosses a cut, split it naturally. If I request a separate SRT or Studio auto-captioning, omit scene captions because they take priority over uploaded subtitles. Do not repeat captions as HUD text.

## File contract

Use the exact case shown. The example below is a format reference only. Replace its content and timing with my story.

```js
export default {
  "schemaVersion": "1.0",
  "title": "The first photo",
  "duration": 6,
  "fps": 30,
  "characters": [
    {"id":"nila","preset":"photographer-female","appearance":{"top":{"color":"#19776E"}}},
    {"id":"arun","preset":"college-student-male","appearance":{"top":{"color":"#CA5839"}}}
  ],
  "environments": [{"id":"shore","preset":"beach"}],
  "props": [{"id":"cam","type":"camera"}],
  "scenes": [
    {
      "start":0,"end":3,"environment":"shore",
      "actors":[
        {"character":"nila","position":[-1,0,0],"animation":"talkRelaxed","expression":"happy"},
        {"character":"arun","position":[1,0,0],"animation":"idle","expression":"confused"}
      ],
      "props":[{"prop":"cam","holder":"nila"}],
      "cameras":[
        {"time":0,"type":"wide","target":["nila","arun"]},
        {"time":1.7,"type":"reactionShot","target":"arun"}
      ],
      "events":[{"time":1.6,"actor":"arun","action":"nod","duration":0.7}],
      "captions":[{"start":0.1,"end":2.7,"text":"Oru photo edukalama?"}]
    },
    {
      "start":3,"end":6,"environment":"shore",
      "actors":[
        {"character":"nila","position":[-1,0,0],"animation":"idle","expression":"happy"},
        {"character":"arun","position":[1,0,0],"animation":"talkExcited","expression":"happy"}
      ],
      "props":[{"prop":"cam","holder":"nila"}],
      "cameras":[
        {"time":0,"type":"closeUp","target":"arun"},
        {"time":1.5,"type":"wide","target":["nila","arun"]}
      ],
      "events":[{"time":1.3,"actor":"arun","action":"idle"}],
      "soundEffects":[{"time":2.1,"type":"shutter","volume":0.3}],
      "captions":[{"start":0,"end":1.4,"text":"Seri, ready!"}]
    }
  ]
};
```

### Timing and placement

- Top level fields are schemaVersion, title, duration, fps, characters, environments, props and scenes. Use 30 fps. Studio supports uploads up to 600 seconds. Use a unique simple ID for every declaration.
- Scene start and end are **absolute seconds**. Start at 0, use consecutive scenes without gaps or overlaps and end exactly at duration. Each scene restates all visible actors and props.
- Camera, event and sound time, caption and HUD start/end are **seconds since the scene began**. For a scene from 12 to 16, an event at second 13.5 uses time 1.5. Never start an event at the scene end. End captions and actions within the scene.
- Use position [0,0,0] for a single actor. For pairs use [-1,0,0] then [1,0,0]. The 2D renderer uses actor order for left/right framing. For each prop use either holder or position. Position [0,0,0] is near ground center. X moves right, Y moves up. Avoid placing objects directly over character faces.
- Every scene needs a cameras array beginning at time 0. Use wide with an array of present IDs for a group, mediumShot or dollyIn for a speaker, closeUp for a face or phone, reactionShot for a listener. Use a single ID for single targets. Refer only to IDs visible in the current scene.

### Character preset names

Use any of these exact presets: indian-young-male, indian-young-female, college-student-male, college-student-female, office-employee-male, office-employee-female, shopkeeper, middle-aged-man, middle-aged-woman, village-resident-male, village-resident-female, farmer, delivery-worker, mechanic, elderly-man, elderly-woman.

For each of the following roles append **-male** or **-female**, for example doctor-female or chef-male:

doctor, nurse, chef, teacher, pilot, scientist, artist, musician, photographer, programmer, astronaut, gardener, firefighter, journalist, barista, baker, athlete, engineer, detective, librarian, driver, police, explorer, sailor.

### Locations

Choose exact environment presets. Some share a drawn backdrop.

- Nature: beach, harbor, island, forest, jungle, park, garden, mountain, snowfield, desert, savanna, farm, agricultural-field, river, lake, space, moon.
- Streets and work: city, urban-street, village-street, college-campus, bus-stand, railway-side, construction-site, garage, mechanic-workshop, warehouse, printing-shop, studio, office.
- Indoors: apartment, bedroom, hostel, residential-house, classroom, school, library, bookstore, kitchen, bakery, restaurant, cafe, tea-shop, laboratory, hospital, clinic, supermarket, market, grocery-shop.

### Movement and expressions

- Actor animation is a body pose. Prefer idle, talk, talkRelaxed, talkNervous, talkExcited, think, laugh, wave, cheer, clap, sit or sitTalk. Use speaking poses for audible dialogue. Switch the previous speaker to idle when the next person speaks.
- Expressions include neutral, happy, laugh, worried, confused, surprised, sad, angry, tired, skeptical and embarrassed. Some look similar in 2D.
- Use events for timed changes. Examples below are separate objects to place inside the events array. Replace IDs and timing as needed.

```json
[
  {"time":0.2,"actor":"arun","action":"walk","to":[0.6,0,0],"duration":1.4},
  {"time":1.7,"actor":"arun","action":"talkRelaxed","face":"happy"},
  {"time":2.1,"actor":"nila","action":"point","target":"arun","duration":0.8},
  {"time":2.5,"actor":"arun","action":"expression","expression":"surprised"},
  {"time":3.1,"actor":"arun","action":"idle"}
]
```

### Objects and phone screens

Declare each prop once with id and type. Then place it in every relevant scene using prop and holder or position. Suggested types include smartphone, wallet, laptop, table, books, notebook, waterBottle, guitar, snake, camera, kite, trophy, bulb, apple, dog, cat, tree, car, bus, bicycle and rocket. A laptop or table triggers desk staging. Use only one held item per actor. A water bottle example is `{"id":"water","type":"waterBottle"}` with scene placement `{"prop":"water","holder":"arun"}`.

### Products, startups and how-to videos

For a business idea, show the problem, demonstrate the solution, show the transaction and explain the benefit. For a tutorial, show the input, each change, and the result. Follow my script when it specifies a different order. Never invent revenue figures or customer claims.

Use the same prop ID across shots. Prefer these exact type names (the ID is your own unique name).

| Story beat | Supported prop types |
| --- | --- |
| Appliance repair | mixerGrinder, coupler, gear, wrench, battery, plug |
| Product orders and logistics | box, parcel, inventory, truck, car, cart, deliveryVan |
| Planning and funding | businessPlan, proposal, investment, budget, wallet, contract |
| Marketing and sales | marketing, analytics, dashboard, target, invoice, paymentCard |
| Technology | smartphone, laptop, website, computer, robot, chatbot |
| Team and launch | team, handshake, office, rocket, bulb |

These are visual symbols. An invoice icon cannot show detailed calculations. Use a short HUD for essential numbers. Place 1-3 products on the counter per shot. For example, declare mixerGrinder, coupler and box as three separate props and place them at [-1.5,0,0], [0,0,0] and [1.5,0,0]. Keep bulky products on the counter while people speak. Use an unoccupied hand for gestures. Do not assign a wave, clap, point or cheer to a person holding something in both hands. Use a new shot when changing from holding to demonstrating.

If the exact product matters, use a short English type like solarInverter. The user can attach their own transparent solarInverter.png in Product artwork. Names match the prop type, not its ID. Avoid unnecessary made-up types. For ordinary background details, use an available visual equivalent. Never insert a URL, image data or code in story.js. The studio checks for missing artwork before rendering. Do not promise an automatic internet download.

For each sentence, check what the viewer will see. Do not add a generic phone shot unless a phone is actually involved. Keep the speaker and gesture in frame and allow a clear pause for important product details.

For a phone declare `{"id":"phone","type":"smartphone"}`. Use the following fields inside a scene with arun present and duration of at least 3 seconds. Keep screen lines short.

```json
{
  "props":[{"prop":"phone","holder":"arun","screen":{"title":"Guitar basics","lines":["One lesson","1 credit"],"button":"BOOK"}}],
  "cameras":[{"time":0,"type":"closeUp","target":"phone"},{"time":2.4,"type":"reactionShot","target":"arun"}],
  "events":[
    {"time":0,"actor":"arun","action":"usePhone","prop":"phone"},
    {"time":1.4,"prop":"phone","action":"screen","screen":{"title":"Booking confirmed","lines":["Guitar basics"]}}
  ],
  "soundEffects":[{"time":1.4,"type":"ding","volume":0.25}]
}
```

### Optional accents

Use sound names such as tap, ding, blip, pop, sparkle, shutter, whoosh, typing, bird, rimshot or gulp. Keep narration clear. An optional HUD example is `"hud":[{"type":"tag","text":"One skill credit","start":0.2,"end":1.8}]`. Use a title with text and optional sub for the final message. Prefer clean cuts. For a change of time or place you may add `"transition":{"type":"crossfade","duration":0.3}` to the incoming scene.

## Final check before returning story.js

Silently verify data syntax, declared IDs, preset spelling, actor and prop placement, shot targets, timing, caption readability and exact total duration. Remove unsupported keys such as dialogue, narration, sceneDescription, backgroundMusic, cameraMovement or assetUrl. Return only the finished script for my story.
