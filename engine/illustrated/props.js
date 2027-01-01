import {cream,ink,sun,green,palette,cos,sin,PI} from './ink.js';
export function phone(p,data,t,age,tap,skin){
  const {box,oval,text,at,line,path,fade}=p;
  const success=/confirm|complet|earned/i.test(data.title);
  const guitar=/guitar/i.test(data.lines?.[0]);
  const fee=/fees/i.test(data.title);
  const accent=success?green:fee?'#c64741':'#395498';
  at(270,435+4*sin(3*t),.935+.014*sin(age*2),.018*sin(2*t),()=>{
    path('M-206 630 L-213 188 Q-255 58 -184 -128 L-124 -2 L95 322 L28 630Z',skin,6);
    box(-181,-327,362,672,49,'#59617b',7);
    box(-177,-329,354,664,46,ink,5);
    box(-162,-313,324,630,35,cream);
    box(-47,-305,94,19,13,ink);
    for(let j=0;j<4;j++)line(ink,3,117+j*5,-286,117+j*5,-289-3*j);
    text(data.title||'',0,-239,29,accent,283);
    box(-143,-201,286,185,22,success?'#a6dfbb':fee?'#ffd28a':'#a8dde2');
    at(0,-109,1+.09*Math.sin(8*age)*Math.exp(-2*age),.07*sin(t*4),()=>{
      if(success){
        oval(0,0,68,68,sun,5);oval(0,0,53,53,null,3,'#d48130');line(green,14,-28,0,-4,22,32,-21);
      }else if(/coupler|spare|compatible part/i.test([data.title,...(data.lines||[])].join(' '))){
        p.icon('box',-35,5,119);p.icon('coupler',38,12,96);
      }else if(guitar){
        at(0,0,1,.76,()=>{
          box(-9,-92,18,104,4,'#804437',3);box(-14,-98,28,31,5,'#df8343',3);
          for(const s of [-1,1])for(let j=0;j<3;j++)oval(17*s,-92+9*j,4,4,ink);
          path('M0 -21 C-56 -18 -20 7 -41 28 C-96 115 96 115 41 28 C20 7 56 -18 0 -21Z','#e27c31',4);
          oval(0,27,19,19,ink,4,cream);line(ink,7,-17,59,17,59);
          for(let i=-1;i<2;i++)line(cream,1.5,i*4,-78,i*4,58);
        });
       }else if(/cooking/i.test(data.lines?.[0])){
        box(-88,-30,176,79,14,ink);box(-61,-48,122,110,29,'#ea5945',5);
        oval(0,-46,62,17,sun,4);oval(0,-48,48,10,'#d34336');
        for(let j=-1;j<2;j++)line(cream,6,27*j,-66,27*j+4*sin(5*t+j),-80);
        at(24,16,1,-.15,()=>{box(-4,-12,88,64,8,'#f9d799',4);oval(38,20,24,24,ink);oval(38,20,15,15,green);oval(43,14,5,5,cream)});
      }else if(/python|coding/i.test(data.lines?.[0])){
        box(-87,-54,174,114,12,ink);text('</>',0,0,52,sun);box(-103,54,206,14,5,'#697891',3);
      }else{
        for(const s of [-1,1]){
          box(s<0?-89:0,-51,89,111,10,cream,4);
          for(let j=0;j<5;j++)line(accent,4,s*18,-26+j*15,s*68,-26+j*15);
        }
      }
      for(let i=0;i<6;i++){
        const x=(i%2?1:-1)*(94+14*cos(i)),y=(i%3-1)*52;
        at(x,y,1+.3*sin(7*t+i),i+t,()=>{line(cream,4,-7,0,7,0);line(cream,4,0,-7,0,7)});
      }
    });
    (data.lines||[]).slice(0,5).forEach((s,i)=>{
      const y=27+51*i;
      if(fee&&i===1)box(-116,y-19,232,50,12,'#ffdbbd');
      text(s,0,y+6,fee&&i===1?35:i===0?29:24,i===1?accent:ink,283);
    });
    if(data.button){box(-131,199,262,64,32,accent,3);text(data.button,0,229,26,cream,235)}
    line(ink,6,-49,298,49,298);
    path('M171 10 Q219 -4 214 81 Q215 203 171 225Z',skin,4);
    for(let i=0;i<4;i++){
      const y=11+i*42;
      box(151,y,62-i*3,43,21,skin,4);
      box(157,y+10,22,22,9,'#ffca9d');
    }
    box(-207,31,60,151,28,skin,4);box(-195,41,34,45,13,"#ffca9d");
    const hit=Math.exp(-19*(tap-.04)**2);
    if(hit>.005){
      if(tap<0)oval(9,227,32-52*tap,32-52*tap,null,6,'#ffffffbb');
      at(258-240*hit,431-203*hit,1,-.54,()=>{
        box(-21,-18,43,196,21,skin,4);box(-13,-10,27,33,12,'#ffca9d');
        box(-28,107,146,214,43,skin,4);
      });
    }
  });
}
export function desk(p,t,laptop=true){
  const {box,line,text,oval,at}=p;
  box(-50,695,640,286,0,'#bb5940',5);box(-50,695,640,33,0,'#ffa653',4);
  if(laptop)at(270,667,1,0,()=>{
    box(-112,-94,224,133,10,'#52618a',5);
    box(-103,-84,206,106,4,ink);
    text('</>',0,-34,41,'#8ad8ba');
    box(-128,36,256,12,4,'#b1c0c8',4);
  });
  for(let i=0;i<3;i++)box(10+i*5,684-i*20,117,20,4,palette[i],3);
  oval(486,661,30,24,null,9,cream);box(417,628,64,77,14,cream,3);
  for(let j=0;j<3;j++)line('#fff4cc88',4,434+j*14,609,431+j*14+4*sin(t*4),586);
  at(145,813,1,-.17,()=>{box(-83,-56,166,112,6,cream,3);for(let i=0;i<6;i++)line('#aac6c7',2,-67,-39+i*14,67,-39+i*14);line(ink,8,23,27,92,48)});
}
