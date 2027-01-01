import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseUpload} from '../studio/upload.mjs';
import {parseSrt,srt} from '../studio/subtitles.mjs';
import {artwork,names} from '../studio/art.mjs';
import {loadEngineData} from '../render.mjs';
import {extend2d,jobs} from '../engine/illustrated/catalog.js';
import {validateStory} from '../engine/validation.js';

test('uploads allow literals and reject executable expressions',()=>{
  assert.throws(()=>parseUpload('export default (()=>({duration:3,scenes:[]}))()'));
  assert.throws(()=>parseUpload('export default {__proto__: {},duration:1,scenes:[]}'));
  assert.equal(parseUpload('// demo\nexport default {duration:1, scenes:[],};').duration,1);
});
test('timed captions round-trip',()=>{
  const cues=[{start:1.5,end:3.15,text:'Caption one'}];
  assert.deepEqual(parseSrt(srt(cues)),cues);
  assert.throws(()=>parseSrt('plain text'));
});
test('2D roles and props are scoped to the requested registry',async()=>{
  const story=parseUpload(fs.readFileSync('stories/postcard.js','utf8'));
  const {registries:r}=await loadEngineData();
  extend2d(r,story);
  assert.equal(validateStory(story,r).errors.length,0);
  assert.ok(names.length>2000);
  assert.ok(artwork(story).waterBottle);
  assert.ok(!artwork({props:[{type:'unknownToy'}]}).unknownToy);
  for(const role of Object.keys(jobs))assert.ok(r.character.has(role+'-female'));
  assert.ok(!(await loadEngineData()).registries.environment.has('beach'));
});
test('repair and business props resolve to existing images, with optional PNG overrides',()=>{
  const types='mixerGrinder coupler gear wrench battery plug box parcel inventory truck car cart deliveryVan businessPlan proposal investment budget wallet contract marketing analytics dashboard target invoice paymentCard smartphone laptop website computer robot chatbot team handshake office rocket bulb'.split(' ');
  const scene={props:[...types,'mixer grinder','mixer-grinder'].map(type=>({type}))};
  const result=artwork(scene);
  for(const {type} of scene.props){
    const code=result[type];
    assert.ok(code,type);
    assert.ok(fs.existsSync(code.startsWith('/')?'.'+code:'node_modules/@twemoji/svg/'+code+'.svg'),type);
  }
  assert.equal(result.mixerGrinder,result['mixer grinder']);
  assert.equal(artwork(scene,{mixergrinder:'custom'}).mixerGrinder,'custom');
});
