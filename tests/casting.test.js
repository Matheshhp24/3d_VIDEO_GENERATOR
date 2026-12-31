import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {castRoles} from '../engine/casting.js';

test('casting varies stock roles, preserves a chosen hairstyle and supports replay',()=>{
  const models=JSON.parse(fs.readFileSync('config/asset-manifest.json')).models;
  const registry={model:{all:()=>Object.entries(models).map(([name,m])=>({...m,name}))}};
  const story={characters:['male-adult-16','male-adult-09','female-adult-02','custom'].map((model,id)=>({id,appearance:{model}}))};
  const sample=seed=>castRoles(story,registry,String(seed));
  const draws=new Set();
  for(let seed=0;seed<50;seed++){
    const a=sample(seed);
    assert.deepEqual(a,sample(seed));
    assert.equal(models[a[0]].gender,'male');
    assert.equal(models[a[2]].gender,'female');
    assert.notEqual(a[0],a[1]);
    assert.equal(a[3],'custom');
    draws.add(a[0]);
  }
  assert.ok(draws.size>=3);
  assert.equal(sample('fixed')[0],'male-adult-16');
  story.characters[0].appearance.hairstyle='short';
  assert.equal(sample(0)[0],'male-adult-16');
});
