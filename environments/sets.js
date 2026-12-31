import { BUILDERS } from '../props/props.js';
// Reusable places. Each preset is data (anchors, camera bounds, walking and driving lines) plus a build function.
// build(ctx) gets { kit, mat, options, lamps, sway, doors }. Coordinates: camera side is +z, ground is y = 0.
// anchors: [x, z, facingDegrees, height] - facing 0 looks at the default camera (+z).

const signs = (o, defaults) => defaults.map((d, i) => o.signs?.[i] ?? d);

// ---------- streets ----------
function road(kit, mat, { wide = 5, length = 44, markings = true } = {}) {
  const r = kit.floor(kit.root, wide, length, mat.asphalt(2, length / 3), -length / 2 + 12);
  r.position.y = -.045;
  if (markings) for (let i = 0; i < 22; i++) kit.box(kit.root, .09, .006, 1.1, mat.pbr('#d9cfa6', { roughness: .9 }), [0, .009, 10 - i * 2.1], .001);
}
function villageStreet({ kit, mat, options, lamps, sway }) {
  const g = kit.root, s = signs(options, ['ANNAI STORES', 'TEA STALL']);
  kit.floor(g, 50, 50, mat.earth(25, 25, '#e6c9a8'), -10); kit.floor(g, 3.6, 44, mat.earth(2, 24, '#fff2d8'), -10).position.y = -.046;
  const colors = ['#e9c98d', '#8fc0b4', '#dfa08a', '#cfd7e0', '#e8ddb6', '#b9a7d6'];
  for (let i = 0; i < 6; i++) for (const side of [-1, 1]) {
    const k = i * 2 + (side > 0 ? 1 : 0), z = 2.5 - i * 4.4 - (side > 0 ? 1.1 : 0);
    const shop = i === 1;
    const house = kit.building(g, [side * 4.3, 0, z], { ry: -side * Math.PI / 2, w: 3.4, h: 2.7, d: 2.6, color: colors[k % 6], roof: shop ? 'flat' : 'tile', shop, sign: shop ? s[side > 0 ? 1 : 0] : null, lamps });
    const pipe = mat.metal('#776854',.72);
    kit.cyl(house,.032,.032,2.54,pipe,[1.53,1.36,.09],10);
    for (const y of [.31,1.9]) kit.cyl(house,.045,.045,.042,mat.iron(),[1.53,y,.09],10);
    if (!shop) {
      if (k%3===0) kit.place('rollershutter_window_01',kit.group(house,[-1.06,.91,.08]),1.02,'x','rollershutter_window_01');
      else kit.windowUnit(house,[-1.06,1.39,.05],.72,.92);
      kit.box(house,.98,.075,.39,mat.concrete(),[-1.06,1.99,.14],.012);
      if (i===2 || i===4) {
        kit.place('rollershutter_door',kit.group(house,[1.025,0,.115]),2.2,'y','rollershutter_door');
      } else {
        kit.box(house,.27,.33,.105,mat.metal('#76817b',.55),[1.11,1.48,.09]);
        kit.box(house,.19,.095,.019,mat.darkGlass(),[1.11,1.53,.151]);
        kit.rod(house,[1.11,1.62,.08],[1.11,2.57,.08],.012,mat.rubber());
      }
    } else {
      for (const x of [-1.39,1.39]) kit.rod(house,[x,.02,.71],[x,2.12,.71],.024,pipe);
      kit.rod(house,[-1.43,2.08,.71],[1.43,2.08,.71],.022,pipe);
    }
    kit.box(g, .9, .22, 2.2, mat.concrete(1, 2), [side * 3.75, .08, z], .02);   // thinnai step
  }
  kit.apartments(g,[0,0,-26],{bays:4,floors:2});

  // Continue the lane behind the camera for reverse shots.
  for (const side of [-1,1]) {
    kit.building(g,[side*5.2,0,7.4],{ry:-side*Math.PI/2,w:5.1,h:3.2,d:3.2,
      color:side>0?'#c88b65':'#87b2a0',floors:side>0?2:1,lamps});
    kit.tree(g,[side*3.1,0,8.3],1.4,side+8,sway);
    kit.tree(g,[side*2.9,0,-22],1.4,side+6,sway);
    kit.palm(g,[side*5.8,0,-23],1.5,side+9,sway);
  }
  kit.apartments(g,[0,0,13.2],{ry:Math.PI,bays:3,floors:2});
  kit.compoundWall(g,[-5,11.7],[2,11.7],1.2,'#d7c4a2');
  kit.palm(g, [-6.8, 0, -3], 1.25, 1, sway); kit.palm(g, [6.6, 0, -9], 1.4, 2, sway); kit.palm(g, [-7.2, 0, -16], 1.15, 3, sway); kit.palm(g, [7, 0, 2], 1.1, 4, sway);
  kit.tree(g, [-3.1, 0, -10.5], 1.25, 5, sway); kit.tree(g, [6, 0, -20], 1.6, 6, sway); kit.tree(g, [-9, 0, -24], 2, 8, sway);
  kit.utilityPole(g, [2.35, 0, -4]); kit.utilityPole(g, [2.35, 0, -13]);
  kit.compoundWall(g,[-10,10.9],[-3.9,10.9],1.7,'#bfa784');
  kit.compoundWall(g,[3.9,10.9],[10,10.9],1.7,'#bfa784');
  kit.compoundWall(g, [-9, -7], [-9, -20]);
  for (let i = 0; i < 16; i++) kit.bush(g, [(i % 2 ? 1 : -1) * (2.25 + kit.rnd(i) * .5), -.12, 3 - i * 1.55], .35 + kit.rnd(i + 3) * .3, i);
  // Small-scale verge detail uses instancing to keep the draw count low.
  for (const side of [-1,1]) {
    kit.grass(g,side*2.76,side*3.19,-22,4,1120,.145,'#777239',31+side,sway);
    const stones=new kit.THREE.InstancedMesh(new kit.THREE.IcosahedronGeometry(1,0),mat.pbr('#ac8961',{roughness:1}),460);
    const pose=new kit.THREE.Object3D();
    for (let j=0;j<stones.count;j++) {
      const seed=j*7+side*19, r=.006+.029*kit.rnd(seed);
      pose.position.set(side*(1.51+1.49*kit.rnd(seed+1)),.002,4-26*kit.rnd(seed+2));
      pose.scale.set(r,r*.42,r*.73);
      pose.rotation.y=kit.rnd(seed+3)*6.28;
      pose.updateMatrix(); stones.setMatrixAt(j,pose.matrix);
      stones.setColorAt(j,new kit.THREE.Color().setScalar(.4+kit.rnd(seed+4)*.85));
    }
    stones.receiveShadow=true; g.add(stones);
  }
  kit.bench(g, [-2.75, 0, -.6], Math.PI / 2);
}
function urbanStreet({ kit, mat, options, lamps, sway }) {
  const g = kit.root, s = signs(options, ['CITY MEDICALS', 'MOBILE HUB', 'SRI BAKERY', 'XEROX CENTRE']);
  kit.floor(g, 60, 60, mat.concrete(24, 24, '#a8a296'), -14); road(kit, mat, { wide: 6.4, length: 52 });
  for (let row = 0; row < 2; row++) {
    for (let i = -3; i <= 3; i++) {
      kit.building(g, [i * 4.8 + row * 2, 0, 14 + row * 5], { ry: Math.PI, w: 4.75, d: 3, h: 2.85, floors: 2 + Math.floor(kit.rnd(i + 12 * row) * 3), color: ['#c29f7a','#a9b5ab','#c3ad92'][Math.abs(i) % 3], lamps });
    }
  }
  for (const side of [-1, 1]) {
    kit.tree(g, [side * 4, 0, 8], 1.35, side + 4, sway);
    kit.building(g, [side * 5.6, 0, 8], { ry: -side * Math.PI / 2, w: 5, d: 3, floors: 3, color: '#c4ac88', lamps });
    kit.utilityPole(g, [side * 3.85, 0, 1]);
  }
  for (const x of [-4.1, 4.1]) { kit.box(g, 1.6, .14, 48, mat.terracotta(1, 30, '#c2b4a4'), [x, .03, -12], .004).userData.ground = true; }
  const colors = ['#d8c3a0', '#a9bfb4', '#d9a793', '#c9c2dd', '#e6d9b8', '#9fb6cc'];
  for (let i = 0; i < 7; i++) for (const side of [-1, 1]) {
    const k = i * 2 + (side > 0 ? 1 : 0);
    kit.building(g, [side * 5.6, 0, 3 - i * 4.7], { ry: -side * Math.PI / 2, w: 4.4, h: 2.9, d: 3, color: colors[(k + i) % 6], floors: 1 + Math.floor(kit.rnd(k) * 3), shop: i < 4, sign: i < 4 ? s[k % s.length] : null, lamps });
  }
  for (let i=0;i<3;i++) kit.apartments(g,[(i-1)*9,0,-34],{bays:3,floors:3+i});
  for (const x of [-3.5, 3.5]) for (let i = 0; i < 4; i++) kit.lampPost(g, [x, 0, 2 - i * 8], lamps, Math.sign(x));
  kit.tree(g, [-4.4, 0, -3.4], .9, 3, sway); kit.tree(g, [4.5, 0, -12.6], 1.1, 7, sway);
  kit.utilityPole(g, [-4.75, 0, -8]); kit.utilityPole(g, [4.75, 0, -17]);
}
function busStand({ kit, mat, options, lamps, sway }) {
  const g = kit.root, s = signs(options, ['BUS STAND', 'PLATFORM 1']);
  kit.floor(g, 40, 40, mat.concrete(16, 16), -8);
  kit.floor(g, 7, 40, mat.asphalt(3, 14), -8, 6.5).position.y = -.04;
  for (const z of [-5, -1.6]) for (const x of [-3.2, 1.6]) kit.box(g, .14, 2.9, .14, mat.metal('#8a9097', .5), [x, 1.45, z]);
  kit.box(g, 5.4, .12, 4, mat.metal('#3f6b77', .55), [-.8, 2.95, -3.3], .02).rotation.z = .02;
  kit.sign(g, 3.4, .5, [-.8, 2.6, -1.5], s[0], '#1d3f6e'); kit.sign(g, 1.3, .3, [-.8, 2.05, -4.9], s[1], '#7a1f16');
  for (const x of [-2.3, -.6, 1.1]) kit.bench(g, [x, 0, -4.4]);
  kit.railing(g, [2.8, -12], [2.8, 2], 1);
  for (let i = 0; i < 4; i++) kit.building(g, [-12 + i * 5.4, 0, -12], { w: 5, h: 2.8, color: ['#d8c3a0', '#a9bfb4', '#d9a793', '#e6d9b8'][i], shop: true, sign: ['TIFFIN', 'JUICE', 'BOOKS', 'SWEETS'][i], lamps });
  kit.tree(g, [-6, 0, -2], 1.4, 2, sway); kit.tree(g, [12, 0, -10], 1.6, 9, sway); kit.lampPost(g, [2.5, 0, -7], lamps, -1);
}
function railwaySide({ kit, mat, lamps, sway }) {
  const g = kit.root;
  kit.floor(g, 60, 60, mat.earth(20, 20, '#a9825c'), -14);
  const ballast = kit.floor(g, 3.4, 60, mat.concrete(3, 40, '#77726a'), -14, 5.5); ballast.position.y = -.02;
  for (const x of [4.8, 6.2]) { kit.box(g, .07, .12, 60, mat.metal('#8c8178', .35), [x, .11, -14]); }
  for (let i = 0; i < 80; i++) kit.box(g, 2.3, .08, .24, mat.wood(1, 1, '#6d5642'), [5.5, .05, 14 - i * .7]);
  for (let i = 0; i < 6; i++) { const z = 6 - i * 9; kit.rod(g, [7.6, 0, z], [7.6, 5.4, z], .07, mat.iron()); kit.rod(g, [7.6, 5.2, z], [4.9, 5.2, z], .035, mat.iron()); }
  kit.rod(g, [5.5, 5.05, 14], [5.5, 5.05, -44], .008, mat.iron());
  kit.compoundWall(g, [-5, 3], [-5, -26], 1.4, '#c9a78a');
  kit.grass(g, -4.8, -2.6, -24, 3, 900, .3, '#6d8a3a', 3, sway); kit.grass(g, 8, 14, -24, 3, 900, .4, '#6d8a3a', 9, sway);
  for (let i = 0; i < 5; i++) kit.tree(g, [-7.5 - (i % 2) * 2, 0, -2 - i * 5], 1.2 + kit.rnd(i) * .5, i + 2, sway);
  kit.palm(g, [10, 0, -12], 1.3, 3, sway); kit.lampPost(g, [-4.5, 0, -6], lamps, -1);
}
function agriculturalField({ kit, mat, sway }) {
  const g = kit.root;
  kit.floor(g, 90, 90, mat.earth(30, 30, '#8a6440'), -30);
  kit.box(g, 1.6, .12, 60, mat.earth(1, 30, '#b08a62'), [0, 0, -18], .04).userData.ground = true;
  for (const [x0, x1, seed] of [[-13, -1.1, 1], [1.1, 13, 7]]) kit.grass(g, x0, x1, -26, 3.5, 4200, .46, seed === 1 ? '#6f9a34' : '#8aa83a', seed, sway);
  for (const x of [-1, 1]) kit.box(g, .3, .16, 40, mat.earth(1, 20, '#7a5636'), [x, .02, -16], .05);
  for (let i = 0; i < 9; i++) kit.palm(g, [-18 + i * 4.6, 0, -28 - kit.rnd(i) * 4], 1.2 + kit.rnd(i + 2) * .5, i, sway);
  kit.building(g, [-9, 0, -18], { w: 3, h: 2.3, color: '#d9b98a', roof: 'tile' });
  kit.tree(g, [6.5, 0, -8], 1.7, 4, sway); kit.cyl(g, 1.1, 1.1, .5, mat.concrete(3, 1), [5, .25, -4], 32);
}
function constructionSite({ kit, mat, options, sway }) {
  const g = kit.root, s = signs(options, ['SAFETY FIRST']);
  kit.floor(g, 50, 50, mat.earth(18, 18, '#a67c52'), -10);
  const conc = mat.concrete(2, 2, '#b7b1a6');
  for (const x of [-4.5, -1.5, 1.5, 4.5]) for (const z of [-6, -9]) kit.box(g, .3, 6.2, .3, conc, [x, 3.1, z]);
  for (const y of [3, 6]) kit.box(g, 9.6, .22, 3.6, conc, [0, y, -7.5]);
  for (let i = 0; i < 9; i++) kit.rod(g, [-4.5 + i * 1.12, 6.2, -6], [-4.5 + i * 1.12, 7.1, -6], .012, mat.metal('#6d5347', .5));
  const brick = mat.plaster('#b9502f', .4, .4);
  for (let l = 0; l < 6; l++) for (let i = 0; i < 8 - l; i++) kit.box(g, .22, .095, .11, brick, [-3.4 + i * .232 + l * .11, .05 + l * .1, -1.8], .008);
  for (let l = 0; l < 3; l++) for (let i = 0; i < 3 - l; i++) kit.box(g, .5, .16, .34, mat.paper('#b3ac9c'), [2.6 + i * .5 + l * .25, .08 + l * .16, -2.4], .06);
  kit.cyl(g, .05, .8, .55, mat.earth(3, 2, '#d8b27c'), [3.6, .27, -.8], 40);
  for (const x of [-5.4, -4.8]) for (const z of [-4.2, -3.4]) kit.rod(g, [x, 0, z], [x, 3.6, z], .025, mat.metal('#c8871d', .5));
  for (const y of [1.2, 2.4, 3.5]) kit.box(g, .9, .06, 1, mat.wood(1, 1), [-5.1, y, -3.8]);
  kit.sign(g, 1.6, .5, [4.6, 1.5, -3.9], s[0], '#c98a10', '#1a1a1a');
  for (const x of [4, 5.2]) kit.rod(g, [x, 0, -4], [x, 1.3, -4], .03, mat.iron());
  kit.palm(g, [-9, 0, -14], 1.3, 2, sway); kit.tree(g, [10, 0, -15], 1.8, 5, sway);
  kit.compoundWall(g, [-14, -16], [14, -16], 2);
}
function collegeCampus({ kit, mat, options, lamps, sway }) {
  const g = kit.root, s = signs(options, ['ENGINEERING COLLEGE', 'LIBRARY', 'HOSTEL']);
  for (const side of [-1, 1]) {
    kit.building(g, [side * 8.4, 0, 12], { w: 11, floors: 3, ry: Math.PI, color: '#cfb996', lamps });
    kit.building(g, [side * 13, 0, 1], { w: 16, floors: 2, ry: -side * Math.PI / 2, color: '#dcc6a3', lamps });
    kit.tree(g, [side * 4, 0, 7.8], 1.6, side + 6, sway);
    kit.compoundWall(g, [side * 2.6, 10], [side * 12, 10], 1.45);
    kit.lampPost(g, [side * 2.85, 0, 9.5], lamps, side);
    kit.railing(g, [side * 2.6, 10], [0, 10], 1.8);
  }
  kit.building(g, [0, 0, 20], { w: 14, floors: 3, ry: Math.PI, color: '#9caaa1', lamps });
  kit.floor(g, 44, 40, mat.concrete(18, 16), -6);
  kit.building(g, [0, 0, -9], { w: 12, h: 3, color: '#e4dbc4', floors: 3, sign: s[0], lamps });
  kit.building(g, [-12, 0, -10], { w: 7, h: 3, color: '#d8c3a0', floors: 2, sign: s[1], lamps });
  kit.building(g, [12, 0, -10], { w: 7, h: 3, color: '#cdd6c8', floors: 2, sign: s[2], lamps });
  for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) kit.box(g, .28, 2.8, .28, mat.paint('#e4dbc4'), [x, 1.4, -7.6]);
  kit.box(g, 10, .18, 1.6, mat.concrete(6, 1), [0, 2.9, -8.2]);
  for (const x of [-7, 7]) { kit.box(g, 4.4, .08, 8, mat.pbr('#54702f', { roughness: 1 }), [x, 0, -1]); kit.grass(g, x - 2.1, x + 2.1, -4.8, 2.8, 700, .12, '#5f8a2e', x + 20, sway); }
  kit.tree(g, [-6, 0, -2], 1.35, 1, sway); kit.tree(g, [6.2, 0, -3], 1.25, 2, sway); kit.tree(g, [-8, 0, -6], 1.5, 3, sway); kit.tree(g, [8.4, 0, -6.4], 1.4, 4, sway);
  kit.bench(g, [-3.4, 0, -3]); kit.bench(g, [3.4, 0, -3]);
}

