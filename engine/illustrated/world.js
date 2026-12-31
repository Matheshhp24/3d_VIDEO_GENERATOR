import {setting} from './sets.js';
import {ink,cream,sun,palette,rnd,sin,cos,PI,green} from './ink.js';
import {person} from './people.js';

function tree(p,x,y,k,t){
  const {oval,line,at}=p;
  at(x,y,k,.012*sin(t+x),()=>{
    line('#643747',31,0,0,0,-195,-31,-245);
    line('#b16542',11,-5,0,-6,-185,-29,-238);
    for(const s of [-1,1])line('#643747',13,0,-115,58*s,-172,74*s,-223);
    for(let i=0;i<43;i++){
      const a=i*2.4,r=98*Math.sqrt(rnd(i+x));
      const u=cos(a)*r*1.25,v=sin(a)*r-246;
      oval(u,v,53,45,v<-270?'#72aa5b':'#267261');
    }
    for(let i=0;i<140;i++){
      const a=i*2.4,r=133*Math.sqrt(rnd(i+x));
      const u=cos(a)*r*1.18,v=sin(a)*r-262;
      oval(u+3*sin(t*2+i),v,4+rnd(i)*12,5,['#a2c954','#efda65','#5da451','#2b8863'][i%4],0,null,a+.2*sin(t*3+i));
    }
  });
}
function plant(p,x,y,k,t){
  const {at,oval,box,line}=p;
  at(x,y,k,0,()=>{
    for(let i=-4;i<=4;i++){
      const a=i*.32+sin(t*2+i)*.04;
      line(green,3,0,0,58*sin(a),-70*cos(a));
      oval(58*sin(a),-70*cos(a),12,33,i%2?green:'#7eac4b',0,null,a);
    }
    box(-32,-10,64,57,12,'#d85e3d',3);box(-37,-13,74,14,5,'#ffab5b',3);
  });
}
export function scenery(p,t,place,seed){
  const {g,at,box,line,oval,path,text,fade}=p;
  box(-90,-60,720,1100,0,fade(0,510,'#64c8d8','#ffe6a6'));
  oval(363,194,86,86,'#fff2bc');
  for(let i=0;i<6;i++){
    const x=(i*153+t*4)%860-150,y=98+rnd(i)*191;
    for(let j=-2;j<=2;j++)oval(x+26*j,y,38,33-9*Math.abs(j),'#fff7df');
  }
  for(let i=0;i<6;i++){
    at((t*38+i*43)%850-140,183+38*sin(t*.6+i),.62+rnd(i)*.5,0,()=>{
      const h=-7*sin(6*t+i);line('#534058',2,-10,h,0,3,10,h);
    });
  }
  const custom=setting(p,t,place,tree);
  if(custom!==null)return custom;
  for(let i=0;i<19;i++)box(i*43-90,302+rnd(i)*103,49,298,0,'#81b5ad');
  const outdoors=!/hostel|apartment|classroom|room|office|kitchen|shop|cafe|house|interior/.test(place);
  if(outdoors){
    box(-70,347,680,333,0,'#c1714e');
    for(let j=0;j<3;j++){
      box(-70,339+j*94,680,14,1,'#ffcf84',2,'#9b533e');
      for(let i=0;i<9;i++){
        const x=-55+i*79,y=365+j*94;
        box(x,y,48,63,6,'#ffda98');box(x+5,y+5,38,58,4,'#416378');
        line('#fbca86',3,x+24,y+4,x+24,y+62);
        line('#fbca86',3,x+3,y+31,x+44,y+31);
      }
    }
    box(153,334,234,319,0,'#f9b768');
    path('M122 336 L270 255 L418 336Z','#ffda92',5,'#994734');
    oval(270,304,20,20,cream,4,'#9d513e');line(ink,2,270,292,270,304,279,309);
    box(131,342,278,48,4,'#284357',4,'#ffe199');
    text(/campus/.test(place)?'COLLEGE':'CENTRAL',270,367,24,cream);
    box(193,413,154,221,70,'#60384a');
    for(let i=0;i<4;i++)box(153+72*i,396,17,248,4,'#ffdf9e');
    box(-80,619,700,420,0,fade(620,350,'#ffd891','#ee9661'));
    for(let i=0;i<7;i++)line('#da875d',2,-100+i*125,620,-505+i*253,1030);
    for(let i=0;i<8;i++)line('#cf81514d',3,-80,635+i*i*8,620,635+i*i*8);
    for(let i=0;i<8;i++)tree(p,i<4?i*38-82:426+i*28,620,.48+i%3*.13,t);
    tree(p,9,682,1.36,t);tree(p,546,664,1.14,t);
    for(const x of [89,459]){
      line(ink,7,x,664,x,445);oval(x,436,14,20,cream,4);
      box(x-18,412,36,8,4,ink);
      for(let j=0;j<3;j++)box(x-71,605+j*17,142,13,3,'#b05d3e',2);
      for(const s of [-1,1])line(ink,6,x+54*s,640,x+54*s,669);
    }
    for(let i=0;i<10;i++){
      const s=i%3===1?-1:1, u=(i*153+t*(19+4*(i%4)))%760-110;
      at(s===1?u:540-u,550+i*8,.26+i*.014,0,()=>person(p,t+i,seed+i,{walk:true,dir:s}));
    }
    at(52,718,.85,0,()=>{
      for(const x of [0,103]){oval(x,0,35,35,null,6);for(let i=0;i<9;i++)line('#764354',1,x,0,x+34*cos(i*.7),34*sin(i*.7))}
      line('#de493f',7,0,0,34,-48,90,-48,50,0,0,0);line(ink,5,50,0,29,-63,16,-63);line(ink,5,103,0,84,-70,99,-70);
    });
  }else{
    tree(p,395,629,.91,t);
    box(-60,-60,720,202,0,'#eb986b');
    box(-60,515,720,352,0,'#ffce91');
    box(-60,127,360,396,0,'#ffe0a9');
    for(const x of [293,435,572])box(x,120,14,421,0,'#934942');
    for(const y of [118,317,508])box(284,y,319,17,3,'#934942');
    box(-70,760,700,265,0,fade(766,194,'#ac5942','#efae75'));
    for(let i=0;i<9;i++)line('#864746',2,i*89-85,762,i*140-210,1020);
    if(place.includes('classroom')){
      box(-60,162,332,298,7,'#235256',12,'#994936');
      text('</>',105,239,58,'#ffd474');
      for(let i=0;i<6;i++)line(i%2?cream:'#78d4be',6,20+i%3*16,306+19*i,129+89*rnd(i),306+19*i);
    }else{
      box(-20,193,263,342,6,'#8b4241',6,'#5a3542');
      for(let i=0;i<3;i++){
        for(let j=0;j<11;j++){
          const h=45+42*rnd(i*11+j),x=3+j*20,y=295+i*105;
          box(x,y-h,17,h,2,palette[(j+i)%8]);line(cream,2,x+3,y-10,x+13,y-10);
        }
        box(-18,295+i*105,258,11,2,'#e68c55');
      }
    }
    oval(205,92,47,47,cream,6,'#943d39');line(ink,4,205,63,205,92,223,101);
    box(-31,605,622,31,5,'#b4543f',4);
    for(const x of [21,509])box(x,635,23,143,3,'#68303d');
    plant(p,456,556,.94,t);plant(p,66,736,1.72,t);
    for(let i=0;i<3;i++)box(3+i*9,579-i*22,131,22,4,palette[i],3);
    box(368,547,45,57,9,'#ffecb9',3);
    for(let j=0;j<5;j++)line(palette[j],6,377+j*6,548,358+j*14,510-j*4);
    path('M290 140 L448 140 L142 760 L-61 760Z','#fff3b723');
  }
  return outdoors;
}
export function garden(p,t){
  const {oval,line,at}=p;
  for(let i=0;i<98;i++){
    const x=rnd(i)*660-60,y=946-Math.abs(x-270)*.39+80*rnd(i+82);
    oval(x,y,33,68,i%2?'#105955':'#17464a',0,null,sin(i)+.07*sin(3*t+i));
    if(i%3===0)at(x,y-38+5*sin(t*2+i),.64+rnd(i),i,()=>{
      for(let j=0;j<5;j++)oval(8*cos(j*1.257),8*sin(j*1.257),6,6,i%2?'#ff7755':cream);
      oval(0,0,4,4,sun);
    });
  }
  for(let j=0;j<14;j++)oval((j*137+t*26)%680-70,(j*81+t*49)%1020-40,7,3,j%2?'#ffbd45':'#eb9253',0,null,t*2+j);
}
