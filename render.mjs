#!/usr/bin/env node
// Universal command line: node render.mjs --script stories/x.js [--voice v.wav] [--quality preview|standard|ultra] ...
import {transcribe,parseSrt,srt} from './studio/subtitles.mjs';
import {extend2d} from './engine/illustrated/catalog.js';
import {artwork} from './studio/art.mjs';
import { spawn, spawnSync } from 'node:child_process';
import { castRoles } from './engine/casting.js';
import { randomInt } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRegistries, extensionApi } from './engine/registry.js';
import { validateStory } from './engine/validation.js';
import { mp4 } from './engine/mp4.js';
import { capabilities, writeDocs } from './engine/capabilities.js';
import { QUALITY } from './config/quality-presets.js';
import { verifyLibrary } from './engine/library.mjs';
import { SETTINGS } from './config/render-settings.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const HELP = `Usage: node render.mjs --script <story.js> [options]
  --captions auto|file.srt    burn in local speech recognition or timed captions
  --language <code>          optional Whisper language
  --style 2d|3d           illustrated canvas or original 3D with local model pack
  --cast <seed>           random per video (default), fixed for authored roles, or a replay seed
  --voice <file>          narration (wav, mp3, m4a); fitted to the story duration
  --output <file.mp4>     default: output/<story name>-<quality>.mp4
  --quality <name>        preview | standard (default) | ultra
  --fps <24|25|30|60>     --resolution <WxH>   e.g. 1080x1920
  --voice-gain <n>        --sfx-gain <n>       --silent
  --range <start,end>     silent video excerpt in seconds, end excluded
  --validate              check the story and assets, render nothing
  --sheet <out.jpg>       contact sheet instead of a video  [--times 1,4,9] [--cols 4] [--tile 360]
  --capabilities          print every available preset, action and prop as JSON
  --docs                  regenerate docs/ from the registries`;

function parseArgs(argv) {
  const o = {}, flags = new Set(['silent', 'validate', 'capabilities', 'docs', 'help']);
  const valued = new Set(['captions','language','style','cast', 'script', 'voice', 'output', 'quality', 'fps', 'resolution', 'voice-gain', 'sfx-gain', 'sheet', 'times', 'cols', 'tile', 'range']);
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i].replace(/^--/, '');
    if (!argv[i].startsWith('--')) throw new Error(`unexpected argument "${argv[i]}"\n${HELP}`);
    if (flags.has(k)) o[k] = true;
    else if (valued.has(k)) { if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) throw new Error(`--${k} needs a value`); o[k] = argv[++i]; }
    else throw new Error(`unknown option --${k}\n${HELP}`);
  }
  return o;
}

const manifest = () => JSON.parse(fs.readFileSync(path.join(here, 'config/asset-manifest.json'), 'utf8'));
const extensionFiles = () => !fs.existsSync(path.join(here,'extensions'))?[]:fs.readdirSync(path.join(here, 'extensions')).filter(f => f.endsWith('.js')).sort().map(f => 'extensions/' + f);

export async function loadEngineData() {
  const m = manifest(), registries = createRegistries(m), extensions = extensionFiles();
  for (const f of extensions) (await import(pathToFileURL(path.join(here, f)).href)).default(extensionApi(registries));
  return { manifest: m, registries, extensions };
}

export async function loadStory(file) {
  const abs = path.resolve(file);
  if (!fs.existsSync(abs)) throw new Error(`story file not found: ${abs}`);
  const source = fs.readFileSync(abs, 'utf8');
  // a story is data: it may not reach into the engine, the renderer or the machine
  if (/^\s*import\s|\bimport\s*\(|\brequire\s*\(|\bprocess\.|\bTHREE\.|\bdocument\.|\bwindow\./m.test(source)) throw new Error('a story file must be self-contained data: no import, require, process, THREE, document or window');
  // load through a data: URL so the file works whatever the nearest package.json says, and is never cached
  const mod = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  const walk = (v, at) => { if (typeof v === 'function') throw new Error(`${at}: functions are not allowed in a story`); if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${at}.${k}`); };
  walk(mod.default, 'story');
  return mod.default && JSON.parse(JSON.stringify(mod.default));
}

