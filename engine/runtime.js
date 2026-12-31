import {extend2d} from './illustrated/catalog.js';
import { TIME_OF_DAY } from './lighting-presets.js';
// Browser entry. Receives the validated story as JSON (the story file itself never runs in the renderer).
import { createRegistries, extensionApi } from './registry.js';
import { createAssets } from './asset-manager.js';
import { createMaterials } from './materials.js';
import { createRenderer, LOGICAL } from './renderer.js';
import { createLighting } from './lighting.js';
import { createRain } from './physics.js';
import { createSceneManager } from './scene-manager.js';
import { createAudio } from './audio-manager.js';
import { createExporter } from './exporter.js';
import { drawCaptions, drawHud, drawTransition } from './captions.js';
import { sceneAt } from './timeline.js';
import { QUALITY } from '../config/quality-presets.js';
import { SETTINGS } from '../config/render-settings.js';
import { SR } from './sfx.js';

async function boot() {
  const config = await (await fetch('/__config.json')).json();
  const { story, manifest, extensions } = config;
  const registries = createRegistries(manifest);
  for (const file of extensions) (await import('/' + file)).default(extensionApi(registries));
  const fps = config.fps, quality = { ...QUALITY[config.quality], width: config.width, height: config.height };


  const audio = createAudio({ story, registries, settings: SETTINGS, fps });
  const envelope = config.voice ? await audio.loadVoice('/__voice', story.duration) : null;
  let stage, manager;
  if(config.style==='2d'){
    const {createIllustration}=await import('./illustration.js');
    extend2d(registries,story);
    ({stage,manager}=await createIllustration({art:config.art,story,registries,quality,envelope,fps,seed:config.seed}));
    quality.motionBlur=1;
  }else{
    const assets=createAssets(manifest,registries,config.quality);
    const materials = createMaterials(assets);
    stage = createRenderer(quality);
    const presets = new Set(story.environments.map(e => e.lighting || TIME_OF_DAY[e.timeOfDay] || registries.environment.get(e.preset).time));
    for (const scene of story.scenes) {
      if (scene.lighting) presets.add(scene.lighting);
      if (scene.weather === 'cloudy') presets.add('cloudy');
      for (const event of scene.events || []) if (event.action === 'lighting') presets.add(event.preset);
    }
    await Promise.all([...presets].map(name => assets.loadHdri(name)));
    const lighting = createLighting(stage.renderer, stage.scene, quality, assets);
    const rain = createRain(stage.scene, quality);
    manager = await createSceneManager({ story, registries, assets, materials, stage, lighting, rain, quality, envelope, fps });
    await assets.ready();
  }
  if (document.fonts?.ready) await document.fonts.ready;

  const prev = document.createElement('canvas'); prev.width = quality.width; prev.height = quality.height;
  const accum = document.createElement('canvas'); accum.width = quality.width; accum.height = quality.height;
  let prevFor = -1;

  // one instant, fully composed (3D + HUD + captions), without the incoming transition
  function compose(t, frameNo) {
    const state = manager.apply(t, frameNo), { cam } = state;
    if(cam)stage.draw({ eye: cam.eye, at: cam.at, fov: cam.fov, focus: cam.focus, aperture: cam.dof, frame: frameNo, shafts: state.lit.preset.shafts, sunDir: state.sunDir, warmth: state.warmth, reflect: state.reflect });
    const s = story.scenes[state.index], g = stage.g;
    drawHud(g, s.hud, state.local, id => { const h = manager.headOf(id); if (!h) return null; h.y += .2; const p = stage.project(h); return p.visible ? p : null; });
    drawCaptions(g,s.captions,state.local);
    const cue=config.subtitles?.find(q=>q.start<=t&&t<q.end);
    if(cue&&!s.captions?.some(q=>q.start<=state.local&&state.local<q.end)){
      g.save();
      g.font='bold 47px "Segoe UI", "Nirmala UI", sans-serif';
      const rows=[''];
      for(const word of cue.text.split(/\s+/)){
        const next=(rows.at(-1)+' '+word).trim();
        if(rows.at(-1)&&g.measureText(next).width>896)rows.push(word);
        else rows[rows.length-1]=next;
      }
      const y=1730-rows.length*62;
      g.fillStyle='#1c1834ee';g.beginPath();g.roundRect(58,y,964,rows.length*62+34,32);g.fill();
      g.fillStyle='#fff7d7';g.textAlign='center';g.textBaseline='middle';
      rows.forEach((line,i)=>g.fillText(line,540,y+47+i*62,906));
      g.restore();
    }
    return state;
  }
  function film(t, frameNo = Math.round(t * fps)) {
    t = Math.max(0, Math.min(story.duration - 1e-4, t));
    const index = sceneAt(story, t), s = story.scenes[index], tr = s.transition, dur = tr ? tr.duration ?? .5 : 0;
    const k = tr && tr.type !== 'cut' ? (t - s.start) / dur : 1;
    const needsPrev = k < 1 && index > 0 && ['crossfade', 'wipe', 'iris'].includes(tr.type);
    if (needsPrev && prevFor !== index) { compose(s.start - 1e-3, frameNo); const g = prev.getContext('2d'); g.drawImage(stage.out, 0, 0); prevFor = index; }
    if (quality.motionBlur > 1) {
      // average a few sub-frames across half the frame time (180 degree shutter)
      const n = quality.motionBlur, a = accum.getContext('2d');
      for (let i = 0; i < n; i++) { compose(Math.min(story.duration - 1e-4, t + (i / n) * .5 / fps), frameNo); a.globalAlpha = 1 / (i + 1); a.drawImage(stage.out, 0, 0); }
      stage.g.setTransform(1, 0, 0, 1, 0, 0); stage.g.drawImage(accum, 0, 0); stage.g.setTransform(quality.width / LOGICAL.W, 0, 0, quality.height / LOGICAL.H, 0, 0);
    } else compose(t, frameNo);
    if (k < 1) drawTransition(stage.g, tr.type, k, needsPrev ? prev : null);
  }

  const exporter = createExporter({ canvas: stage.out, width: quality.width, height: quality.height, fps, bitrate: quality.bitrate, frame: i => film(i / fps, i) });
  window.engine = {
    film,
    sheet(times, cols = 4, tw = 360) {
      const th = Math.round(tw * quality.height / quality.width), c = document.createElement('canvas'); c.width = cols * tw; c.height = Math.ceil(times.length / cols) * th; const g = c.getContext('2d');
      times.forEach((t, i) => { film(t); const x = (i % cols) * tw, y = Math.floor(i / cols) * th; g.drawImage(stage.out, x, y, tw, th); g.fillStyle = '#000'; g.fillRect(x, y, 62, 22); g.fillStyle = '#ff0'; g.font = '18px sans-serif'; g.fillText(t.toFixed(1), x + 4, y + 17); });
      return c.toDataURL('image/jpeg', .9);
    },
    png: t => { film(t); return stage.out.toDataURL('image/png'); },
    start: exporter.start,
    async frames(a, b) {
      const r = await exporter.frames(a, b);
      // drop geometry of places that will not be seen again
      for (let i = 0; i < story.scenes.length; i++) if (story.scenes[i].end * fps <= a) manager.release(i);
      return r;
    },
    finish: exporter.finish,
    async audio(options) { return exporter.audio(await audio.mix(manager.compiled, options), SR); },
    stats: () => !stage.renderer ? {} : ({ ...stage.renderer.info.memory, programs: stage.renderer.info.programs.length }),
  };
  window.ready = true;
}
boot().catch(e => { window.bootError = e.stack || e.message; console.error(e); });
