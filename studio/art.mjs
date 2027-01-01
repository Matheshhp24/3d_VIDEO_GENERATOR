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
for(const [name,code] of Object.entries({waterbottle:'1f9f4',bottle:'1f9f4',teaglass:'2615',laptop:'1f4bb',apple:'1f34e',parcel:'1f4e6',box:'1f4e6',cardboardbox:'1f4e6',groceries:'1f6d2',shoppingbag:'1f6cd',paper:'1f4c4',motorcycle:'1f3cd',smartphone:'1f4f1',refrigerator:'1f9ca',monitor:'1f5a5',autorickshaw:'1f6fa',conceptcar:'1f697',car:'1f697',tree:'1f333',dog:'1f415',cat:'1f408',bird:'1f426',drillmachine:'1f6e0'}))index.set(name,code);
for (const [name,file] of Object.entries({mixergrinder:'mixer-grinder',coupler:'coupler',mixergrindercoupler:'coupler'})) index.set(name,'/assets/artwork/'+file+'.svg');
const groups={
  mixergrinder:'mixie mixer blender kitchenMixer electricMixer foodMixer wetGrinder',
  coupler:'coupling motorCoupler jarCoupler driveCoupler blenderCoupler mixerCoupler',
  box:'carton packingBox shippingBox deliveryBox package packaging productBox',
  gear:'cog cogwheel machinery settings',wrench:'spanner repairTool',
  computer:'pc desktopComputer workstation',smartphone:'mobilePhone mobile cellphone phone',
  moneybag:'capital investment budget funding revenue profit cash funds savings',
  chart_with_upwards_trend:'growth analytics salesChart growthChart metrics',bar_chart:'dashboard statistics',
  clipboard:'businessPlan checklist orderForm survey',receipt:'invoice bill paymentReceipt',
  credit_card:'bankCard paymentCard debitCard',shopping_cart:'cart trolley',package:'shipment inventory stock',
  truck:'deliveryTruck deliveryVan logistics',factory:'manufacturing productionPlant',
  convenience_store:'store storefront shop retailStore',office:'officeBuilding headquarters',
  bulb:'startupIdea idea lightbulb innovation',rocket:'launch startup',dart:'goal target',
  megaphone:'marketing promotion advertising',handshake:'deal partnership agreement',
  memo:'contract proposal document application',briefcase:'business portfolio',
  globe_with_meridians:'website internet web',email:'mail message',lock:'security privacy',
  robot_face:'ai chatbot automation',busts_in_silhouette:'customers team users audience',
  tool_box:'repairKit',hammer_and_wrench:'tools repairKit',motor_scooter:'scooter deliveryScooter',
  coffee:'cup coffeeCup teaCup',house:'home building',books:'textbooks',pencil2:'pencil',
  link:'chainLink',mag:'search magnifyingGlass',electric_plug:'plug charger',battery:'powerCell'
};
for(const [target,aliases] of Object.entries(groups)){
  const sprite=index.get(key(target));
  if(sprite)for(const alias of aliases.split(' '))if(!index.has(key(alias)))index.set(key(alias),sprite);
}
index.set('wallet','1f45b');
for(const [k,v] of Object.entries({marketing:'1f4e3',promotion:'1f4e3',advertising:'1f4e3',cart:'1f6d2',shoppingcart:'1f6d2',trolley:'1f6d2',robot:'1f916',wallet:'1f45b'}))index.set(k,v);
export const names=[...index.keys()].sort();
export function artwork(story,custom={}){
  const types=new Set([...(story.props||[]).map(p=>p.type),...Object.values(jobs),'coupler','box','kite','guitar','snake','camera','bulb','star','sparkles','trophy','rocket','books','palm_tree','crab','cow','sheep','tractor','sailboat','car','bus','sunflower','ear_of_rice','cactus','camel','pineapple','apple','bread','coffee','computer','microscope','gear','wrench','test_tube','potted_plant','teddy_bear','dog','cat','butterfly','snowman','deciduous_tree','satellite','earth_asia']);
  return Object.fromEntries([...types].map(type=>[type,Object.hasOwn(custom,key(type))?custom[key(type)]:index.get(key(type))]));
}
