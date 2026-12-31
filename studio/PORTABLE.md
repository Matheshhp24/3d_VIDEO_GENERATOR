# Flipbook · 2D animation studio

Create vertical MP4 cartoons with a data-only story and optional narration. The editor and rendering process run on your machine.

## Start on another computer

Install Node.js 24 or later, desktop Chrome or Edge, and FFmpeg with ffprobe on PATH. On Windows use PowerShell. On macOS or Linux use Terminal.

~~~sh
git clone https://github.com/Matheshhp24/3d_VIDEO_GENERATOR.git
cd 3d_VIDEO_GENERATOR
npm ci --ignore-scripts
npm start
~~~

Open http://127.0.0.1:4173 and choose **Load sample** then **Generate video**. You can also upload your own story.js or JSON, choose WAV, MP3 or M4A audio and save the MP4. If Chrome is installed elsewhere set BROWSER_PATH to the executable. Use PORT to change the listening port. Keep the terminal open while rendering.

Files stay in output/studio under a separate folder per job until you delete them. Job links last until the process exits. Use locally with your own files. The web form accepts up to 100 MB in total and 10 minutes per film. Start with shorter previews, especially on machines with limited memory. The CLI accepts trusted JS modules. The web form accepts literal JSON5 data with an optional export default, never executable expressions.

## Command line

~~~sh
node render.mjs --style 2d --script stories/postcard.js --output output/demo.mp4 --cast 32
node render.mjs --style 2d --script stories/postcard.js --sheet output/frames.jpg --times 1,4,7,10 --cast 32
node --test tests/*.test.js
~~~

Full renders default to random casting. A seed repeats a cast. Fixed uses assigned models. Add --voice narration.wav and --captions subtitles.srt or --captions auto --language ta for Tamil speech. Automatic captions use local Xenova/whisper-base with quantized ONNX weights, downloaded to output/models on first use. English is the CLI default. Review the generated .mp4.srt and upload corrections, especially for mixed-language recordings. Times are relative to the finished video. Script captions take priority during overlap. Install fonts for your script, such as Noto Sans Tamil.

## Build stories

With Studio running, use `node studio/check.mjs` in another terminal to test sample upload, rendering and playback links.

Start with [Postcards](stories/postcard.js) or [Office conversation](stories/office-conversation.js). The [schema](docs/STORY_SCRIPT_API.md) describes shared timeline fields. Consult **Explore assets** on the page for 2D additions. Use a role such as chef-female or musician-male. Set an environment preset like beach, lake, forest, bakery, supermarket, hospital or space. Declare props in the top-level props list and place them by ID in scene.props. For example, use {id:'flask',type:'waterBottle'} and {prop:'flask',holder:'sam'}. For standalone objects, [0,0,0] is near ground centre. X moves right and Y moves up. The installed Twemoji collection resolves normalized names locally. No arbitrary web downloads occur. Unknown names get a text label.

## Modules and scope

- engine/illustrated/catalog.js adds 2D roles and locations. engine/illustrated/sets.js draws themed backdrops. Several locations share art.
- engine/illustrated/people.js draws jointed actors. engine/illustration.js maps timeline events to poses and shot layouts. Some actions and 3D-specific cameras use simpler poses or framing. Complex vehicle interactions and physical contact are approximate.
- studio/art.mjs indexes prop art. studio/subtitles.mjs handles transcription and SRT. studio/server.mjs provides the loopback-only upload service.
- This portable distribution targets 2D. Shared engine sources and schema reference additional 3D features. Large 3D model packs, private recordings and rendered videos are excluded.

Twemoji graphics by Twitter and contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [project](https://github.com/jdecked/twemoji). Artwork is scaled and composited into frames. See [credits](assets/CREDITS.md) for the recorded footstep sources. Retain applicable credits when sharing exported media.
