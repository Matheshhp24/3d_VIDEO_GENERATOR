// Shared by validation and the browser. 2D additions never change 3D registries.
export const locations={
  beach:'coast',harbor:'coast',island:'coast',forest:'woods',jungle:'woods',park:'woods',garden:'woods',
  mountain:'alpine',snowfield:'alpine',desert:'sand',savanna:'sand',farm:'farm','agricultural-field':'farm',
  river:'lake',lake:'lake',space:'stars',moon:'stars',city:'city','urban-street':'city','bus-stand':'city',
  'railway-side':'city','construction-site':'city','village-street':'farm',
  kitchen:'kitchen',bakery:'kitchen',restaurant:'kitchen',cafe:'kitchen','tea-shop':'kitchen',
  bookstore:'books',library:'books',school:'books',laboratory:'lab',hospital:'lab',clinic:'lab',
  supermarket:'market',market:'market','grocery-shop':'market',garage:'garage','mechanic-workshop':'garage',
  warehouse:'garage','printing-shop':'office',studio:'office',office:'office',bedroom:'home','residential-house':'home'
};
export const jobs={
  doctor:'stethoscope',nurse:'syringe',chef:'cook',teacher:'books',pilot:'airplane',scientist:'microscope',
  artist:'art',musician:'guitar',photographer:'camera',programmer:'computer',astronaut:'rocket',gardener:'seedling',
  firefighter:'fire_engine',journalist:'microphone',barista:'coffee',baker:'bread',athlete:'medal',
  engineer:'gear',detective:'mag',librarian:'book',driver:'car',police:'shield',explorer:'compass',sailor:'anchor'
};
export function extend2d(r,story){
  for(const [job,badge] of Object.entries(jobs))for(const gender of ['male','female']){
    const name=job+'-'+gender;
    if(!r.character.has(name))r.character.register(name,{...r.character.get('indian-young-'+gender),name,badge});
  }
  for(const [name,theme] of Object.entries(locations)){
    if(!r.environment.has(name))r.environment.register(name,{...r.environment.get(['office','market','lab','home','kitchen','books','garage'].includes(theme)?'office':'college-campus'),name});
  }
  for(const {type} of story.props||[])if(typeof type==='string'&&/^[a-zA-Z][\w -]{0,60}$/.test(type)&&!r.prop.has(type)){
    r.prop.register(type,{hold:{hands:2},radius:.14});
  }
}
