import {ink,cream,sun,palette,sin,cos,PI} from './ink.js';
const skins=['#bd6643','#f2a368','#955038','#db8657','#f4b785'];
// Local hand space runs from wrist (0,0) towards the fingertips (+Y).
function hand(p,skin,x,y,angle,spread,point){
  const {at,path,g}=p;
  at(x,y,1,angle,()=>{
    // Keep the palm and four fingers a single silhouette.
    const d='M-11 -5 Q-17 2 -14 13 L-12 25 Q-10 32 -6 28 L-5 30 Q-1 36 1 30 Q6 34 8 27 Q14 30 14 20 L14 6 Q13 -4 10 -5';
    if(spread>.12||point>.15){
      for(let j=0;j<4;j++){
        const x0=-10+6.7*j;
        const length=point>.15?(j===0?31:7):[19,23,20,14][j]*spread;
        const dx=(j-1.5)*4*spread;
        p.line(ink,9,x0,10,x0+dx,16+length);
        p.line(skin,5.3,x0,10,x0+dx,16+length);
      }
      path('M-11 -5 Q-16 1 -14 16 Q0 22 14 16 L13 0 L10 -5',skin);
      path('M-11 -5 Q-16 1 -14 14 M14 14 Q15 1 10 -5',null,2.4);
    }else{
      path(d,skin,2.5);
      path('M-6 28 L-7 20 M1 30 L0 21 M8 27 L7 20',null,1.7,'#793d3a');
    }
    path('M-12 0 Q-22 10 -21 18 Q-19 24 -14 18 L-9 11',skin,2.4);
  });
}
export function person(p,t,v,opt={}){
  const {g,box,oval,path,line,at,fade}=p;
  const {walk=false,dir=1,lip=0,point=0,wave=0,hold='',mood='',nod=0,solo=false}=opt;
  const shirt=opt.color||palette[v%8], skin=opt.skin||skins[v%5], female=opt.female??(v%3===1);
  const hair=opt.age>59?'#9d96a0':['#271e33','#392035','#42283a','#1e2137'][v%4],glint='#ffffff21';
  const step=opt.stride??t*5, sit=opt.sit||0;
  const phase=t*2.9+v,bob=walk?-Math.abs(sin(step))*8:sin(phase)*2-6*lip;
  const tilt=sin(phase*.48)*.033+nod*.14;
  const worry=['worried','confused','surprised'].includes(mood), wow=mood==='surprised';
  const smile=mood==='happy'||mood==='laugh';
  g.save();
  g.scale(dir,1);
  oval(0,342-48*sit,94,14,'#3d274038');
  for(const s of [-1,1]){
    const foot=s*(34+16*sit)+(walk?s*sin(step)*55:0),y=326-sit*48-(walk?Math.max(0,s*cos(step))*31:0);
    line(ink,50,s*29,193+bob,foot*.43+s*18,263+bob-sit*54,foot,y-7);
    line(s===1?'#364768':'#303854',41,s*29,193+bob,foot*.43+s*18,263+bob-sit*54,foot,y-7);
    at(foot,y,1,0,()=>{
      box(-23,-14,59,29,12,cream,4);
      box(-23,-16,57,21,10,shirt,3);line(cream,3,4,-10,13,-5);
    });
  }
  g.translate(walk?5*sin(step):3*sin(phase*.55),bob);
  g.rotate(.022*sin(phase*.55)-.04*(opt.think||0));
  if(!solo||walk)box(-84,82,67,104,22,'#a94f38',4);
  path('M-61 205 L-56 93 Q-54 68 -18 65 H21 Q56 69 57 96 L63 205 Q15 215 -61 205',fade(90,115,shirt,shirt),4);
  path('M-58 111 Q-42 178 57 182 L61 203 Q0 213 -59 204Z','#22173528');
  box(-19,34,38,52,16,skin,4);
  path('M-24 72 Q0 106 24 72',null,7,cream);
  if(v%2)for(let i=0;i<3;i++)line('#ffefc84d',4,-48,132+i*14,49,132+i*14);
  else {box(12,112,32,32,7,'#ffffff20',2);line(cream,3,17,119,39,119)}
  if(!solo||walk){line(ink,15,-43,80,-38,113,-42,173);line('#bf6b48',9,-43,80,-38,113,-42,173)}
  if(opt.badge){oval(25,122,20,20,cream,2);p.icon(opt.badge,25,122,31)}
  at(0,4+nod*6+(hold?5:0),1,tilt,()=>{
    if(female){
      oval(-14,-3,77,88,hair,4);
      oval(-62,32,26,60,hair,4,null,.22+tilt);
      if(v%2)oval(-44,-70,33,29,hair,4);
    }
    oval(1,-9,61,70,skin,4);
    path('M-56 -25 Q-44 40 25 53 Q-30 79 -57 14Z','#7b254431');
    oval(-56,7,14,17,skin,3);path('M-62 3 Q-54 -5 -51 10',null,3,'#9a463e');
    if(female)oval(-56,22,5,7,sun,2);
    at(0,0,1,.024*sin(phase*1.6),()=>{
      path('M-52 -1 Q-84 -39 -55 -68 Q-17 -101 44 -72 Q80 -57 57 -21 Q45 -28 33 -49 Q2 -24 -36 -30 L-44 0Z',hair,4);
      if(v%3===0)for(let i=0;i<7;i++)oval(-52+17*i,-57-17*sin(i*.52),20,18,hair);
      else if(v%3===1)path('M-55 -51 Q-52 -99 4 -95 L-3 -104 Q40 -106 67 -73 Q79 -29 13 -37 L30 -53 Q-3 -29 -34 -37',hair,4);
      else path('M-59 -43 Q-74 -101 18 -82 L59 -95 Q75 -48 -36 -36Z',hair,3);
      if(v%6===3)for(let i=-3;i<=3;i++)oval(16*i,-68+2*i*i,19,24,hair);
      if(v%6===4){box(-64,-83,123,45,20,shirt,4);box(-8,-54,89,16,8,shirt,3)}
      if(v%6===5)path('M-51 -31 Q-15 -46 21 -73 Q15 -36 -21 -13 L-16 -28Z',hair,3);
      path('M-44 -56 Q-26 -80 22 -69 M-33 -50 Q-4 -69 32 -64',null,5,glint);
    });
    g.translate(solo?2:12,hold?8:0);
    const blink=Math.min(1,Math.abs((t+v*.34)%3.14-1.57)*16);
    for(const s of [-1,1]){
      const x=s*24;
      oval(x,14,11,5,'#d148464d');
      const h=(wow?17:12)*blink;
      if(h<2)line(ink,3,x-9,0,x+9,0);
      else{
        oval(x,-2,11,h,'#fff5de',2.6);
        oval(x+(solo?0:3),-1+(hold?3:0),6,h*.79,ink);
        oval(x+2,-5,2.4,2.4,'#fff');
      }
      at(x,-21-(worry?4:0)-lip*5,1,s*(worry?.36:-.1),()=>path('M-10 1 Q0 -4 10 1',null,4.5,hair));
      if(v%4===1||opt.glasses)box(x-18,-17,36,32,12,'#97ffff18',3.4);
    }
    if(v%4===1||opt.glasses)line(ink,3,-6,-6,6,-6);
    path('M1 2 L6 10 L0 11',null,2.4,'#963f38');
    if(wow)oval(0,28,8,10,'#6e293f',3);
    else if(lip>.045){
      at(0,21,1,0,()=>{g.scale(worry?.51:.76+lip*.62,.28+lip*1.95);path('M-16 0 Q0 4 16 0 Q11 23 -2 19 Q-13 18 -16 0','#852840',2.6);path('M-12 2 Q0 5 12 2 L10 7 L-10 7Z',cream)});
    }else path(worry?'M-11 30 Q0 21 11 30':smile?'M-16 22 Q0 41 17 21':'M-10 24 Q0 29 10 23',null,3.3);
  });
  // Two articulated arms. Targets are expressed in local shirt coordinates.
  for(const s of [-1,1]){
    const beat=.5+.5*sin(phase*1.7), gesture=s===1?Math.max(point,wave):0;
    let x=s*(73+8*beat),y=198+sin(phase)*6;
    if(walk)x+=s*41*sin(step);
    const talk=opt.speech||0;
    x+=s*(27+18*beat)*talk;y-=talk*(s===1?71+41*beat:27+26*beat);
    const clap=opt.clap||0, cheer=opt.cheer||0;
    x+=(s*(15+42*(1+cos(12*t))*.5)-x)*clap;
    y+=(119-y)*clap;
    x+=(s*104-x)*cheer;y+=(23+12*sin(6*t)-y)*cheer;
    if(s===1){x+=(17-x)*(opt.think||0);y+=(56-y)*(opt.think||0)}
    x+=(139-x)*gesture;y+=((wave?10:85)-y)*gesture;
    if(s===1)x+=wave*19*sin(t*15);
    if(hold){x=s*(hold==='wallet'?51:/bottle/i.test(hold)?21:31);y=144+3*sin(phase)}
    const reach=opt.reach||160;
    x=Math.max(-reach,Math.min(reach,x));
    const ex=s*(78+8*talk+7*gesture),ey=152-gesture*34-cheer*40-(s===1?36*(opt.think||0):0);
    const sx=s*49,sy=94;
    line(ink,31,sx,sy,ex,ey,x,y);line(skin,25,sx,sy,ex,ey,x,y);
    const ax=sx+(ex-sx)*.57,ay=sy+(ey-sy)*.57;
    line(ink,43,sx,sy,ax,ay);line(shirt,36,sx,sy,ax,ay);
    if(!hold){
      const raised=s===1?wave:0, pointed=s===1?point:0;
      const pitch=Math.atan2(ex-x,y-ey);
      const angle=raised>.1?-PI+.28*sin(14*t):pointed>.15?-PI/2:pitch;
      hand(p,skin,x,y,angle,Math.max(raised,cheer,.73*talk),pointed);
    }else oval(x,y,16,19,skin,2.6);
  }
  if(hold)at(0,144+3*sin(phase),1,0,()=>{
    const wallet=hold==='wallet', w=wallet?53:/bottle/i.test(hold)?19:29;
    if(wallet||hold==='smartphone')box(-w,-36,w*2,wallet?70:97,8,wallet?'#93402d':ink,4);
    if(!wallet&&hold!=='smartphone'){p.icon(hold,0,0,85)}
    else if(wallet){box(-w+5,-31,2*w-10,60,6,null,1.5,'#f8b568');line(ink,3,0,-34,0,33)}
    else oval(-16,-21,6,6,'#5d7898');
    for(const s of [-1,1])at(s*w,3+s*4,1,s*.18,()=>{
      g.scale(-s,1);
      path('M-12 -10 Q-20 -30 -13 -32 Q-8 -34 -3 -15',skin,2.4);
      for(let i=0;i<4;i++)at(-12,-16+i*9,1,.07*(i-2),()=>{
        const len=[23,27,24,18][i]*(wallet?1.17:.9);
        box(0,-5,len,10,5,skin,1.9);
        line('#994e405c',1.1,len-9,-2,len-9,1);
      });
    });
  });
  g.restore();
}