// ---------- homes ----------
function residentialHouse({ kit, mat, lamps, sway }) {
  const g = kit.root;
  kit.floor(g, 34, 34, mat.earth(12, 12, '#c09670'), -6);
  const house = kit.building(g, [0, 0, -3.4], { w: 6.4, h: 3, d: 3.5, color: '#f1dcae', roof: 'tile', trim: '#a8452f', lamps });
  kit.box(g, 6.8, .24, 1.5, mat.concrete(5, 1), [0, .1, -2.6], .02).userData.ground = true;
  for (const x of [-3, -1, 1, 3]) { kit.cyl(g, .09, .11, 2.5, mat.oak(1, 2, '#7a4a2b'), [x, 1.45, -1.95], 16); }
  const roof = kit.box(g, 7, .09, 1.9, mat.roof(4, 1), [0, 2.85, -2.45]); roof.rotation.x = .2;
  // kolam on the ground in front of the step
  const t = kit.canvasTexture(512, 512, c => { c.strokeStyle = '#fff'; c.lineWidth = 6; for (let r = 40; r < 240; r += 48) { c.beginPath(); for (let a = 0; a <= 64; a++) { const th = a / 64 * Math.PI * 2, rr = r + Math.sin(th * 8) * 20; c.lineTo(256 + Math.cos(th) * rr, 256 + Math.sin(th) * rr); } c.stroke(); } for (let x = 96; x < 420; x += 64) for (let y = 96; y < 420; y += 64) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); } });
  kit.plane(g, 1.5, 1.5, kit.own(new kit.THREE.MeshStandardMaterial({ map: t, transparent: true, opacity: .85, roughness: 1 })), [0, .012, -.9]).rotation.x = -Math.PI / 2;
  kit.compoundWall(g, [-6, -4], [-6, 4]); kit.compoundWall(g, [6, -4], [6, 4]);
  kit.palm(g, [-4.8, 0, -3], 1.15, 1, sway); kit.tree(g, [4.9, 0, -2], 1.1, 3, sway); kit.palm(g, [7.8, 0, -8], 1.4, 5, sway);
  for (const x of [-2.4, 2.4]) { kit.cyl(g, .2, .15, .34, mat.plaster('#a8452f', 1, 1), [x, .4, -1.9], 20); kit.bush(g, [x, .3, -1.9], .6, x + 9); }
  return { doors: [house] };
}
function apartment({ kit, mat, lamps, sway }) {
  const g = kit.root;
  kit.room(g, { w: 7, wall: '#e8ddc8', side: '#9fb8b2', floorMat: mat.tiles(5, 6) });
  kit.windowUnit(g, [1.7, 1.65, -2.95], 1.5, 1.2, 0, mat.glow('#cfe6ff', lamps ? .12 : .9));
  for (let i = 0; i < 12; i++) kit.box(g, .1, 1.75, .05, mat.cloth('#8a4b5e'), [.72 + (i > 5 ? 1.45 : 0) + (i % 6) * .09, 1.45, -2.86 + (i % 2) * .04], .02);
  const sofa = kit.group(g, [-1.7, 0, -2.4]), fab = mat.cloth('#3f6b77');
  kit.box(sofa, 2, .3, .85, fab, [0, .27, 0], .09); kit.box(sofa, 2, .62, .24, fab, [0, .62, -.33], .1); for (const s of [-1, 1]) kit.box(sofa, .22, .34, .85, fab, [s * 1.05, .5, 0], .09); for (const x of [-.5, .5]) kit.box(sofa, .95, .14, .6, fab, [x, .47, .06], .06);
  for (const x of [-.6, .55]) kit.box(sofa, .42, .36, .14, mat.cloth('#d9a441'), [x, .72, -.14], .07).rotation.z = x * .12;
  kit.table(g, [-1.6, 0, -1.25], { w: 1, d: .5, h: .42 });
  kit.calendar(g, [-.2, 1.9, -2.97]); kit.wallClock(g, [-1.7, 2.35, -2.97]); kit.tubeLight(g, [.2, 2.75, -2.9]); kit.ceilingFan(g, [0, 3.1, -.6], sway);
  kit.cyl(g, .22, .16, .36, mat.plastic('#b05a3c'), [3, .18, -2.4]); kit.bush(g, [3, .3, -2.4], 1, 4);
}
// ---------- work places ----------
function office({ kit, mat, options, sway }) {
  const g = kit.root, s = signs(options, ['BRIGHTLINE SYSTEMS']);
  kit.room(g, { w: 8, back: -3.6, wall: '#e7eaea', side: '#cfd8da', floorMat: mat.wood(6, 8, '#9d8a72'), skirting: '#3d4a52' });
  for (const x of [-2.7, 2.7]) { kit.plane(g, 1.9, 1.7, mat.glow('#cfe4f6', .75), [x, 1.75, -3.59]); for (let i = -2; i <= 2; i++) kit.box(g, .045, 1.8, .06, mat.metal('#3c464f'), [x + i * .475, 1.75, -3.56]); for (const y of [.88, 1.75, 2.62]) kit.box(g, 2, .045, .06, mat.metal('#3c464f'), [x, y, -3.55]); }
  kit.sign(g, 1.9, .42, [0, 2.35, -3.55], s[0], '#17384c');
  for (const x of [-2.6, 2.6]) {
    kit.table(g, [x, 0, -2.3], { w: 1.5, d: .75, h: .75, top: mat.oak(1, 1, '#c9a87e'), leg: mat.metal('#6a737b', .5) });
    kit.box(g, .56, .34, .03, mat.plastic('#15181c'), [x, 1.13, -2.45]); kit.plane(g, .52, .3, mat.glow('#4f7ea8', .55), [x, 1.13, -2.43]); kit.rod(g, [x, .76, -2.47], [x, .98, -2.47], .022, mat.iron()); kit.box(g, .4, .018, .14, mat.plastic('#23262b'), [x, .76, -2.1]);
    kit.chair(g, [x, 0, -2.95], 0, '#2c3a46');
  }
  for (const x of [-3.85, 3.85]) kit.shelves(g, [x, 0, -.9], { w: 1.6, rows: 4, ry: -Math.sign(x) * Math.PI / 2, seed: x + 9 });
  for (const x of [-1.7, 1.7]) kit.tubeLight(g, [x, 3.02, -1.5], 1.4);
  kit.wallClock(g, [0, 2.85, -3.56]); kit.cyl(g, .2, .15, .4, mat.plastic('#e8e6df'), [-1.35, .2, -3.2]); kit.bush(g, [-1.35, .35, -3.2], 1.1, 6);
}
function classroom({ kit, mat, options, sway }) {
  const g = kit.root, s = signs(options, ['INTERNAL ASSESSMENT']);
  kit.room(g, { w: 8, back: -4, wall: '#e6dfc9', side: '#bfd0c4' });
  kit.box(g, 3.6, 1.25, .05, mat.pbr('#24433a', { roughness: .9 }), [0, 1.75, -3.96], .015); for (const y of [1.1, 2.4]) kit.box(g, 3.72, .06, .07, mat.oak(2, 1), [0, y, -3.94]);
  kit.sign(g, 2.4, .32, [0, 2.75, -3.93], s[0], '#e9e2cc', '#2f4438');
  for (const x of [-3, 3]) kit.windowUnit(g, [x, 1.75, -3.96], 1.1, 1.1, 0, mat.glow('#dcecff', .7));
  for (const z of [-1.7, -2.8]) for (const x of [-2.6, -1, 1, 2.6]) { kit.table(g, [x, 0, z], { w: 1, d: .42, h: .74 }); kit.box(g, .9, .05, .3, mat.wood(1, 1), [x, .45, z - .42]); }
  for (const z of [-1.7, -2.8]) for (const x of [-2.6, -1, 1, 2.6]) {
    for (const dx of [-.36, .36]) kit.box(g, .05, .44, .27, mat.iron(), [x + dx, .22, z - .42]);
  }
  kit.table(g, [-2.6, 0, -3.35], { w: 1.2, d: .6, h: .8 });
  for (const x of [-2, 2]) kit.ceilingFan(g, [x, 3.1, -1.5], sway); kit.tubeLight(g, [0, 2.98, -3.9], 1.5);
}
function hostel({ kit, mat, sway }) {
  const g = kit.root;
  kit.room(g, { w: 6.4, wall: '#dcd8c8', side: '#8fa7a2' });
  kit.windowUnit(g, [.4, 1.75, -2.95], 1.1, 1, 0, mat.glow('#d8e8ff', .5));
  for (const x of [-2.2, 2.2]) {
    kit.box(g, 1.1, .12, 2, mat.wood(1, 2), [x, .38, -1.9], .02); for (const sx of [-.5, .5]) for (const z of [-2.85, -.95]) kit.box(g, .07, .4, .07, mat.iron(), [x + sx, .18, z]);
    kit.box(g, 1.04, .14, 1.94, mat.cloth('#d8cdb8'), [x, .5, -1.9], .05); kit.box(g, .7, .11, .42, mat.cloth('#eae6de'), [x, .62, -2.65], .05); kit.box(g, 1.06, .05, 1.1, mat.cloth(x < 0 ? '#7b3f55' : '#35607c'), [x, .585, -1.5], .02);
  }
  kit.table(g, [0, 0, -2.6], { w: 1, d: .55 }); for (let i = 0; i < 5; i++) kit.box(g, .2, .035, .27, mat.pbr(['#754d45', '#58727c', '#a59459', '#4c6654', '#8a4f6a'][i]), [-.2, .79 + i * .037, -2.6]);
  kit.shelves(g, [2.9, 1.1, -2.2], { w: 1.2, rows: 2, ry: -Math.PI / 2, seed: 4 });
  kit.calendar(g, [-1.2, 1.85, -2.97]); kit.tubeLight(g, [-.6, 2.75, -2.9]); kit.ceilingFan(g, [0, 3.1, -.8], sway);
}
function groceryShop({ kit, mat, options, sway }) {
  const g = kit.root, s = signs(options, ['SRI MURUGAN STORES', 'FRESH PROVISIONS']);
  kit.room(g, { w: 6.6, wall: '#e9d9a8', side: '#7fa89a', floorMat: mat.concrete(4, 5, '#b7ada0') });
  for (const x of [-2.1, 0, 2.1]) kit.shelves(g, [x, 0, -2.75], { w: 1.9, rows: 5, seed: x + 5 });
  for (const x of [-3.05, 3.05]) kit.shelves(g, [x, 0, -.9], { w: 1.7, rows: 4, ry: -Math.sign(x) * Math.PI / 2, seed: x + 20 });
  kit.sign(g, 3, .42, [0, 2.72, -2.72], s[0], '#8a1f16', '#ffe9a8');
  kit.wallClock(g,[-2.32,2.67,-2.79]);
  kit.calendar(g,[2.44,2.71,-2.73]);
  kit.counter(g, [-1.1, 0, -.9], { w: 1.9 });
  for (let i = 0; i < 4; i++) { kit.cyl(g, .085, .085, .24, mat.glass('#dff2f4', .3), [-1.85 + i * .22, 1.09, -.9]); kit.cyl(g, .07, .07, .13, mat.pbr(['#c98a2e', '#a8392c', '#e2c06a', '#7a4a2b'][i]), [-1.85 + i * .22, 1.04, -.9]); kit.cyl(g, .09, .09, .025, mat.plastic('#b02a20'), [-1.85 + i * .22, 1.22, -.9]); }
  for (let i = 0; i < 4; i++) { const x = 1 + i * .5; kit.cyl(g, .22, .2, .46, mat.cloth('#c2a878'), [x, .23, -1.7]); kit.ball(g, .19, mat.pbr(['#efe9d6', '#d9a62e', '#a8392c', '#8a9a5a'][i], { roughness: .95 }), [x, .45, -1.7]).scale.y = .4; }
  for (let i = 0; i < 14; i++) kit.ball(g, .045, mat.plastic(i % 3 ? '#f0c419' : '#7cb342'), [-2.6 + i * .07, 2.25 - Math.abs(Math.sin(i * .5)) * .1, -.4], 10);
  kit.tubeLight(g, [-1.4, 3, -1.3]); kit.tubeLight(g, [1.4, 3, -1.3]); kit.ceilingFan(g, [1.6, 3.1, .4], sway);
}
function teaShop({ kit, mat, options, lamps, sway }) {
  const g = kit.root, s = signs(options, ['RAJA TEA STALL', 'TEA · VADAI · BAJJI']);
  kit.floor(g, 36, 36, mat.earth(12, 12, '#b48a62'), -8); road(kit, mat, { wide: 4, markings: false }); kit.root.children.at(-1).position.x = 5.4;
  const wall = mat.paint('#2f7a6a', 2, 2);
  kit.box(g, 4.6, 2.9, .2, wall, [-.6, 1.45, -3.1]); kit.box(g, .2, 2.9, 2.2, wall, [-2.9, 1.45, -2]);
  kit.box(g, 5.2, .08, 3.2, mat.metal('#7a828a', .55), [-.6, 2.95, -1.9]).rotation.x = .06;
  for (let i = 0; i < 32; i++) kit.rod(g, [-3.2 + i * .165, 3, -3.45], [-3.2 + i * .165, 2.81, -.3], .022, mat.metal('#8d959d', .5));
  for (const x of [-2.9, 1.7]) kit.rod(g, [x, 0, -.45], [x, 2.85, -.45], .045, mat.wood(1, 2, '#6d5642'));
  kit.sign(g, 3.8, .55, [-.6, 2.55, -.38], s[0], '#8a1f16', '#ffe9a8'); kit.sign(g, 2.2, .3, [-.9, 2.05, -2.98], s[1], '#f0e2bc', '#5a2a12');
  kit.counter(g, [-1.5, 0, -1.2], { w: 1.8, front: mat.plaster('#c2432f', 1, 1), top: mat.metal('#9aa1a8', .35) });
  const boiler = mat.metal('#c9a25a', .22); kit.cyl(g, .2, .22, .48, boiler, [-2.1, 1.22, -1.2]); kit.ball(g, .2, boiler, [-2.1, 1.46, -1.2]).scale.y = .55; kit.rod(g, [-2.0, 1.1, -.98], [-1.95, 1.04, -.9], .016, boiler);
  for (let i = 0; i < 5; i++) kit.cyl(g, .034, .027, .1, mat.glass('#e8f4f6', .45), [-1.55 + i * .11, 1.02, -1.0], 14);
  kit.box(g, .55, .34, .32, mat.glass('#dff2f4', .14), [-.55, 1.14, -1.15]); for (let i = 0; i < 12; i++) kit.ball(g, .04, mat.pbr('#b5681e', { roughness: .8 }), [-.73 + (i % 4) * .12, 1.02 + Math.floor(i / 4) * .06, -1.15], 10).scale.y = .6;
  kit.shelves(g, [.5, 0, -2.8], { w: 1.7, rows: 4, seed: 12 });
  kit.bench(g, [2.7, 0, -1.6], -.35); kit.tubeLight(g, [-.9, 2.75, -2.9]);
  kit.palm(g, [-6, 0, -6], 1.3, 1, sway); kit.tree(g, [4.4, 0, -6], 1.5, 3, sway); kit.building(g, [9.4, 0, -5], { ry: -Math.PI / 2, color: '#e9c98d', roof: 'tile', lamps }); kit.building(g, [-7, 0, -10], { color: '#8fc0b4', roof: 'tile', lamps });
}
function restaurant({ kit, mat, options, sway }) {
  const g = kit.root, s = signs(options, ['ANNAPOORNA MESS']);
  kit.room(g, { w: 8, back: -3.8, wall: '#c9583a', side: '#e8cf9a', floorMat: mat.terracotta(5, 6, '#e8d8c4') });
  kit.sign(g, 3, .55, [0, 2.55, -3.73], s[0], '#3a1c10', '#ffd66b');
  kit.counter(g, [-2.4, 0, -3.1], { w: 2 });
  for (const x of [-3, -2]) { kit.cyl(g, .28, .25, .42, mat.metal(), [x, 1.18, -3.1], 36); kit.cyl(g, .29, .29, .04, mat.metal(), [x, 1.41, -3.1], 36); }
  for (const x of [-2.5, 2.5]) for (const z of [-2, -.3]) { kit.table(g, [x, 0, z], { w: .9, d: .9, top: mat.metal('#9aa3ab', .3) }); kit.chair(g, [x, 0, z - .72], 0, '#7a4a2b'); kit.chair(g, [x, 0, z + .72], Math.PI, '#7a4a2b'); kit.cyl(g, .05, .045, .15, mat.metal(), [x + .2, .84, z]); }
  for (let i = 0; i < 5; i++) { kit.rod(g, [-2 + i, 3.1, -2], [-2 + i, 2.75, -2], .006, mat.iron()); kit.ball(g, .09, mat.glow('#ffd08a', 2), [-2 + i, 2.68, -2]); }
  kit.ceilingFan(g, [1.2, 3.1, -.2], sway); kit.wallClock(g, [2.6, 2.3, -3.77]);
}
function printingShop({ kit, mat, options, sway }) {
  const g = kit.root, s = signs(options, ['CAMPUS PRINT & XEROX', 'ORDERS', 'PICKUP']);
  kit.place('potted_plant_01', kit.group(g, [-3, 0, -2.35]), 1.15);
  kit.room(g, { w: 7, wall: '#e6e2d6', side: '#4f7a72' });
  kit.sign(g, 3.6, .4, [0, 2.7, -2.96], s[0], '#1f4d40'); kit.sign(g, .9, .26, [-1.9, 2.15, -2.96], s[1], '#7a4a2b'); kit.sign(g, .9, .26, [1.9, 2.15, -2.96], s[2], '#2f5f4e');
  kit.counter(g, [0, 0, -2.55], { w: 4.6, h: .86 }); kit.counter(g, [-1.5, 0, -.9], { w: 1.8 });
  for (const [i, x] of [-1.4, .3, 1.6].entries()) {
    const machine = BUILDERS.printer({ kit, mat });
    machine.group.position.set(x, .86, -2.55);
    g.add(machine.group);
    sway.push(t => machine.animate(t + i * .73));
  }
  kit.place('classic_laptop', kit.group(g, [-.62, .86, -2.55], -.18), .43, 'x');
  for (let r = 0; r < 2; r++) { kit.box(g, 2.2, .045, .3, mat.oak(2, 1), [1.6, 1.62 + r * .42, -2.82]); for (let i = 0; i < 6; i++) kit.box(g, .26, .15, .26, mat.paper(['#d5d2c0', '#b3bec4', '#e0d8c8'][i % 3]), [.7 + i * .35, 1.72 + r * .42, -2.82], .012); }
  kit.tubeLight(g, [-1.5, 3, -1.6]); kit.tubeLight(g, [1.5, 3, -1.6]); kit.ceilingFan(g, [-1.6, 3.1, .5], sway);
}
function mechanicWorkshop({ kit, mat, options, lamps, sway }) {
  const g = kit.root, s = signs(options, ['SELVAM TWO WHEELER WORKS']);
  kit.floor(g, 36, 36, mat.earth(12, 12, '#a88258'), -8);
  kit.floor(g, 7, 5, mat.concrete(4, 3, '#8d877d'), -1).position.y = -.044;
  const wall = mat.plaster('#8a99a6', 3, 2);
  kit.box(g, 7, 3.2, .2, wall, [0, 1.6, -3.4]); for (const x of [-3.5, 3.5]) kit.box(g, .2, 3.2, 2.6, wall, [x, 1.6, -2.1]);
  kit.box(g, 7.6, .1, 3, mat.metal('#5d6770', .6), [0, 3.25, -2.2]);
  kit.sign(g, 4.6, .55, [0, 2.92, -.75], s[0], '#1d3f6e', '#ffd66b');
  kit.box(g, 2.6, 1.15, .06, mat.wood(2, 1), [-1.3, 1.85, -3.27]);
  for (let i = 0; i < 14; i++) { const x = -2.45 + i * .18; kit.rod(g, [x, 2.2 - (i % 3) * .08, -3.2], [x, 1.65 + (i % 4) * .1, -3.2], .014, mat.metal('#b8bec5', .25)); kit.ball(g, .035, mat.metal('#b8bec5', .25), [x, 1.65 + (i % 4) * .1, -3.2], 10); }
  kit.table(g, [-1.6, 0, -2.9], { w: 2.2, d: .6, h: .85, top: mat.metal('#5c646c', .55), leg: mat.iron() });
  for (let i = 0; i < 6; i++) { const t = kit.add(g, new kit.THREE.TorusGeometry(.27, .085, 12, 32), mat.rubber(), [2.6, .09 + i * .16, -2.6]); t.rotation.x = Math.PI / 2; }
  kit.cyl(g, .27, .27, .85, mat.metal('#a8452f', .55), [1.6, .43, -2.9]); kit.shelves(g, [1.1, 1.1, -3.15], { w: 1.6, rows: 3, seed: 30 });
  kit.tubeLight(g, [0, 3.1, -2.6], 1.5);
  kit.palm(g, [-6.5, 0, -5], 1.3, 2, sway); kit.tree(g, [6.5, 0, -6], 1.6, 6, sway); kit.building(g, [8, 0, -9], { color: '#e9c98d', roof: 'tile', lamps });
}
function warehouse({ kit, mat, options, sway }) {
  const g = kit.root, s = signs(options, ['DISPATCH BAY 2']);
  kit.room(g, { w: 11, h: 4.6, back: -6, front: 6, wall: '#aeb3b6', side: '#8f979c', floorMat: mat.concrete(6, 7, '#9d978c') });
  const carton = mat.pbr('#b88a54', { roughness: .9 });
  for (const x of [-3.9, -1.3, 1.3, 3.9]) {
    for (const sx of [-1.05, 1.05]) kit.box(g, .07, 3.4, .5, mat.metal('#d3661f', .5), [x + sx, 1.7, -5.3]);
    for (let r = 0; r < 4; r++) { kit.box(g, 2.2, .06, .55, mat.metal('#2f5f9e', .5), [x, .3 + r * .85, -5.3]); for (let i = 0; i < 3; i++) if (kit.rnd(x * 7 + r * 3 + i) > .2) kit.box(g, .55, .35 + kit.rnd(i + r + x) * .25, .45, carton, [x - .68 + i * .68, .54 + r * .85, -5.3], .015); }
  }
  for (let i = 0; i < 7; i++) kit.box(g, .55, .4, .45, carton, [3.6 + (i % 3) * .58 - .6, .2 + Math.floor(i / 3) * .41, -2.4], .015);
  kit.sign(g, 2.6, .45, [0, 4.1, -5.9], s[0], '#c98a10', '#111');
  kit.box(g, 2.2, .02, .09, mat.pbr('#e0b420'), [0, .006, -1.5]);
  for (const x of [-2.8, 2.8]) for (const z of [-3.5, 0]) kit.tubeLight(g, [x, 4.4, z], 1.8);
  kit.wallClock(g, [4.4, 3.4, -5.9]);
}
function hospital({ kit, mat, options, sway }) {
  const g = kit.root, s = signs(options, ['RECEPTION', 'PHARMACY']);
  kit.room(g, { w: 8, back: -3.6, wall: '#eef1ef', side: '#bcd8d2', floorMat: mat.tiles(7, 7, '#dfe4e2'), skirting: '#4f8a82' });
  kit.box(g, 8, .12, .03, mat.pbr('#4f8a82'), [0, 1.05, -3.57]);
  kit.sign(g, 1.7, .38, [-1.8, 2.45, -3.55], s[0], '#17606a'); kit.sign(g, 1.7, .38, [1.8, 2.45, -3.55], s[1], '#2f7a4a');
  kit.counter(g, [-1.8, 0, -2.6], { w: 2.1, front: mat.plastic('#dfe8e6'), top: mat.plastic('#4f8a82') });
  kit.door(g, [1.8, 0, -3.5], 0, '#c9b49a', 1.1, 2.1);
  for (let i = 0; i < 4; i++) kit.chair(g, [3.55, 0, -2 + i * .62], -Math.PI / 2, '#2f7a8a');
  for (const x of [-2, 2]) kit.tubeLight(g, [x, 3.02, -1.2], 1.5);
  kit.wallClock(g, [0, 2.6, -3.57]); kit.cyl(g, .2, .15, .4, mat.plastic('#e8e6df'), [-3.55, .2, -3.1]); kit.bush(g, [-3.55, .35, -3.1], 1.1, 14);
  const red = mat.pbr('#c22c2c'); kit.box(g, .34, .1, .02, red, [0, 2.1, -3.57]); kit.box(g, .1, .34, .02, red, [0, 2.1, -3.57]);
}

