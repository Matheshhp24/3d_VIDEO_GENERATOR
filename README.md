# Cinematic story engine

Turns a story file into a vertical 3D video with sound. The engine stays the same; only the story file changes.

## Make a video

1. Give an AI [docs/AI_SCRIPT_GENERATION_PROMPT.md](docs/AI_SCRIPT_GENERATION_PROMPT.md) plus your story and voiceover length.
2. Save its answer as `stories/story.js`.
3. Render:

```powershell
node render.mjs --script ./stories/story.js --voice ./voiceover.wav
```

Check first with `--validate`, or look at single frames with `--sheet sheet.jpg --times 1,5,10`. Use `--quality preview` for a fast draft.

Needs Node 22+, Edge or Chrome, `npm install`, and optionally ffmpeg.

## More

- [Story script API](docs/STORY_SCRIPT_API.md)
- [Architecture, extensions, limits](docs/ENGINE_ARCHITECTURE.md)
- [Asset credits](assets/CREDITS.md)
- `legacy/` holds the earlier single-film project: `node legacy/render.mjs sheet out.jpg 4 360 1 3 5`
