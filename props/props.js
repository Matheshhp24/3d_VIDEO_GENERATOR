// Code-built props at real-world scale. build(ctx, options) -> { group, animate?(t, travelled), screen?(data) }.
// Origin = centre of the base, +z = front. Vehicles drive towards +z.

function phoneBuild({ kit, mat }, o) {
  const g = new kit.THREE.Group(), body = kit.group(g, [0, .081, 0]);
  kit.box(body, .076, .16, .009, mat.pbr(o.color || '#15171b', { metalness: .6, roughness: .3 }), [0, 0, 0], .004);
  const edge = mat.metal('#6c7278', .27), inset = mat.pbr('#101217', { roughness: .48 });
  const shell = mat.pbr(o.color || '#31373d', { metalness: .22, roughness: .44, clearcoat: .31 });
  kit.box(body, .0735, .157, .001, shell, [0, 0, -.0043], .00045);
  kit.box(body, .072, .153, .00055, inset, [0, 0, .0044], .00022);
  kit.box(body, .014, .00075, .0005, edge, [0, .076, .00455], .0002);
  for (const [x,y,h] of [[.038,.019,.015],[-.038,.027,.023]]) {
    kit.box(body, .0012, h, .0032, edge, [x,y,0], .00045);
  }
  kit.box(body, .011, .001, .0034, inset, [0, -.0798, 0], .0004);
  for (const side of [-1,1]) for (let i = 0; i < 5; i++) {
    kit.cyl(body, .00061, .00061, .0005, inset, [side * (.012 + .00245 * i), -.0799, 0], 10);
  }
  // Raised lens surrounds and concentric glass elements on the back.
  kit.box(body, .028, .037, .0027, shell, [.019, .056, -.0054], .0012);
  const lens = mat.pbr('#0f1e2a', { roughness: .07, clearcoat: 1, metalness: .48 });
  for (const y of [.048, .064]) {
    for (const [radius, z, surface] of [[.007,-.007,edge],[.0062,-.0076,inset],[.0045,-.008,lens],[.002,-.0085,mat.darkGlass()]]) {
      kit.cyl(body, radius, radius, .0007, surface, [.023,y,z], 32).rotation.x = Math.PI / 2;
    }
  }
  kit.cyl(body,.0024,.0024,.00065,mat.pbr('#e9daba'),[.012,.064,-.0069]).rotation.x = Math.PI / 2;
  let pressed = false;
  const tex = kit.canvasTexture(540, 1140, (c, w, h, d = {}) => {
    const rr = (x, y, ww, hh, r, fill) => { c.beginPath(); c.roundRect(x, y, ww, hh, r); c.fillStyle = fill; c.fill(); };
    rr(0, 0, w, h, 50, '#f4f6fa'); c.fillStyle = d.accent || '#2457c5'; c.fillRect(0, 0, w, 190);
    kit.fitText(c, d.title || '', w / 2, 118, 52, '#fff', 480);
    (d.lines || []).slice(0, 6).forEach((s, i) => { rr(32, 225 + i * 128, 476, 108, 26, '#fff'); kit.fitText(c, s, w / 2, 280 + i * 128, 40, '#1c222b', 440, 600); });
    if (d.value) kit.fitText(c, d.value, w / 2, 870, 110, d.accent || '#2457c5', 480);
    if (d.button) { rr(46, 970, 448, 104, 30, d.accent || '#138a63'); kit.fitText(c, d.button, w / 2, 1024, 42, '#fff', 400); }
    if (pressed && d.button) rr(46,970,448,104,30,"rgba(0,0,0,.23)");
    rr(200, 18, 140, 34, 17, '#08090b');
  });
  const screen = new kit.THREE.Mesh(new kit.THREE.PlaneGeometry(.0705, .149), new kit.THREE.MeshPhysicalMaterial({ color: '#08090a', emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 1.35, roughness: .16, clearcoat: .28, clearcoatRoughness: .11 }));
  screen.position.z = .0048; body.add(screen);

  tex.redraw(o.screen);
  let last = JSON.stringify(o.screen || {});
  return { group: g, screen: (d, down = false) => { pressed = down; const k = JSON.stringify(d || {}) + (down ? "!" : ""); if (k !== last) { last = k; tex.redraw(d); } } };
}
function laptop({ kit }) { return { group: kit.place('classic_laptop', new kit.THREE.Group(), .36, 'x') }; }
function tableProp({ kit, mat }, o) { const g = new kit.THREE.Group(); kit.table(g, [0, 0, 0], { w: o.width || 1.1, d: o.depth || .65, h: .75 }); return { group: g }; }
function chairProp({ kit }, o) { const g = new kit.THREE.Group(); kit.chair(g, [0, 0, 0], 0, o.color || '#a8392c'); return { group: g }; }
function printer({ kit, mat }) {
  const g = new kit.THREE.Group(), ivory = mat.plastic('#e3e5e3'), black = mat.plastic('#191d22');
  kit.box(g, .54, .22, .46, ivory, [0, .11, 0], .03); kit.box(g, .5, .06, .43, black, [0, .25, -.02], .02); kit.box(g, .46, .025, .4, ivory, [0, .29, -.02], .015);
  kit.box(g, .3, .05, .012, black, [0, .13, .232], .005); kit.box(g, .1, .04, .006, mat.glow('#6fa8c0', .6), [.15, .252, .2], .002);
  const inset = mat.plastic('#373d42', .54);
  kit.box(g, .47, .054, .012, inset, [0, .049, .229], .005);
  kit.box(g, .46, .047, .018, ivory, [0, .049, .231], .005);
  kit.box(g, .125, .012, .006, inset, [0, .06, .242], .002);
  kit.box(g, .29, .011, .16, black, [0, .098, .304], .005);
  for (let i = 0; i < 6; i++) {
    kit.box(g, .012, .009, .008, i === 5 ? mat.glow('#76b791', .8) : ivory, [.11 + i * .016, .226, .199], .002);
    kit.box(g, .051, .003, .004, inset, [-.202, .106 + i * .008, .23]);
  }
  const page = kit.box(g, .21, .003, .28, mat.paper(), [0, .118, .12], .001);
  return { group: g, animate: t => { page.position.z = .1 + ((t * .35) % 1) * .24; } };
}
function textPage(kit, title) {
  return kit.canvasTexture(512, 724, (c, w, h) => { c.fillStyle = '#faf9f2'; c.fillRect(0, 0, w, h); kit.fitText(c, title, w / 2, 62, 40, '#24384a', 440); c.fillStyle = '#9aa0a4'; c.fillRect(40, 104, w - 80, 3); c.fillStyle = '#6b747a'; for (let i = 0; i < 21; i++) c.fillRect(40, 134 + i * 26, w - 80 - kit.rnd(i) * 130, 5); });
}
function paper({ kit, mat }, o) {
  const g = new kit.THREE.Group(); kit.box(g, .21, .002, .297, mat.paper(), [0, .001, 0], .0005);
  const m = kit.own(new kit.THREE.MeshStandardMaterial({ map: textPage(kit, o.title || 'DOCUMENT'), roughness: .9, side: kit.THREE.DoubleSide }));
  kit.plane(g, .205, .292, m, [0, .0023, 0]).rotation.x = -Math.PI / 2;
  return { group: g };
}
function shoppingBag({ kit, mat }, o) {
  const g = new kit.THREE.Group(), m = mat.cloth(o.color || '#c2532f');
  kit.box(g, .3, .34, .14, m, [0, .17, 0], .02);
  for (const z of [-.05, .05]) { const t = kit.add(g, new kit.THREE.TorusGeometry(.075, .008, 8, 24, Math.PI), m, [0, .34, z]); t.scale.y = .9; }
  return { group: g };
}
function drill({ kit, mat }, o) {
  const g = new kit.THREE.Group(), body = mat.plastic(o.color || '#e9a012'), dark = mat.plastic('#1b1e22', .6), steel = mat.metal('#b9bec4', .28), d = kit.group(g, [0, .1, 0]);
  kit.cyl(d, .038, .042, .15, body, [0, .085, .01]).rotation.x = Math.PI / 2; kit.ball(d, .042, dark, [0, .085, -.066]).scale.z = .6;
  const chuck = kit.group(d, [0, .085, .12]); chuck.rotation.x = Math.PI / 2; kit.cyl(chuck, .014, .028, .045, steel, [0, 0, 0]); kit.cyl(chuck, .0065, .0065, .09, steel, [0, .065, 0], 8);
  kit.box(d, .038, .115, .05, dark, [0, 0, -.008], .016).rotation.x = .18; kit.box(d, .066, .048, .09, dark, [0, -.072, -.012], .012);
  return { group: g, animate: t => { chuck.rotation.y = t * 40; } };
}
function toolbox({ kit, mat }, o) {
  const g = new kit.THREE.Group(), m = mat.carPaint(o.color || '#b32d22');
  kit.box(g, .42, .17, .2, m, [0, .085, 0], .015); kit.box(g, .43, .05, .21, m, [0, .195, 0], .015);
  for (const x of [-.09, .09]) kit.rod(g, [x, .21, 0], [x, .27, 0], .01, mat.metal()); kit.rod(g, [-.09, .27, 0], [.09, .27, 0], .014, mat.rubber());
  for (const x of [-.13, .13]) kit.box(g, .035, .06, .012, mat.metal(), [x, .15, .108], .003);
  return { group: g };
}
function books({ kit, mat }, o) {
  const g = new kit.THREE.Group(), n = o.count || 4, cols = ['#754d45', '#3f6b7a', '#a59459', '#4c6654', '#7d4f72'];
  for (let i = 0; i < n; i++) { const b = kit.group(g, [0, .022 + i * .042, 0], (kit.rnd(i) - .5) * .3); kit.box(b, .17, .04, .23, mat.pbr(cols[i % 5]), [0, 0, 0], .004); kit.box(b, .162, .03, .224, mat.paper('#eee8d4'), [.006, 0, 0], .001); }
  return { group: g };
}
function parcel({ kit, mat }, o) {
  const g = new kit.THREE.Group(); kit.box(g, .26, .16, .2, mat.pbr(o.color || '#bd8f58', { roughness: .9 }), [0, .08, 0], .008); kit.box(g, .045, .163, .203, mat.plastic('#8a6a40'), [0, .08, 0], .001);
  if (o.label) { const t = kit.canvasTexture(256, 128, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 128); kit.fitText(c, o.label, 128, 64, 44, '#111', 232); }); kit.plane(g, .13, .065, kit.own(new kit.THREE.MeshStandardMaterial({ map: t })), [.04, .09, .102]); }
  return { group: g };
}
function groceries({ kit, mat }) {
  const g = new kit.THREE.Group(), bag = mat.cloth('#c2a878');
  kit.box(g, .34, .24, .22, bag, [0, .12, 0], .05);
  for (let i = 0; i < 6; i++) kit.ball(g, .045, mat.plastic(['#c62828', '#7cb342', '#f9a825'][i % 3]), [-.11 + i * .044, .25 + (i % 2) * .025, (kit.rnd(i) - .5) * .08], 12);
  for (let i = 0; i < 4; i++) kit.rod(g, [.05 + i * .02, .2, -.03], [.08 + i * .045, .4, -.03 + i * .02], .008, mat.leaf('#3f8a2c'));
  kit.box(g, .08, .16, .06, mat.paper('#e8d9a8'), [-.08, .3, -.03], .01);
  return { group: g };
}
function fridge({ kit, mat }, o) {
  const g = new kit.THREE.Group(), m = mat.carPaint(o.color || '#8f9aa3');
  kit.box(g, .66, 1.68, .66, m, [0, .84, 0], .04); kit.box(g, .665, .012, .02, mat.plastic('#444a50'), [0, 1.14, .33], .002);
  for (const y of [.82, 1.4]) kit.box(g, .03, .34, .035, mat.metal(), [-.25, y, .35], .012);
  return { group: g };
}
function teaGlass({ kit, mat }) {
  const g = new kit.THREE.Group(); kit.cyl(g, .034, .026, .1, mat.glass('#eef8fa', .35), [0, .05, 0], 20); kit.cyl(g, .03, .025, .07, mat.pbr('#a8672f', { roughness: .25 }), [0, .038, 0], 20);
  return { group: g };
}
function monitorProp({ kit, mat }) {
  const g = new kit.THREE.Group(); kit.box(g, .3, .018, .2, mat.plastic('#16191d'), [0, .01, 0], .02); kit.rod(g, [0, .02, 0], [0, .2, -.015], .028, mat.iron());
  kit.box(g, .53, .33, .035, mat.plastic('#16191d'), [0, .35, 0], .015); kit.plane(g, .49, .29, mat.glow('#4f7ea8', .55), [0, .35, .019]);
  return { group: g };
}
function keyboard({ kit, mat }) {
  const g = new kit.THREE.Group(); kit.box(g, .42, .018, .14, mat.plastic('#23262b'), [0, .009, 0], .006);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 14; i++) kit.box(g, .022, .006, .022, mat.plastic('#3a3f46'), [-.182 + i * .028, .021, -.045 + r * .03], .003);
  return { group: g };
}
function wallet({ kit, mat }) {
  const g = new kit.THREE.Group();
  const leather = mat.pbr('#492b21', { roughness: .62, sheen: .18 });
  const lining=mat.pbr('#241817'), thread=mat.pbr('#b48862');
  const leaves=[-1,1].map(sign=>{
    const leaf=new kit.THREE.Group();
    g.add(leaf);
    kit.box(leaf,.101,.09,.009,leather,[sign*.05,.045,0],.004);
    for(let i=0;i<3;i++)kit.box(leaf,.093,.065-i*.014,.002,i%2?leather:lining,[sign*.05,.037-i*.007,-.005-i*.002],.001);
    for(let i=1;i<22;i++)for(const y of [.006,.084])
      kit.box(leaf,.0026,.0006,.0005,thread,[sign*i*.0045,y,.0045]);
    return leaf;
  });
  const fold=angle=>leaves.forEach((leaf,i)=>leaf.rotation.y=(2*i-1)*angle);
  fold(1.42);
  return {group:g,fold};
}
function envelope({ kit, mat }, o) { const g = new kit.THREE.Group(); kit.box(g, .24, .012, .17, mat.pbr('#bd9560', { roughness: .95 }), [0, .006, 0], .004); if (o.label) { const t = kit.canvasTexture(256, 96, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 96); kit.fitText(c, o.label, 128, 48, 46, '#111', 232); }); kit.plane(g, .12, .045, kit.own(new kit.THREE.MeshStandardMaterial({ map: t })), [0, .0125, 0]).rotation.x = -Math.PI / 2; } return { group: g }; }