const OUT = [-7, 7, -16, 12, 7];
const IN = (w, back, h = 2.95) => [-w / 2 + .3, w / 2 - .3, back + .35, 5.8, h];
const walkAlong = x => [[[x, -15], [x, 4]], [[-x, 4], [-x, -15]]];

export function registerEnvironments(r) {
  const E = (name, build, d) => r.environment.register(name, {
    build, indoor: false, time: 'morning', ambience: null, bounds: OUT, walkPaths: walkAlong(2.6), drivePaths: [],
    ...d, anchors: { centre: [0, 0, 0], left: [-.8, 0, 35], right: [.8, 0, -35], back: [0, -1.5, 0], front: [0, 1.2, 0], ...d.anchors },
  });
  E('village-street', villageStreet, { ambience: 'villageAmbience', walkPaths: walkAlong(2.2), drivePaths: [[[-.9, -24], [-.9, 14]], [[.9, 14], [.9, -24]]], anchors: { road: [0, -2, 0], bench: [-2.65, -.6, 90, 0], shopFront: [-2.6, -2, 70], farEnd: [0, -12, 0] } });
  E('urban-street', urbanStreet, { ambience: 'traffic', walkPaths: walkAlong(3.9), drivePaths: [[[-1.6, -30], [-1.6, 16]], [[1.6, 16], [1.6, -30]]], anchors: { pavementLeft: [-3.8, 0, 60], pavementRight: [3.8, 0, -60], roadside: [-2.7, .2, 45], farEnd: [0, -14, 0] } });
  E('residential-house', residentialHouse, { time: 'morning', ambience: 'villageAmbience', walkPaths: [], anchors: { doorstep: [0, -2.3, 0, .22], yard: [0, 0, 0], gate: [0, 2.6, 180], door: [0, -3.3, 0] } });
  E('apartment', apartment, { indoor: true, time: 'indoorWarm', bounds: IN(7, -3), walkPaths: [], anchors: { sofa: [-1.7, -2.25, 0, 0], window: [1.5, -2, -15], table: [-1.6, -.7, 0] } });
  E('office', office, { indoor: true, time: 'indoorFluorescent', ambience: 'officeAmbience', bounds: IN(8, -3.6), walkPaths: [], anchors: { meetingLeft: [-.62, -.9, 70], meetingRight: [.62, -.9, -70], deskLeft: [-2.6, -2.88, 0], deskRight: [2.6, -2.88, 0], whiteboard: [0, -2.8, 0] } });
  E('college-campus', collegeCampus, { ambience: 'crowd', walkPaths: [[[-12, -4.2], [12, -4.2]], [[12, -5.4], [-12, -5.4]]], anchors: { bench: [-3.4, -3, 0], lawn: [6, 0, -30], entrance: [0, -6.8, 0] } });
  E('hostel', hostel, { indoor: true, time: 'indoorWarm', bounds: IN(6.4, -3), walkPaths: [], anchors: { bedLeft: [-1.85, -1.4, 55], bedRight: [1.85, -1.4, -55], desk: [0, -1.95, 0] } });
  E('classroom', classroom, { indoor: true, time: 'indoorFluorescent', bounds: IN(8, -4), walkPaths: [], anchors: { board: [0, -3.4, 0], deskFront: [0, -.6, 0], teacher: [1.6, -3.2, -20] } });
  E('grocery-shop', groceryShop, { indoor: true, time: 'indoorWarm', ambience: 'shopAmbience', bounds: IN(6.6, -3), walkPaths: [], anchors: { counter: [-1.1, -1.55, 0], customer: [-.5, .1, 185], aisle: [.9, -.6, -20] } });
  E('tea-shop', teaShop, { ambience: 'villageAmbience', walkPaths: [[[3.6, -15], [3.6, 5]]], drivePaths: [[[6.3, -24], [6.3, 14]]], bounds: [-2.6, 6, -10, 12, 7], anchors: { counter: [-1.45, -1.85, 0], customer: [-.6, -.35, -122], bench: [2.7, -1.5, -20], roadside: [2, .6, -30] } });
  E('restaurant', restaurant, { indoor: true, time: 'indoorWarm', ambience: 'crowd', bounds: IN(8, -3.8), walkPaths: [], anchors: { counter: [-1.1, -2.6, 20], tableLeft: [-2.5, -1.02, 0], tableRight: [2.5, -1.02, 0] } });
  E('printing-shop', printingShop, { indoor: true, time: 'indoorFluorescent', ambience: 'shopAmbience', bounds: IN(7, -3), walkPaths: [], anchors: { counter: [-1.5, -1.55, 0], customer: [-1, .05, 190], printers: [.8, -1.9, 0] } });
  E('mechanic-workshop', mechanicWorkshop, { ambience: 'shopAmbience', walkPaths: [], drivePaths: [[[-20, 6], [20, 6]]], bounds: [-3.2, 6, -2.8, 12, 6], anchors: { bikeSpot: [.9, -.8, 90], bench: [-1.6, -2.3, 0], entrance: [0, 1, 0] } });
  E('warehouse', warehouse, { indoor: true, time: 'indoorFluorescent', bounds: IN(11, -6, 4.3), walkPaths: [[[-4.5, -3.8], [4.5, -3.8]]], anchors: { bay: [0, -2, 0], racks: [-2.6, -4.4, 0], cartons: [3, -1.6, -20] } });
  E('construction-site', constructionSite, { time: 'midday', ambience: 'traffic', walkPaths: [[[-9, -4.6], [9, -4.6]]], anchors: { bricks: [-2.6, -1.1, 20], mixer: [3, -.2, -40], sign: [3.8, -3, 0] } });
  E('bus-stand', busStand, { ambience: 'traffic', walkPaths: [[[-9, -7], [2, -7]]], drivePaths: [[[5.2, -26], [5.2, 16]]], bounds: [-7, 4, -10, 12, 6], anchors: { waiting: [-.6, -2.4, 30], bench: [-.6, -4.2, 0], kerb: [2.2, -1, 80] } });
  E('hospital', hospital, { indoor: true, time: 'indoorFluorescent', bounds: IN(8, -3.6), walkPaths: [], anchors: { reception: [-1.8, -1.9, 0], door: [1.8, -2.8, 0], waiting: [2.8, -1.4, -70] } });
  E('railway-side', railwaySide, { ambience: 'wind', walkPaths: walkAlong(2.4), drivePaths: [[[5.5, -50], [5.5, 20]]], bounds: [-4.6, 3.6, -16, 12, 7], anchors: { trackside: [2.6, 0, -40], wall: [-3.8, -2, 60] } });
  E('agricultural-field', agriculturalField, { time: 'goldenHour', ambience: 'villageAmbience', walkPaths: [[[0, -20], [0, 3]]], anchors: { path: [0, -1, 0], bund: [-.5, 0, 20], well: [3.6, -3.4, -45] } });
}
