import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const library = root => ({
  ...JSON.parse(fs.readFileSync(path.join(root, 'config/haven.json'))),
  ...JSON.parse(fs.readFileSync(path.join(root, 'config/vehicles.json')))
});
const valid = (file, digest) => fs.existsSync(file) && createHash('sha256').update(fs.readFileSync(file)).digest('hex') === digest;

function verifySteps(root, repair = false) {
  const pack = JSON.parse(fs.readFileSync(path.join(root, 'config/footsteps.json')));
  const missing = Object.keys(pack.files).filter(f => !valid(path.join(root, f), pack.files[f]));
  if (!repair || !missing.length) return missing;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'story-audio-'));
  const archive = path.join(dir, 'steps.zip');
  try {
    if (!pack.archive.startsWith('https://opengameart.org/sites/default/files/')) throw Error('Unexpected audio source');
    execFileSync('curl', ['-fsSL', '--retry', '3', '--retry-all-errors', '--max-time', '120', pack.archive, '-o', archive]);
    if (!valid(archive, pack.sha256)) throw Error('Unexpected sound archive digest');
    for (const name of missing) {
      if (!/^assets\/audio\/footsteps\/[a-z]+\/(?:[012]\.ogg|license\.txt)$/.test(name)) throw Error(name);
      const file = path.join(root, name);
      const bytes = execFileSync('tar', ['-xOf', archive, name.slice('assets/audio/'.length)]);
      if (createHash('sha256').update(bytes).digest('hex') !== pack.files[name]) throw Error(name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, bytes);
    }
  } finally {
    fs.rmSync(archive, { force: true });
    fs.rmdirSync(dir);
  }
}

// Verify the original MIT-licensed TGA before conversion as well as the cached PNG.
function verifySkin(root, repair = false) {
  const entries = JSON.parse(fs.readFileSync(path.join(root, 'config/skin.json'))).files;
  const failed = [];
  for (const [name, info] of Object.entries(entries)) {
    const rig = /^assets\/av\/Male_Adult_\d{2}\.fbx$/.test(name);
    if ((!rig && !/^assets\/skin\/[mf]\d{3}_(head|body)_(color|normal|specular)\.png$/.test(name))
        || !info.url.startsWith('https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/')) throw Error(name);
    const file = path.join(root, name);
    if (valid(file, info.sha256)) continue;
    if (!repair) { failed.push(name); continue; }
    const tga = file + '.source.tga', temp = file + '.new.png';
    fs.mkdirSync(path.dirname(file), { recursive: true });
    try {
      execFileSync('curl', ['-fsSL', '--retry', '3', '--retry-all-errors', '--max-time', '180', info.url, '-o', tga]);
      if (rig) {
        if (!valid(tga,info.sha256)) throw Error('Invalid character rig '+name);
        fs.renameSync(tga,file);
        continue;
      }
      if (!valid(tga, info.sourceSha256)) throw Error('Invalid Rocketbox source ' + name);
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-threads', '1', '-i', tga, '-pix_fmt',
        name.endsWith('_specular.png') ? 'gray' : 'rgb24', '-threads', '1', temp]);
      if (!valid(temp, info.sha256)) throw Error('Unexpected PNG conversion for ' + name + '. Restore the bundled PNG or use the original FFmpeg build.');
      fs.renameSync(temp, file);
    } finally {
      fs.rmSync(tga, { force: true });
      fs.rmSync(temp, { force: true });
    }
  }
  return failed;
}