// ---------- ffmpeg helpers (optional) ----------
function tool(name) {
  const exe = process.platform === 'win32' ? name + '.exe' : name;
  const dirs = [process.env.FFMPEG_DIR, ...(process.env.PATH || '').split(path.delimiter), path.join(process.env.LOCALAPPDATA || '', 'Microsoft/WinGet/Links')];
  const root = path.join(process.env.LOCALAPPDATA || '', 'Microsoft/WinGet/Packages');
  if (fs.existsSync(root)) for (const p of fs.readdirSync(root).filter(d => d.startsWith('Gyan.FFmpeg')))
    for (const v of fs.readdirSync(path.join(root, p))) dirs.push(path.join(root, p, v, 'bin'));
  return dirs.filter(Boolean).map(d => path.join(d, exe)).find(f => fs.existsSync(f));
}
// match the narration to the video length, keeping its pitch
function fitVoice(file, duration, dir) {
  if (!fs.existsSync(file)) throw new Error(`voiceover not found: ${path.resolve(file)}`);
  const ffmpeg = tool('ffmpeg'), ffprobe = tool('ffprobe');
  if (!ffmpeg || !ffprobe) { console.log('no ffmpeg: a voiceover of a different length will change pitch'); return file; }
  const len = Number(spawnSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0','-protocol_whitelist','file,pipe', file]).stdout);
  if (!(len > 0)) throw new Error(`could not read the voiceover: ${file}`);
  let r = len / duration; if (Math.abs(r - 1) < .005) return file;
  console.log(`voiceover ${len.toFixed(1)}s -> ${duration}s (speed x${r.toFixed(2)}, pitch kept)`);
  if (Math.abs(r - 1) > .15) console.log('warning: more than 15% faster or slower will sound unnatural; change the story duration or re-record');
  const chain = []; while (r < .5) { chain.push('atempo=0.5'); r /= .5; } while (r > 2) { chain.push('atempo=2.0'); r /= 2; } chain.push('atempo=' + r.toFixed(5));
  const out = path.join(dir, 'voice-fit.wav');
  if (spawnSync(ffmpeg, ['-y', '-v', 'error','-protocol_whitelist','file,pipe', '-i', file, '-af', chain.join(','), out]).status !== 0) throw new Error('ffmpeg could not process the voiceover');
  return out;
}
const audioCredits = 'Footsteps on different surfaces by congusbongus, adapted from swuing (38873, 38874, 38876), EminYILDIRIM (608663), ceberation (235524) on Freesound. Mixed and spatialized. CC BY 3.0 https://creativecommons.org/licenses/by/3.0/ https://opengameart.org/content/footsteps-on-different-surfaces';
function master(file, duration, credits) {
  const ffmpeg = tool('ffmpeg');
  if (!ffmpeg) return console.log('no ffmpeg: skipped loudness normalising');
  const tmp = file + '.master.mp4';
  const r = spawnSync(ffmpeg, ['-y', '-v', 'error', '-i', file, '-c:v', 'copy', '-af', `loudnorm=I=${SETTINGS.loudness}:TP=-1.5:LRA=11`, '-c:a', 'aac', '-ar', '48000', '-b:a', '192k', '-t', String(duration), '-metadata', 'comment=' + credits, '-movflags', '+faststart', tmp]);
  if (r.status === 0) { fs.renameSync(tmp, file); console.log(`loudness normalised to ${SETTINGS.loudness} LUFS`); }
  else { fs.rmSync(tmp, { force: true }); console.log('loudness step failed, kept the original:', String(r.stderr)); }
}

// ---------- local server + headless browser ----------
const TYPES = { '.svg':'image/svg+xml', '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png' };
function serve(config, voice) {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    if (url === '/__config.json') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(config)); }
    const file = url === '/__voice' && voice ? voice : path.join(here, url);
    if (url !== '/__voice' && !file.startsWith(here + path.sep)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (e, data) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(data); });
  });
  // texture painting and model parsing can block the page for several seconds: keep its connections alive
  server.keepAliveTimeout = 600000; server.headersTimeout = 610000;
  return new Promise(ok => server.listen(0, '127.0.0.1', () => ok(server)));
}
export async function openBrowser(url) {
  const exe = [process.env.BROWSER_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(p => p && fs.existsSync(p));
  if (!exe) throw new Error('No Edge or Chrome found: set BROWSER_PATH');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'engine-'));
  const proc = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--ignore-gpu-blocklist', '--enable-gpu', 'about:blank']);
  let port = null;
  for (let i = 0; i < 150 && !port; i++) { await new Promise(r => setTimeout(r, 100)); try { port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
  if (!port) { proc.kill(); throw new Error('the headless browser did not start'); }
  const target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0; const wait = new Map(), errors = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) errors.push(d.params.args.map(a => a.value ?? a.description).join(' ')); wait.get(d.id)?.(d); wait.delete(d.id); };
  const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async expression => {
    const d = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (d.result.exceptionDetails) throw new Error(d.result.exceptionDetails.exception?.description || d.result.exceptionDetails.text);
    return d.result.result.value;
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url });
  const close = async () => { try { await send('Browser.close'); } catch {} proc.kill(); await new Promise(r => setTimeout(r, 400)); try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); } catch {} };
  return { evaluate, errors, close, capture:async()=> (await send('Page.captureScreenshot',{format:'jpeg',quality:85})).result.data };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) return console.log(HELP);
  const data = await loadEngineData();
  if (args.capabilities) return console.log(JSON.stringify(capabilities(data.registries), null, 2));
  if (args.docs) return writeDocs(here, data.registries);
  if (!args.script) throw new Error(HELP);

  const style=args.style||(fs.existsSync(path.join(here,'assets/av'))?'3d':'2d');
  if(!['2d','3d'].includes(style))throw Error('Choose --style 2d or 3d');
  const story = await loadStory(args.script);
  if(style==='2d')extend2d(data.registries,story);
  const { errors, warnings } = validateStory(story, data.registries, { fileExists: f => style==="2d" || fs.existsSync(path.join(here, f)) });
  warnings.forEach(w => console.log('warning:', w));
  if (errors.length) throw new Error(`${errors.length} problem(s) in ${args.script}:\n  - ${errors.join('\n  - ')}`);
  console.log(`story OK: "${story.title}", ${story.duration}s, ${story.scenes.length} scenes`);
  if (args.voice && !fs.existsSync(args.voice)) throw new Error(`voiceover not found: ${path.resolve(args.voice)}`);
  if (style==='3d' && (args.validate || args.quality === 'ultra')) verifyLibrary(here);
  if (style==='3d' && args.quality === 'ultra') {
    const types = [...new Set((story.props || []).map(p => p.type))].filter(t => !data.registries.prop.get(t).file && !['chair', 'laptop', 'notebook', 'pottedPlant', 'conceptCar'].includes(t));
    console.warn('Ultra uses procedural building shells and traffic. Village and urban streets include imported facades. Procedural props: ' + (types.join(', ') || 'none'));
  }
  if (args.validate) return;
  const history = path.join(here, SETTINGS.outputDir, '.' + path.basename(args.script) + '.cast.json');
  const previous = fs.existsSync(history) ? JSON.parse(fs.readFileSync(history,'utf8')).actors : {};
  const mode = args.cast || (args.sheet || args.range ? 'fixed' : 'random');
  let seed=mode, actors, best=Infinity;
  for(let i=0;i<(mode==='random'?64:1);i++){
    const candidate=mode==='random'?String(randomInt(1e9)):mode;
    const roles=castRoles(story,data.registries,candidate);
    const repeats=Object.keys(roles).filter(id=>previous[id]===roles[id]).length;
    if(repeats<best){seed=candidate; actors=roles; best=repeats;}
    if(!best)break;
  }
  for(const c of story.characters||[]) c.appearance={...c.appearance,model:actors[c.id]};
  console.log('Cast',seed,actors);

  const quality = args.quality || SETTINGS.quality;
  if (!QUALITY[quality]) throw new Error(`unknown quality "${quality}" (${Object.keys(QUALITY).join(', ')})`);
  let { width, height } = QUALITY[quality];
  if (args.resolution) { const m = /^(\d+)x(\d+)$/.exec(args.resolution); if (!m || m[1] % 2 || m[2] % 2) throw new Error('--resolution must be WxH with even numbers'); width = +m[1]; height = +m[2]; if (Math.abs(width / height - 9 / 16) > .01) console.log('warning: the overlays and camera framing are designed for 9:16'); }
  const fps = Number(args.fps || story.fps || QUALITY[quality].fps);
  if (![24, 25, 30, 60].includes(fps)) throw new Error('--fps must be 24, 25, 30 or 60');

  let first = 0, end = Math.round(story.duration * fps);
  if (args.range) {
    const bounds = args.range.split(',').map(Number);
    if (bounds.length !== 2 || !(bounds[0] >= 0 && bounds[1] <= story.duration && bounds[1] > bounds[0])) throw Error('invalid --range start,end');
    first = Math.round(bounds[0] * fps);
    end = Math.round(bounds[1] * fps);
    if (end <= first || !args.output || args.sheet) throw Error('--range requires at least one frame and --output, without --sheet');
    args.silent = true;
  }
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'engine-audio-'));
  const voice = args.voice ? fitVoice(path.resolve(args.voice), story.duration, temp) : null;
  let subtitles=[];
  if(args.captions==='auto'){
    if(!voice)throw Error('Automatic captions need a voiceover');
    subtitles=await transcribe(voice,tool('ffmpeg'),args.language);
  }else if(args.captions) subtitles=parseSrt(fs.readFileSync(args.captions,'utf8'));
  const custom=process.env.FLIPBOOK_ART ? JSON.parse(fs.readFileSync(process.env.FLIPBOOK_ART,'utf8')) : {};
  const art=style==='2d'?artwork(story,custom):{};
  const server = await serve({ subtitles,art,style,seed, story, manifest: data.manifest, extensions: data.extensions, quality, width, height, fps, voice: !!voice }, voice);
  let browser;
  try {
    const t0 = Date.now();
    browser = await openBrowser(`http://127.0.0.1:${server.address().port}/engine/page.html`);
    for (let i = 0; ; i++) {
      const state = await browser.evaluate('window.ready ? "ready" : window.bootError || ""');
      if (state === 'ready') break;
      if (state) throw new Error('the scene could not be built:\n' + state + '\n' + browser.errors.join('\n'));
      if (i > 900) throw new Error('timed out while loading assets\n' + browser.errors.join('\n'));
      await new Promise(r => setTimeout(r, 200));
    }
    console.log(`assets loaded in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    const problem = () => { if (browser.errors.some(e => /Error/.test(e))) console.log(browser.errors.join('\n')); };

    if (args.sheet) {
      const times = args.times ? args.times.split(',').map(Number) : story.scenes.flatMap(s => [.15, .5, .85].map(k => +(s.start + (s.end - s.start) * k).toFixed(2)));
      const url = await browser.evaluate(`engine.sheet(${JSON.stringify(times)},${Number(args.cols || 3)},${Number(args.tile || 360)})`);
      fs.mkdirSync(path.dirname(path.resolve(args.sheet)), { recursive: true });
      fs.writeFileSync(args.sheet, Buffer.from(url.split(',')[1], 'base64'));
      problem(); return console.log('wrote', path.resolve(args.sheet));
    }

    const output = path.resolve(args.output || path.join(here, SETTINGS.outputDir, `${path.basename(args.script, path.extname(args.script))}-${quality}.mp4`));
    fs.mkdirSync(path.dirname(output), { recursive: true });
    const started = await browser.evaluate('engine.start()');
    if (started !== 'ok') throw new Error(started);
    const total = end, samples = []; let desc = null; const t1 = Date.now(), step = 30;
    const take = r => { if (r.err) throw new Error(r.err); desc ||= r.desc; for (const c of r.chunks) samples.push({ key: c.key, data: Buffer.from(c.data, 'base64') }); };
    for (let a = first; a < total; a += step) { take(await browser.evaluate(`engine.frames(${a},${Math.min(total, a + step)})`)); if (a % 150 === 0) console.log(`frame ${a}/${total}  ${((Date.now() - t1) / 1000).toFixed(0)}s`); }
    take(await browser.evaluate('engine.finish()'));
    let sound = null;
    if (!args.silent) {
      const opts = { voiceGain: Number(args['voice-gain'] ?? SETTINGS.voiceGain), sfxGain: Number(args['sfx-gain'] ?? SETTINGS.sfxGain) };
      const au = await browser.evaluate(`engine.audio(${JSON.stringify(opts)})`);
      if (au.err) throw new Error(au.err);
      sound = { frames: au.chunks.map(c => Buffer.from(c, 'base64')), asc: Buffer.from(au.desc, 'base64'), rate: SETTINGS.sampleRate };
    }
    fs.writeFileSync(output, mp4(samples, Buffer.from(desc, 'base64'), width, height, fps, sound));
    const vehicleCredits = JSON.parse(fs.readFileSync(path.join(here, 'config/vehicles.json')));
    const recordedSteps = story.scenes.some(s =>
      s.soundEffects?.some(x => data.registries.sound.get(x.type).variants) ||
      (story.audio?.footsteps !== false && s.events?.some(e => e.actor && data.registries.animation.has(e.action) && data.registries.animation.get(e.action).move))
    );
    const credits = [style==="2d" && "Twemoji graphics by Twitter and contributors, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ https://github.com/jdecked/twemoji",sound && recordedSteps && audioCredits, ...new Set((story.props || []).map(p => vehicleCredits[p.type]?.credit))].filter(Boolean).join('\n');
    if (credits) fs.writeFileSync(output + '.credits.txt', credits + '\n');
    if (sound) master(output, story.duration, credits);
    if(subtitles.length)fs.writeFileSync(output+'.srt',srt(subtitles));
    const record=JSON.stringify({style,seed,actors},null,2);
    fs.writeFileSync(output+'.cast.json',record);
    if(!args.range){
      fs.mkdirSync(path.dirname(history),{recursive:true});
      fs.writeFileSync(history,record);
    }
    problem();
    console.log(`wrote ${output}  ${samples.length} frames, ${width}x${height}@${fps}, ${sound ? 'with sound' : 'silent'}, ${(fs.statSync(output).size / 1e6).toFixed(1)} MB in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  } finally {
    await browser?.close();
    server.close(); server.closeAllConnections?.();
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error('error: ' + e.message); process.exitCode = 1; });
