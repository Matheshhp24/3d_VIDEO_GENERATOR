import {ink,cream,sun,green,rnd,sin,cos,palette} from './ink.js';
import {locations} from './catalog.js';
const walls={
  lab:['#bde0df','microscope','test_tube','stethoscope'], kitchen:['#f4c294','bread','coffee','pineapple'],
  office:['#8ba5cb','computer','books','potted_plant'],market:['#ffd082','apple','pineapple','bread'],
  books:['#b08069','books','books','books'],garage:['#7897a2','gear','wrench','gear'],home:['#e6a4a0','teddy_bear','books','potted_plant']
};
export function setting(p,t,name,tree){
  const {box,oval,line,at,path,fade,icon,text}=p, theme=locations[name];
  if(!theme)return null;
  const room=walls[theme];
  if(room){
    const [wall,...items]=room;
    box(-70,-80,700,850,0,fade(0,720,wall,cream));
    box(-70,717,700,340,0,'#af6654');
    for(let i=0;i<9;i++)line('#623e5344',3,i*92-88,720,i*174-365,1030);
    box(270,106,286,442,10,fade(110,400,'#6fcedd','#ffe39a'),14,ink);
    oval(435,210,61,61,cream);
    for(let i=0;i<8;i++)box(278+35*i,520,35,-80-rnd(i)*145,0,'#548498');
    for(let i=0;i<3;i++)line(ink,7,273+94*i,108,273+94*i,543);
    line(ink,7,271,276,554,276);
    box(-50,115,287,465,9,'#75464c',7);
    for(let j=0;j<4;j++){
      for(let i=0;i<3;i++)icon(items[(j+i)%3],30+i*78,181+j*111,64);
      box(-50,219+j*111,287,14,2,'#eba869');
    }
    for(const x of [85,407]){
      line(ink,5,x,-52,x,82);
      oval(x,99,26,26,cream);box(x-47,64,94,38,14,ink);
    }
    box(-55,589,665,136,5,wall,5);
    box(-55,568,665,34,5,cream,5);
    for(let i=0;i<4;i++)box(12+i*135,619,113,89,5,null,3,ink);
    icon(items[0],455,516,102);
    return false;
  }
  const space=theme==='stars', sand=theme==='sand', water=['lake','coast'].includes(theme), cold=theme==='alpine';
  if(space){
    box(-80,-80,720,1150,0,fade(0,960,'#161237','#7147a1'));
    for(let i=0;i<145;i++)oval(640*rnd(i)-50,800*rnd(i+339),1.7+sin(t+i),2,cream);
    icon('earth_asia',366,209,178);icon('satellite',100+32*sin(t),255,84);
    oval(270,1020,620,393,'#9590b6');
    for(let i=0;i<12;i++)oval(rnd(i)*530,680+rnd(i+152)*280,38,9,'#68648d');
    return false;
  }
  box(-75,288,714,452,0,fade(288,450,'#ffe2b3','#e99f86'));
  for(let i=-1;i<5;i++)at(i*165,560,1,0,()=>{
    path('M-220 0 L0 -285 L220 0Z',sand?'#e28a5e':cold?'#6684a0':'#609985');
    path('M0 -285 L220 0 L-37 0Z','#40295530');
    if(!sand)path('M-71 -193 L0 -285 L71 -193 L25 -216 L5 -197 L-9 -222Z',cream);
  });
  box(-80,520,710,535,0,fade(520,430,water?'#21babc':sand?'#f2b457':cold?'#bee7fa':'#6aba62',cream));
  if(water){
    for(let i=0;i<34;i++)line('#fff8ceaa',3,610*rnd(i)-50+6*sin(i+t),546+5*i,610*rnd(i)+8,546+5*i);
    icon('sailboat',300+98*sin(t*.36),509+6*sin(t*2),110);
    path('M-80 679 Q160 762 600 651 L640 1050 H-80Z',theme==='lake'?'#9cc969':'#ffdaa0',10,cream);
    for(const x of [20,520])icon('palm_tree',x,513,340);
    icon('crab',76+33*sin(t*2),817,64);
  }else if(theme==='city'){
    for(let i=-1;i<7;i++){
      const y=129+224*rnd(i);
      box(i*97,y,93,600-y,3,palette[(i+4)%8],3);
      for(let j=0;j<8;j++)for(let k=0;k<3;k++)if(y+42*j<555)box(i*97+8+k*27,y+42*j+9,20,29,2,j%3?cream:'#86cde2');
    }
    box(-80,594,710,450,0,'#49516a');
    for(let i=0;i<6;i++)box(i*112,710,61,10,1,cream);
    icon('bus',640-(t*72)%800,570,193);icon('car',710-(t*131)%840,682,139);
    return false;
  }else if(sand){
    for(let i=0;i<3;i++)oval(80+i*219,725,270,137+i*46,['#edab60','#f7bc71','#ffcc82'][i]);
    icon('camel',212+60*sin(t*.4),513,134);icon('cactus',45,628,260);icon('cactus',490,649,150);
  }else{
    for(let i=0;i<10;i++)tree(p,i*74-75,603,(theme==='woods'?.87:.34)+.31*rnd(i),t);
    if(theme==='farm'){icon('tractor',370-130*sin(t*.34),566,143);icon('cow',82,617,112);icon('sheep',482,660,74)}
    if(cold){icon('snowman',46,650,157);for(let i=0;i<97;i++)oval(543*rnd(i),((rnd(i+44)*907+t*47)%960),4,4,cream)}
    if(theme==='woods')for(let i=0;i<6;i++)icon('butterfly',270+230*cos(i+t*.71),302+158*sin(t*1.5+i),32);
  }
  return !cold&&!sand;
}