// ---------- vehicles ----------
function wheel(kit, mat, parent, pos, r, width) {
  const w = kit.group(parent, pos), spin = kit.group(w);
  const t = kit.add(spin, new kit.THREE.TorusGeometry(r - width / 2, width / 2, 14, 40), mat.rubber(), [0, 0, 0]); t.rotation.y = Math.PI / 2;
  kit.cyl(spin, r * .58, r * .58, width * .7, mat.metal('#c2c8ce', .25), [0, 0, 0], 28).rotation.z = Math.PI / 2;
  for (let i = 0; i < 5; i++) kit.box(spin, width * .75, r * 1.1, r * .09, mat.metal('#70777e', .35), [0, 0, 0], .005).rotation.x = i * Math.PI / 5;
  for (const side of [-1, 1]) {
    const rim = kit.add(spin, new kit.THREE.TorusGeometry(r - width * .92, .012, 8, 40), mat.metal('#bec3ca', .24), [side * width * .28, 0, 0]);
    rim.rotation.y = Math.PI / 2;
    kit.cyl(spin, r * .18, r * .18, .016, mat.iron(), [side * width * .42, 0, 0], 16).rotation.z = Math.PI / 2;
  }
  return (dist, steer) => {
    spin.rotation.x = dist / r;
    w.rotation.y = pos[2] > 0 ? steer : 0;
  };
}
function drivetrain(kit, group, body, wheels, wheelbase, front, rear, spacing) {
  const beam = new kit.THREE.SpotLight('#ffedcd', 0, 17, .44, .58, 2);
  beam.position.set(0, front[0], front[1]);
  beam.target.position.set(0, 0, front[1] + 7);
  body.add(beam, beam.target);
  const tail = new kit.THREE.MeshStandardMaterial({ color: '#5e0a08', emissive: '#ff1c08' });
  for (const x of spacing) kit.box(body, spacing.length === 1 ? .085 : .22, .034, .009, tail, [x, ...rear], .004);
  return {
    group, wheelbase,
    drive(distance, { steer, braking }, lamps) {
      wheels.forEach(spin => spin(distance, steer));
      if (group !== body) body.position.y = .004 * Math.sin(distance * 5) + .002 * Math.sin(distance * 13);
      beam.visible = lamps > .25;
      beam.intensity = lamps * 95;
      tail.emissiveIntensity = braking ? 3 : .26 + lamps * .65;
    }
  };
}
function motorcycle({ kit, mat }, o) {
  const g = new kit.THREE.Group(), body = kit.group(g), paint = mat.carPaint(o.color || '#264e42'), black = mat.plastic('#161b20', .7), chrome = mat.metal('#c3cad0', .2), iron = mat.iron();
  // Chain drive, coil-over springs, machined side covers and indicators.
  for (const side of [-1, 1]) {
    const x = side * .126;
    kit.cyl(body, .091, .091, .049, chrome, [x, .39, -.055], 36).rotation.z = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      kit.cyl(body, .008, .008, .012, iron, [side * .154, .39 + Math.cos(angle) * .072, -.055 + Math.sin(angle) * .072], 6).rotation.z = Math.PI / 2;
    }
    const spring = Array.from({length: 101}, (_, i) => new kit.THREE.Vector3(x + .032 * Math.cos(i * .63), .37 + i * .003, -.61 + i * .0016 + .032 * Math.sin(i * .63)));
    kit.add(body, new kit.THREE.TubeGeometry(new kit.THREE.CatmullRomCurve3(spring), 120, .006, 6), chrome, [0,0,0]);
    kit.rod(body, [x,.37,-.61], [x,.67,-.45], .016, iron);
    for (const [y,z] of [[.86,.54],[.7,-.745]]) {
      kit.rod(body, [0,y,z], [x,y,z], .011, black);
      kit.ball(body, .027, mat.glow('#ed870d', .65), [x,y,z], 16);
    }
  }
  for (const dy of [-.082,.082]) kit.rod(body, [-.083,.32 + dy,-.66], [-.083,.365 + dy,-.065], .009, iron);
  kit.cyl(body,.094,.094,.018,iron,[-.079,.32,-.66],32).rotation.z = Math.PI / 2;
  kit.rod(body,[.159,.32,-.3],[.159,.41,-.87],.054,chrome);
  kit.rod(body,[.159,.41,-.87],[.159,.413,-.884],.039,black);
  const spin = [-.66, .66].map(z => wheel(kit, mat, g, [0, .32, z], .32, .1));
  for (const s of [-1, 1]) { kit.rod(body, [s * .09, .37, -.66], [s * .12, .68, -.15], .024, iron); kit.rod(body, [s * .12, .68, -.15], [s * .1, .36, .5], .023, iron); kit.rod(body, [s * .085, .32, .66], [s * .085, .92, .42], .028, chrome); kit.rod(body, [s * .11, .67, -.12], [s * .11, .5, -.66], .027, chrome); }
  kit.ball(body, .22, paint, [0, .76, .16], 32).scale.set(.72, .62, 1.35); kit.box(body, .24, .1, .62, black, [0, .77, -.36], .05); kit.box(body, .18, .2, .36, iron, [0, .46, .02], .04);
  for (let i = 0; i < 7; i++) kit.box(body, .23, .012, .25, mat.metal('#9aa1a8', .35), [0, .39 + i * .027, .03], .004);
  kit.rod(body, [.14, .34, 0], [.14, .34, -.78], .036, chrome); kit.rod(body, [-.3, 1.0, .38], [.3, 1.0, .38], .022, chrome); kit.rod(body, [0, .88, .46], [0, 1.0, .38], .026, chrome);
  for (const s of [-1, 1]) { kit.rod(body, [s * .2, 1.0, .38], [s * .31, 1.0, .37], .03, black); kit.rod(body, [s * .25, 1.0, .4], [s * .33, 1.18, .34], .007, chrome); kit.ball(body, .042, chrome, [s * .34, 1.19, .34], 14).scale.z = .35; kit.box(body, .13, .035, .05, black, [s * .19, .37, .02], .01); }
  kit.ball(body, .1, chrome, [0, .9, .52], 24).scale.z = .8; kit.ball(body, .075, mat.glow('#fff2c8', 1.1), [0, .9, .56], 20).scale.z = .4;
  kit.box(body, .2, .09, .16, paint, [0, .72, -.7], .03); kit.box(body, .1, .045, .025, mat.glow('#d8221a', .8), [0, .72, -.79], .01);
  for (const z of [-.66, .66]) { const f = kit.add(body, new kit.THREE.TorusGeometry(.355, .028, 9, 32, Math.PI * .7), paint, [0, .32, z]); f.rotation.set(0, Math.PI / 2, .47); }
  return drivetrain(kit, g, body, spin, 1.32, [.9, .61], [.72, -.805], [0]);
}
// The source has a Z-up chassis with its front wheels posed at -30 degrees.
function conceptCar({ kit }, options) {
  const T = kit.THREE, group = new T.Group(), wheels = [], brakes = [];
  const up = new T.Vector3(0, 0, 1), axle = new T.Vector3(1, 0, 0);
  const rotation = new T.Quaternion();
  kit.place('conceptCar', group, 4.3574, 'z', null, false, item => {
    item.traverse(o => {
      if (/^Wheel(Front|Rear)[LR]$/.test(o.name)) {
        const front = o.name.startsWith('WheelFront');
        const rest = o.quaternion.clone();
        if (front) rest.premultiply(rotation.setFromAxisAngle(up, Math.PI / 6));
        wheels.push({ o, front, rest });
      }
      if (/License.?Plate|SteeringEmblem/i.test(o.name)) o.visible = false;
      if (!o.isMesh) return;
      if (options.color && o.material.name.startsWith('Paint 1')) {
        o.material = o.material.clone();
        o.material.color.set(options.color);
      }
      if (o.material.name === 'Brakelight') {
        o.material = o.material.clone();
        brakes.push(o.material);
      }
    });
    if (wheels.length !== 4) throw Error('CarConcept wheel nodes missing');
  });
  const light = new T.SpotLight('#fef9ec', 0, 21, .48, .6, 2);
  light.position.set(0, .68, 2.2);
  light.target.position.set(0, 0, 9);
  group.add(light, light.target);
  return { group, wheelbase: 2.8, drive(distance, { steer, braking }, lamps) {
    for (const { o, front, rest } of wheels) {
      o.quaternion.copy(rest).premultiply(rotation.setFromAxisAngle(axle, distance / .384));
      if (front) o.quaternion.premultiply(rotation.setFromAxisAngle(up, steer));
    }
    light.visible = lamps > .25;
    light.intensity = lamps * 110;
    for (const m of brakes) m.emissiveIntensity = braking ? 4 : .4 + lamps;
  } };
}
function car({ kit, mat }, o) {
  const g = new kit.THREE.Group(), paint = mat.carPaint(o.color || '#a62a26'), glass = mat.glass('#3d5566', .62), black = mat.plastic('#14171b', .6);
  const body = kit.group(g);
  kit.box(body, 1.66, .42, 3.9, paint, [0, .58, 0], .08); kit.box(body, 1.68, .16, 3.8, black, [0, .36, 0], .04);
  kit.box(body, 1.6, .12, 1.06, paint, [0, .83, 1.36], .05); kit.box(body, 1.6, .16, .68, paint, [0, .84, -1.56], .05);
  for (const s of [-1, 1]) { kit.box(body, .04, .16, 2.3, paint, [s * .81, .84, -.1], .015); for (const z of [.45, -.55]) kit.box(body, .015, .025, .12, mat.metal('#c2c8ce', .25), [s * .842, .84, z], .004); for (const z of [-1.25, 1.25]) { const a = kit.add(body, new kit.THREE.TorusGeometry(.39, .045, 8, 28, Math.PI), black, [s * .82, .33, z]); a.rotation.y = Math.PI / 2; } }
  for (const s of [-1, 1]) { for (const [z0, z1] of [[1.0, .55], [-.1, -.1], [-1.35, -1.0]]) kit.rod(body, [s * .76, .86, z0], [s * .7, 1.42, z1], .035, paint); kit.box(body, .012, .46, .62, glass, [s * .74, 1.12, .2], .004); kit.box(body, .012, .46, .72, glass, [s * .74, 1.12, -.55], .004); kit.box(body, .1, .08, .16, paint, [s * .9, .96, .9], .03); }
  kit.box(body, 1.48, .08, 1.7, paint, [0, 1.45, -.22], .04);
  const front = kit.box(body, 1.42, .66, .014, glass, [0, 1.14, .78], .004); front.rotation.x = -.62;
  const rear = kit.box(body, 1.42, .64, .014, glass, [0, 1.14, -1.18], .004); rear.rotation.x = .5;
  for (const s of [-1, 1]) { kit.box(body, .3, .12, .05, mat.glow('#fff4d0', .9), [s * .56, .7, 1.945], .02); kit.box(body, .28, .1, .05, mat.glow('#c81e16', .7), [s * .58, .72, -1.945], .02); }
  kit.box(body, .7, .16, .04, black, [0, .62, 1.95], .02); kit.box(body, .4, .1, .012, mat.paper('#f4f4ea'), [0, .5, 1.962], .002);
  for (const x of [-.36, .36]) { kit.box(body, .46, .1, .44, black, [x, .68, -.05], .04); kit.box(body, .46, .56, .1, black, [x, .95, -.33], .05); }
  kit.add(body, new kit.THREE.TorusGeometry(.17, .022, 10, 32), black, [-.36, 1.0, .5]).rotation.x = -.35;
  const spin = []; for (const x of [-.78, .78]) for (const z of [-1.25, 1.25]) spin.push(wheel(kit, mat, g, [x, .33, z], .33, .2));
  return drivetrain(kit, g, body, spin, 2.5, [.7, 1.98], [.72, -1.976], [-.58, .58]);
}
function bus({ kit, mat }, o) {
  const g = new kit.THREE.Group(), paint = mat.carPaint(o.color || '#2f7a4a'), cream = mat.carPaint('#eee3bd'), black = mat.plastic('#14171b', .6);
  kit.box(g, 2.3, .9, 7.2, paint, [0, 1.0, 0], .12); kit.box(g, 2.3, .22, 7.2, cream, [0, 2.75, 0], .1); kit.box(g, 2.26, 1.3, .1, cream, [0, 2.0, -3.55], .03);
  for (const s of [-1, 1]) { for (let i = 0; i <= 7; i++) kit.box(g, .06, 1.25, .09, cream, [s * 1.12, 2.02, -3.5 + i], .01); kit.box(g, .02, 1.2, 7, mat.darkGlass(), [s * 1.1, 2.02, 0], .004); }
  kit.box(g, 2.15, 1.25, .03, mat.darkGlass(), [0, 2.0, 3.58], .004); kit.sign(g, 1.6, .28, [0, 2.73, 3.63], o.route || 'CITY SERVICE 24', '#111', '#ffd54a');
  for (const s of [-1, 1]) kit.box(g, .3, .16, .05, mat.glow('#fff4d0', .9), [s * .8, .85, 3.62], .02);
  kit.box(g, 2.2, .2, .15, black, [0, .6, 3.58], .04);
  const spin = []; for (const x of [-1.07, 1.07]) for (const z of [-2.3, 2.3]) spin.push(wheel(kit, mat, g, [x, .52, z], .52, .3));
  return drivetrain(kit, g, g, spin, 4.6, [.85, 3.66], [.85, -3.61], [-.82, .82]);
}
function autoRickshaw({ kit, mat }, o) {
  const g = new kit.THREE.Group(), yellow = mat.carPaint(o.color || '#e7b416'), black = mat.plastic('#17191c', .6);
  kit.box(g, 1.3, .55, 1.9, yellow, [0, .65, -.25], .16); kit.box(g, .5, .7, .5, yellow, [0, .75, .85], .18); kit.box(g, 1.34, .14, 2.0, black, [0, 1.75, -.15], .07);
  for (const x of [-.62, .62]) { kit.rod(g, [x, .9, .55], [x * .9, 1.7, .5], .025, black); kit.rod(g, [x, .9, -1.1], [x, 1.7, -1.05], .03, black); }
  kit.box(g, .9, .55, .012, mat.glass('#a9c6d6', .28), [0, 1.35, .62], .004); kit.ball(g, .08, mat.glow('#fff2c8', 1), [0, .95, 1.11], 18).scale.z = .4;
  kit.box(g, 1.05, .1, .4, black, [0, .95, -.75], .04); kit.box(g, 1.05, .45, .1, black, [0, 1.2, -1.0], .04);
  kit.rod(g, [-.26, 1.02, .68], [.26, 1.02, .68], .02, black);
  const spin = [wheel(kit, mat, g, [0, .25, 1.0], .25, .1), wheel(kit, mat, g, [-.64, .25, -.75], .25, .12), wheel(kit, mat, g, [.64, .25, -.75], .25, .12)];
  return drivetrain(kit, g, g, spin, 1.75, [.95, 1.2], [.69, -1.21], [-.47, .47]);
}
export const BUILDERS = { conceptCar, phoneBuild, laptop, tableProp, chairProp, printer, paper, shoppingBag, drill, toolbox, motorcycle, car, bus, autoRickshaw, books, parcel, groceries, fridge, teaGlass, monitorProp, keyboard, wallet, envelope };