// Shipped GLBs are self-contained. Fetch the CC0 inputs only for repairs.
function verifyHumans(root, repair=false) {
  const data=JSON.parse(fs.readFileSync(path.join(root,'config/humans.json')));
  const missing=Object.keys(data.files).filter(file=>!valid(path.join(root,file),data.files[file]));
  if(!missing.length || !repair)return missing;
  const cache=path.join(root,'output/mh');
  fs.mkdirSync(cache,{recursive:true});
  const fetch=(file,url,digest)=>{
    if(valid(file,digest))return;
    execFileSync('curl',['-fsSL','--retry','3','--max-time','300',url,'-o',file+'.part']);
    if(!valid(file+'.part',digest))throw Error('Unexpected source checksum '+file);
    fs.renameSync(file+'.part',file);
  };
  for(const [source,digest] of Object.entries(data.sources)){
    fetch(path.join(cache,path.basename(source)),
      'https://raw.githubusercontent.com/makehumancommunity/mpfb2/'+data.revision+'/'+source,digest);
  }
  for(const [id,digest] of Object.entries(data.archives)){
    if(!['makehuman_system_assets','skins02'].includes(id))throw Error(id);
    const archive=path.join(root,'output',id==='skins02'?'skins02.zip':'mh.zip');
    fetch(archive,'https://files.makehumancommunity.org/asset_packs/'+id+'/'+id+'_cc0.zip',digest);
    const dirs=id==='skins02'?['skins/mindfront_aksel_skin','skins/mindfront_skin_male_african_middleage']:
      ['clothes','eyes','hair','eyebrows','teeth','skins/young_african_male','skins/young_asian_male','skins/middleage_asian_male'];
    execFileSync('tar',['-xf',archive,'-C',cache,...dirs]);
  }
  execFileSync(process.execPath,['characters/build-human.mjs','--stage'],{cwd:root});
  for(const file of missing){
    if(!/^assets\/humans\/[a-z]+\.glb$/.test(file))throw Error(file);
    const temp=path.join(root,'output/human-build',path.basename(file));
    if(!valid(temp,data.files[file]))throw Error('Unexpected MakeHuman build. Restore bundled GLB or use the original FFmpeg build.');
    fs.mkdirSync(path.join(root,'assets/humans'),{recursive:true});
    fs.copyFileSync(temp,path.join(root,file));
  }
}

export function verifyLibrary(root) {
  const failed = [...verifySteps(root), ...verifySkin(root), ...verifyHumans(root)];
  for (const asset of Object.values(library(root))) {
    const runtime = asset.derived ? { [asset.derived.file]: asset.derived } : asset.files;
    for (const [name, info] of Object.entries(runtime)) {
      if (!valid(path.join(root, name), info.sha256)) failed.push(name);
    }
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'config/asset-manifest.json')));
  for (const set of Object.values(manifest.textures || {})) {
    for (const key of ['diffuse', 'normal', 'ao', 'roughness', 'metalness', 'height']) {
      if (set[key] && !fs.existsSync(path.join(root, set[key]))) failed.push(set[key]);
    }
  }
  for (const name of [...Object.values(manifest.scenery || {}), ...Object.values(manifest.hdri || {})]) {
    if (!fs.existsSync(path.join(root, name))) failed.push(name);
  }
  if (failed.length) throw Error('Missing or corrupt assets. Run npm run assets for imported files or restore custom files.\n' + failed.join('\n'));
}

async function restore(root) {
  for (const [id, asset] of Object.entries(library(root))) {
    if (asset.derived && valid(path.join(root, asset.derived.file), asset.derived.sha256)) continue;
    for (const [name, info] of Object.entries(asset.files)) {
      const file = path.resolve(root, name);
      const haven = file.startsWith(path.join(root, 'assets', 'haven') + path.sep) && info.url.startsWith('https://dl.polyhaven.org/');
      const vehicle = name === 'assets/vehicles/CarConcept.glb' && info.url === 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/CarConcept/glTF-Binary/CarConcept.glb';
      if (!haven && !vehicle) throw Error(name);
      if (valid(file, info.sha256)) continue;
      console.log('Fetching', name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const tmp = file + '.part';
      execFileSync('curl', ['-fsS', '--retry', '3', '--retry-all-errors', '--max-time', '240', '-A', 'cinematic-story-engine', info.url, '-o', tmp]);
      if (!valid(tmp, info.sha256)) throw Error('SHA-256 mismatch ' + name);
      fs.renameSync(tmp, file);
    }
    if (asset.derived) {
      const { NodeIO } = await import('@gltf-transform/core');
      const { ALL_EXTENSIONS } = await import('@gltf-transform/extensions');
      const { simplify } = await import('@gltf-transform/functions');
      const { MeshoptSimplifier: simplifier } = await import('meshoptimizer');
      await simplifier.ready;
      const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
      const doc = await io.read(path.join(root, 'assets/haven', id, id + '_1k.gltf'));
      await doc.transform(simplify({ simplifier, ratio: .025, error: .025 }));
      const bytes = await io.writeBinary(doc);
      if (createHash('sha256').update(bytes).digest('hex') !== asset.derived.sha256) throw Error('Unexpected optimized model digest for ' + id);
      fs.writeFileSync(path.join(root, asset.derived.file), bytes);
    }
  }
  verifySkin(root, true);
  verifySteps(root, true);
  verifyHumans(root,true);
  verifyLibrary(root);
  console.log('Model, material and footstep library verified');
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await restore(fileURLToPath(new URL('../', import.meta.url)));
