import {pen,ink,cream,green,sun,palette,sin,PI} from './illustrated/ink.js';
import {person} from './illustrated/people.js';
import {scenery,garden} from './illustrated/world.js';
import {desk,phone} from './illustrated/props.js';
import {compileScene,sceneAt,actorState,propState,ease} from './timeline.js';
import {resolveCharacter} from '../characters/character-registry.js';
import {mouth} from '../characters/expressions.js';

const hash=s=>[...s].reduce((n,c)=>(Math.imul(31,n)+c.charCodeAt(0))>>>0,7)%997;
export async function createIllustration({art={},story,registries,quality,envelope,fps,seed}){
  const out=document.createElement('canvas');
  out.width=quality.width;out.height=quality.height;
  const g=out.getContext('2d',{alpha:false}),p=pen(g);
  const sprites=new Map();
  await Promise.all([...new Set(Object.values(art).filter(Boolean))].map(async code=>{
    const img=new Image();
    img.src=(code.startsWith('/assets/artwork/')||code.startsWith('data:image/png;base64,'))?code:'/node_modules/@twemoji/svg/'+code+'.svg';
    await img.decode();
    sprites.set(code,img);
  }));
  p.icon=(name,x,y,size)=>{
    if(name==='wallet'&&!art[name]?.startsWith('data:')){
      p.at(x,y,size/120,0,()=>{
        p.box(-52,-37,104,84,10,'#753729',4);
        p.box(-41,-47,84,43,3,'#c1db86',3);p.oval(0,-29,12,12,green);
        p.box(-52,-22,104,69,9,'#a74a30',4);
        p.box(-45,-15,90,55,6,null,2,'#e9a36b');
        p.box(11,0,45,22,6,'#663144',3);p.oval(25,11,5,5,sun);
      });return;
    }
    if(/^(water)?bottle$/i.test(name)){
      p.at(x,y,size/90,0,()=>{
        p.box(-9,-44,18,13,4,'#15738d',3);
        p.box(-16,-32,32,72,9,'#b9edf2',3);
        p.box(-15,-14,30,32,3,'#218ac1',2);
        p.line('#fff9',4,-9,-24,-9,-18);p.text('H2O',0,1,12,cream);
      });
      return;
    }
    const img=sprites.get(art[name]);
    if(img){
      const ratio=img.naturalWidth/img.naturalHeight;
      const w=size*Math.min(1,ratio),h=size*Math.min(1,1/ratio);
      g.drawImage(img,x-w/2,y-h/2,w,h);
    }
    else {p.box(x-size*.55,y-size*.27,size*1.1,size*.54,8,cream,3);p.text(name,x,y,size*.18,ink,size)}
  };
  const {at,box,line,oval,text}=p;
  const places=new Map(story.environments.map(e=>[e.id,e.preset]));
  const props=new Map((story.props||[]).map(d=>[d.id,d.type]));
  const compiled=story.scenes.map((s,i)=>compileScene(story,i,registries,{def:registries.environment.get(places.get(s.environment))}));
  const cast=new Map((story.characters||[]).map(c=>{
    const a=resolveCharacter(registries,c), v=hash(a.model+":"+c.id+":"+seed);
    return [c.id,{v,badge:a.badge,age:a.age,female:a.gender==='female',glasses:a.accessories.includes('spectacles'),color:a.top.color,
      skin:({brown:'#cc764a',medium:'#e7945d',dark:'#955039',fair:'#ffc08d'})[a.skinTone]||'#eea265'}];
  }));
  const heads=new Map();
  function apply(t){
    const index=sceneAt(story,t),c=compiled[index],s=c.scene,local=t-s.start;
    const shot=(s.cameras||(s.camera?[{time:0,...s.camera}]:[])).filter(x=>x.time<=local).at(-1)||{time:0};
    const age=local-shot.time, close=['closeUp','reactionShot'].includes(shot.type);
    const type=props.get(shot.target), crowd=hash(seed);
    const objects=c.props.map(track=>({...propState(track,local),prop:track.id,type:props.get(track.id)})).filter(x=>x.visible);
    for(const obj of objects)for(const e of c.events){
      if(e.prop!==obj.prop||!e.actor||local<e.time+.32)continue;
      if(['pickUp','hold','usePhone'].includes(e.action))obj.holder=e.actor;
      if(e.action==='putDown')obj.holder=null;
      if(e.action==='handOver')obj.holder=e.target;
    }
    const screen=objects.find(x=>x.prop===shot.target&&x.screen);
    const study=objects.some(q=>['table','laptop'].includes(q.type)&&!q.holder);
    const pair=c.actors.length>1, wide=shot.type==='wide'||Array.isArray(shot.target);
    const target=c.actors.findIndex(a=>a.id===shot.target);
    const actors=pair&&!wide&&target>=0&&!study?[c.actors[target]]:c.actors;
    const title=s.hud?.some(h=>h.type==='title');
    const push=shot.type==='dollyIn'?.34*ease(age/2):.05*ease(age/1.9);
    heads.clear();
    g.setTransform(out.width/540,0,0,out.height/960,0,0);
    g.lineJoin=g.lineCap='round';
    let outside;
    at(270,480,1.02+push*.22,0,()=>{
      g.translate(-270+6*sin(t*.7),-480);
      outside=scenery(p,t,places.get(s.environment),crowd);
    });
    if(screen){
      const changes=c.events.filter(e=>e.prop===screen.prop&&e.action==='screen');
      const change=changes.filter(e=>e.time<=local).at(-1);
      const tap=changes.find(e=>Math.abs(e.time-local)<.6);
      box(0,0,540,960,0,'#34234656');
      phone(p,change?.screen||screen.screen,t,local-(change?.time||0),(s.props.find(q=>q.prop===screen.prop)?.screen?.button&&tap)?tap.time-local:10,cast.get(screen.holder)?.skin||'#d98758');
    }else{
      actors.forEach((track,i)=>{
        const a=cast.get(track.id), st=actorState(track,local), action=st.body.event.action;
        const speaks=registries.animation.get(action).speaks||action==='laugh';
        const held=objects.find(q=>q.holder===track.id);
        const hold=props.get(held?.prop);
        const arm=st.arm, point=arm?.event.action==='point'?Math.sin(PI*Math.min(1,arm.since/(arm.event.duration||1.2))):0;
        const wave=action==='wave'?ease(st.body.since/.25)*(1-ease((st.body.since-1.1)/.3)):0;
        const nod=st.gestures.some(e=>e.event.action==='nod')?sin(st.gestures[0].since*9):0;
        const multi=actors.length>1;
        const scale=type==='wallet'?2.22:multi?Math.min(study?1.38:1.23,2.65/actors.length):close?2.34:1.68;
        const offset=track.move.length?Math.max(-200,Math.min(200,st.pos[0]*96)):0;
        const x=(multi?540*(i+.5)/actors.length:270-78*wave)+offset;
        const blend=st.body.prev?st.body.fade:ease(st.body.since/.35);
        const weight=pattern=>(pattern.test(action)?blend:0)+(pattern.test(st.body.prev?.action||'')?1-blend:0);
        const sit=weight(/sit|crouch/);
        const speech=blend*Number(!!speaks)+(1-blend)*Number(!!(st.body.prev&&registries.animation.get(st.body.prev.action).speaks));
        const y=type==='wallet'?267:multi?(study?386:359):close?409:title?405:338;
        const k=scale+push-(multi?0:.21*wave);
        const reach=Math.max(61,(multi?270/actors.length:Math.min(x,540-x))/k-52);
        heads.set(track.id,{x:x*2,y:(y-k*108)*2,visible:true});
        at(x,y+sit*62,k,.012*sin(t*2+a.v),()=>person(p,t,a.v,{...a,reach,solo:!pair,dir:c.actors.indexOf(track)%2?-1:1,
          sit,speech,think:weight(/think/),clap:weight(/clap/),cheer:weight(/cheer|happy/),stride:st.travelled*4.7,walk:st.moving,lip:speaks?mouth(t,envelope,fps).JawOpen:0,speaks,hold,point,wave,nod,mood:st.face.expression}));
        if(st.face.expression==='surprised'){
          at(x+143,y-158,1+.13*sin(9*t),.21,()=>text('!',0,0,106,'#b83534'));
        }
      });
      if(study)desk(p,t,objects.some(q=>q.type==='laptop'));
      if(outside)garden(p,t);
      // A shared counter keeps products separated and below the wrists.
      const products=objects.filter(o=>!o.holder&&o.pos[1]===0&&!o.moving&&
        (!study||!['table','laptop','notebook','books'].includes(o.type))).sort((a,b)=>a.pos[0]-b.pos[0]);
      const display=products.length>0&&!study&&products.length<=5;
      if(display){
        box(-5,699,550,312,0,'#ac513b',4);
        box(-5,672,550,55,5,'#ffd28d',4);
        line('#f07a42',6,0,716,540,716);
        products.forEach((obj,i)=>{
          const spacing=480/products.length;
          const cx=products.length===1?270+Math.max(-150,Math.min(150,obj.pos[0]*154)):30+(i+.5)*spacing;
          const size=Math.min(spacing*.84,132*obj.scale);
          oval(cx,691,size*.48,7,'#69354a46');
          at(cx,691-size*.49,1,obj.yaw,()=>p.icon(obj.type,0,0,size));
        });
      }
      for(const obj of objects){
        if(display&&products.includes(obj))continue;
        if(obj.holder||study&&['table','laptop','notebook','books'].includes(obj.type))continue;
        const [x,h,z]=obj.pos;
        const size=(obj.prop===shot.target?184:94)*obj.scale;
        const y=699-h*105+z*40-size*.5;
        at(270+x*108,y+2*sin(3*t),1,obj.yaw,()=>{
          if(h>3){oval(0,0,size*.61,size*.61,cream,3);oval(0,0,size*.53,size*.53,'#ffe2a9')}
          p.icon(obj.type,0,0,size);
        });
      }
    }
    if(title)box(0,0,540,290,0,p.fade(0,290,'#202141f5','#20214124'));
    g.setTransform(out.width/1080,0,0,out.height/1920,0,0);
    return {index,local};
  }
  return {stage:{g,out,project:h=>({...h})},manager:{apply,compiled,release(){},headOf:id=>heads.get(id)}};
}
