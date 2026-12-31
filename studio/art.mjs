import fs from 'node:fs';
import {createRequire} from 'node:module';
import {jobs} from '../engine/illustrated/catalog.js';
const require=createRequire(import.meta.url);
const key=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
const index=new Map();
for(const item of require('emoji-datasource/emoji.json')){
  const code=item.unified.toLowerCase().replace(/-fe0f/g,'');
  if(!/^[0-9a-f-]+$/.test(code)||!fs.existsSync(new URL('../node_modules/@twemoji/svg/'+code+'.svg',import.meta.url)))continue;
  for(const alias of [...item.short_names,item.name||''])if(alias)index.set(key(alias),code);
}
for(const [name,code] of Object.entries({waterbottle:'1f9f4',bottle:'1f9f4',teaglass:'2615',laptop:'1f4bb',apple:'1f34e',parcel:'1f4e6',groceries:'1f6d2',shoppingbag:'1f6cd',paper:'1f4c4',motorcycle:'1f3cd',smartphone:'1f4f1',refrigerator:'1f9ca',monitor:'1f5a5',autorickshaw:'1f6fa',conceptcar:'1f697',car:'1f697',tree:'1f333',dog:'1f415',cat:'1f408',bird:'1f426',drillmachine:'1f6e0'}))index.set(name,code);
export const names=[...index.keys()].sort();
export function artwork(story){
  const types=new Set([...(story.props||[]).map(p=>p.type),...Object.values(jobs),'kite','guitar','snake','camera','bulb','star','sparkles','trophy','rocket','books','palm_tree','crab','cow','sheep','tractor','sailboat','car','bus','sunflower','ear_of_rice','cactus','camel','pineapple','apple','bread','coffee','computer','microscope','gear','wrench','test_tube','potted_plant','teddy_bear','dog','cat','butterfly','snowman','deciduous_tree','satellite','earth_asia']);
  return Object.fromEntries([...types].map(type=>[type,index.get(key(type))]));
}
