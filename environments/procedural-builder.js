// Geometry helpers and reusable building blocks. Everything receives its dependencies through createKit.
export function createKit({ THREE, RoundedBoxGeometry, mat, quality, owned, place }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const add = (p, geo, m, pos = [0, 0, 0]) => { const o = new THREE.Mesh(geo, m); o.position.set(...pos); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const group = (p, pos = [0, 0, 0], ry = 0) => { const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = ry; p.add(g); return g; };
  const box = (p, w, h, d, m, pos, r = .006) => add(p, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), m, pos);
  const cyl = (p, r1, r2, h, m, pos, n = 24) => add(p, new THREE.CylinderGeometry(r1, r2, h, n), m, pos);
  const ball = (p, r, m, pos, n = 20) => add(p, new THREE.SphereGeometry(r, n, Math.ceil(n * .7)), m, pos);
  const rod = (p, a, b, r, m) => { const A = V(...a), d = V(...b).sub(A); const c = cyl(p, r, r, d.length(), m, A.addScaledVector(d, .5).toArray(), 8); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return c; };
  const plane = (p, w, h, m, pos) => { const o = add(p, new THREE.PlaneGeometry(w, h), m, pos); o.castShadow = false; return o; };

  // a canvas texture; .redraw(...args) repaints it
  function canvasTexture(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    t.redraw = (...a) => { g.clearRect(0, 0, w, h); draw?.(g, w, h, ...a); t.needsUpdate = true; return t; };
    owned.push(t); return t.redraw();
  }
  const own = m => (owned.push(m), m);
  const fitText = (g, s, x, y, size, color, max, weight = 800) => {
    g.font = `${weight} ${size}px "Segoe UI", "Nirmala UI", Arial`; const k = Math.min(1, max / g.measureText(s).width);
    g.font = `${weight} ${size * k}px "Segoe UI", "Nirmala UI", Arial`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y);
  };
  // painted shop board; lines of text (Tamil renders with Nirmala UI)
  function sign(p, w, h, pos, lines, bg = '#1f4d40', fg = '#fff8e8', ry = 0) {
    lines = [].concat(lines);
    const t = canvasTexture(1024, Math.max(128, Math.round(1024 * h / w)), (g, W, H) => {
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(0,0,0,${rnd(i) * .09})`; g.fillRect(rnd(i + 1) * W, rnd(i + 2) * H, 3, 2); }
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 8; g.strokeRect(12, 12, W - 24, H - 24);
      lines.forEach((s, i) => fitText(g, s, W / 2, H * (i + .5) / lines.length, H / lines.length * .58, fg, W - 80));
    });
    const gr = group(p, pos, ry);
    box(gr, w + .04, h + .04, .035, mat.iron(), [0, 0, 0]);
    plane(gr, w, h, own(new THREE.MeshStandardMaterial({ map: t, roughness: .7, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .08 })), [0, 0, .019]);
    return gr;
  }
  // alpha-cut leaf cluster: far more natural than solid blobs
  let leafTex;
  const leafTexture = () => leafTex ||= canvasTexture(256, 256, g => {
    for (let i = 0; i < 90; i++) {
      const a = rnd(i) * 6.283, r = Math.sqrt(rnd(i + 1)) * 100, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r;
      g.save(); g.translate(x, y); g.rotate(rnd(i + 2) * 6.283); const l = 30 + rnd(i + 3) * 30;
      g.fillStyle = `rgb(${l},${l + 45 + rnd(i + 4) * 40},${l * .55})`; g.beginPath(); g.ellipse(0, 0, 24, 10, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(230,240,190,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-22, 0); g.lineTo(22, 0); g.stroke(); g.restore();
    }
  });
  function foliage(p, centre, spread, count, size, seed = 1) {
    const n = Math.max(8, Math.round(count * quality.detail));
    const m = own(new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: .5, side: THREE.DoubleSide, roughness: .8, emissive: '#1c2a10', emissiveIntensity: .35 }));
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(size, size), m, n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = rnd(seed + i) * 6.283, b = Math.acos(2 * rnd(seed + i + .3) - 1), r = .35 + .65 * Math.cbrt(rnd(seed + i + .6));
      o.position.set(Math.sin(b) * Math.cos(a) * spread[0] * r, Math.cos(b) * spread[1] * r, Math.sin(b) * Math.sin(a) * spread[2] * r);
      o.rotation.set((rnd(seed + i + 1) - .5) * 1.6, rnd(seed + i + 2) * 6.283, rnd(seed + i + 3) * 6.283); o.scale.setScalar(.7 + rnd(seed + i + 4) * .6);
      o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    }
    mesh.position.set(...centre); mesh.castShadow = mesh.receiveShadow = true; p.add(mesh); return mesh;
  }
  function tree(p, pos, s = 1, seed = 1, sway) {
    const g = group(p, pos); g.scale.setScalar(s);
    const lod = new THREE.LOD();
    const near = place(seed % 2 || quality.detail < 1 ? 'tree_small_02' : 'jacaranda_tree', new THREE.Group(), 4.3);
    near.rotation.y = seed * 2.4;
    sway?.push(t => { near.rotation.z = Math.sin(.85 * t + seed) * .005; });
    const far = new THREE.Group();
    lod.addLevel(near, 0);
    lod.addLevel(far, quality.detail < 1 ? 11 : 22);
    g.add(lod);
    const bark = mat.pbr('#5e4835', { roughness: 1 });
    rod(far, [0, 0, 0], [-.06, 2.1, .03], .11, bark);
    for (let i = 0; i < 7; i++) { const a = i * 2.4; rod(far, [-.05, 1.3 + rnd(seed + i) * .7, 0], [Math.sin(a) * .85, 2.5 + rnd(seed + i + 8) * .6, Math.cos(a) * .7], .032, bark); }
    const crown = group(far, [0, 2.8, 0]);
    foliage(crown, [0, 0, 0], [1.35, .9, 1.15], 420, .34, seed * 13);
    sway?.push(t => { crown.rotation.z = Math.sin(t * .9 + seed) * .016; crown.rotation.x = Math.sin(t * .63 + seed * 2) * .01; });
    return g;
  }
  function palm(p, pos, s = 1, seed = 1, sway) {
    const g = group(p, pos); g.scale.setScalar(s);
    const bark = mat.pbr('#7b6247', { roughness: 1 });
    let prev = [0, 0, 0];
    for (let i = 1; i <= 12; i++) { const next = [(i / 12) ** 2 * .35, i * .34, 0]; rod(g, prev, next, .12 - i * .004, bark); add(g, new THREE.TorusGeometry(.118 - i * .004, .016, 6, 16), bark, next).rotation.x = Math.PI / 2; prev = next; }
    const crown = group(g, prev), green = mat.leaf('#3f7a2c');
    for (let f = 0; f < 10; f++) {
      const a = f / 10 * 6.283 + rnd(seed + f), frond = group(crown, [0, 0, 0], a);
      for (let i = 0; i < 16; i++) { const k = i / 15, x = k * 1.7, y = .35 * Math.sin(k * 2.6) - k * k * .75; if (i) rod(frond, [x - .113, .35 * Math.sin((i - 1) / 15 * 2.6) - ((i - 1) / 15) ** 2 * .75, 0], [x, y, 0], .012, green);
        for (const side of [-1, 1]) { const l = plane(frond, .07, .42 * (1 - k * .6), green, [x, y - .04, side * .18 * (1 - k * .5)]); l.rotation.set(side * 1.25, 0, -.35); } }
    }
    for (let i = 0; i < 5; i++) ball(crown, .085, mat.pbr('#6f7d2e', { roughness: .7 }), [Math.cos(i * 1.3) * .13, -.14, Math.sin(i * 1.3) * .13], 12);
    sway?.push(t => { crown.rotation.z = Math.sin(t * 1.1 + seed) * .03; });
    return g;
  }
  const bush = (p, pos, s = 1, seed = 1) => foliage(p, [pos[0], pos[1] + .3 * s, pos[2]], [.45 * s, .32 * s, .45 * s], 90, .18 * s, seed * 7);

  // ---------- architecture ----------
  const floor = (p, w, d, m, z = 0, x = 0) => { const f = box(p, w, .1, d, m, [x, -.05, z], .001); f.userData.ground = true; f.castShadow = false; return f; };
  function windowUnit(p, pos, w = 1.1, h = 1.1, ry = 0, lit = null) {
    const g = group(p, pos, ry), frame = mat.oak(1, 1, '#7a4a2b'), bars = mat.iron();
    plane(g, w, h, lit || mat.darkGlass(), [0, 0, .006]);
    for (const x of [-w / 2 - .03, 0, w / 2 + .03]) box(g, .055, h + .12, .06, frame, [x, 0, .02]);
    for (const y of [-h / 2 - .03, h / 2 + .03]) box(g, w + .14, .055, .075, frame, [0, y, .025]);
    for (let i = -3; i <= 3; i++) rod(g, [i * w / 8, -h / 2, .05], [i * w / 8, h / 2, .05], .007, bars);
    box(g, w + .3, .06, .22, mat.concrete(1, 1), [0, h / 2 + .14, .07]);
    return g;
  }
  function door(p, pos, ry = 0, color = '#7a4a2b', w = .95, h = 2.05) {
    const g = group(p, pos, ry), wood = mat.oak(1, 2, color);
    box(g, w + .14, h + .08, .06, mat.pbr('#3c2f24', { roughness: .9 }), [0, h / 2, -.02]);
    const hinge = group(g, [-w / 2, 0, .02]);
    box(hinge, w, h, .05, wood, [w / 2, h / 2, 0], .01);
    for (const y of [.5, 1.15, 1.7]) box(hinge, w * .7, .42, .02, wood, [w / 2, y, .033], .008);
    ball(hinge, .028, mat.metal('#d8ae3c', .25), [w * .88, 1.02, .065], 12);
    g.userData.open = k => { hinge.rotation.y = -k * 1.7; };
    return g;
  }
  // The modular kit uses a three-metre bay and a shared bottom-right pivot.
  // Preserve those pivots so the inserts align with the wall openings.
  function apartments(p,pos,{bays=3,floors=2,ry=0,color='#cfb189',depth=3}={}) {
    const facade=group(p,pos,ry),width=bays*3;
    box(facade,width,floors*3,depth,mat.plaster(color,width/3,floors),[0,1.5*floors,-depth/2-.27]);
    const panel=(bay,level,name,dy=0)=>{
      const pivot=group(facade,[3*(bay+1)-width/2,3*level+dy,0]);
      place('modular_urban_apartments_facade',pivot,1,'x',name,false,item=>{
        item.scale.setScalar(1);
        item.position.set(0,0,0);
      });
    };
    for(let b=0;b<bays;b++) {
      for(let f=0;f<floors;f++) {
        const door=f===0 && b===Math.floor(bays/2);
        const type=door?'door_centered_small_01':(f?'window_centered_double_02':'window_centered_small_02');
        panel(b,f,'wall_'+type);
        panel(b,f,type);
        if (!f) panel(b,f,door?'dado_door_centered_small_01':'dado_standard_standard_01');
        if (f) panel(b,f,'cornice_standard_standard_01',-.1);
      }
      panel(b,floors,'crown_standard_standard_01');
    }
    box(facade,width+.12,.15,depth+.38,mat.concrete(),[0,3*floors+.055,-depth/2-.15]);
    return facade;
  }
  // a building facing +z, front wall at local z = 0
  function building(p, pos, { w = 4, h = 3, d = 3, color = '#cbb79a', ry = 0, floors = 1, sign: label, shop = false, roof = 'flat', trim = '#8d4a36', lamps } = {}) {
    const g = group(p, pos, ry), wall = mat.plaster(color, w / 2, h / 2);
    box(g, w, h * floors, d, wall, [0, h * floors / 2, -d / 2], .02);
    box(g, w + .06, .45, d + .06, mat.plaster(trim, w / 2, 1), [0, .22, -d / 2], .01);
    for (let f = 0; f < floors; f++) {
      const y = f * h;
      box(g, w + .25, .14, .5, mat.concrete(2, 1), [0, y + h - .05, .05], .012);
      if (shop && f === 0) {
        box(g, w * .78, h * .72, .06, mat.pbr('#20160f', { roughness: 1 }), [0, h * .36, .01]);
        box(g, w * .82, .12, .1, mat.metal('#7d848c'), [0, h * .74, .05]);
        for (let s = 0; s < 3; s++) { box(g, w * .7, .04, .2, mat.wood(2, 1), [0, .7 + s * .45, .1]); for (let i = 0; i < 9; i++) box(g, .18, .2 + rnd(s * 9 + i + w) * .12, .14, packageLabel((s+i)%5,['#a53d29','#c48a1a','#32654a','#345579','#d4ad62'][(s+i)%5]), [-w * .3 + i * w * .075, .84 + s * .45, .1]); }
        for (let i = 0; i < 12; i++) { const a = box(g, w * .86 / 12, .03, .75, mat.cloth(i % 2 ? '#a8392c' : '#e8dcc0'), [-w * .43 + (i + .5) * w * .86 / 12, h * .82, .4], .004); a.rotation.x = .28; }
      } else {
        const lit = lamps && rnd(f + pos[0] * 3) > .4 ? mat.glow('#ffdca0', .9) : null;
        const count = Math.max(1, Math.floor(w / 1.9));
        for (let i = 0; i < count; i++) {
          const x = (i - (count - 1) / 2) * (w / count);
          if (f === 0 && i === 0) door(g, [x, 0, .03], 0, '#6d4126');
          else windowUnit(g, [x, y + h * .52, .02], Math.min(1.05, w / count - .5), h * .36, 0, lit);
        }
      }
    }
    if (label) sign(g, w * .86, .42, [0, Math.min(h * floors - .25, shop ? h + .08 : h - .42), .32], label, '#7a1f16', '#ffe9a8');
    if (roof === 'tile') { for (const s of [-1, 1]) { const r = box(g, w + .5, .09, d * .66, mat.roof(w / 1.6, 1.4), [0, h * floors + d * .17, -d / 2 + s * d * .27], .01); r.rotation.x = s * .55; } }
    else { box(g, w + .2, .18, d + .2, mat.concrete(2, 2), [0, h * floors + .06, -d / 2], .02); box(g, w + .1, .3, .12, wall, [0, h * floors + .28, -.05], .02); }
    return g;
  }
  // indoor shell open towards the camera (+z)
  function room(p, { w = 7, h = 3.1, back = -3, front = 6, wall = '#e4dccb', side = wall, floorMat = mat.tiles(5, 5), skirting = '#6b5a48', leftWall = true, rightWall = true }) {
    floor(p, w, front - back, floorMat, (front + back) / 2);
    box(p, w, h, .14, mat.paint(wall, w / 2, 2), [0, h / 2, back - .07], .001);
    const depth = front - back, zc = (front + back) / 2;
    if (leftWall) box(p, .14, h, depth, mat.paint(side, depth / 2, 2), [-w / 2 - .07, h / 2, zc], .001);
    if (rightWall) box(p, .14, h, depth, mat.paint(side, depth / 2, 2), [w / 2 + .07, h / 2, zc], .001);
    box(p, w, .12, .04, mat.pbr(skirting, { roughness: .7 }), [0, .06, back + .02]);
  }
  function tubeLight(p, pos, len = 1.2, ry = 0) { const g = group(p, pos, ry); box(g, len, .045, .09, mat.plastic('#e9ece8'), [0, 0, 0], .012); const t = box(g, len - .1, .028, .05, mat.glow('#fff6e2', 1.5), [0, -.02, .04], .01); t.castShadow = false; return g; }
  function ceilingFan(p, pos, sway) {
    const fan = place('ceiling_fan', group(p, pos), 1.32, 'x', null, true);
    sway?.push(t => { const blades = fan.getObjectByName('ceiling_fan_blades'); if (blades) blades.rotation.y = t * 7; });
    return fan;
  }
  function wallClock(p, pos, ry = 0) { const g = group(p, pos, ry); cyl(g, .17, .17, .035, mat.paper(), [0, 0, 0], 32).rotation.x = Math.PI / 2; add(g, new THREE.TorusGeometry(.17, .014, 8, 40), mat.iron(), [0, 0, .018]); rod(g, [0, 0, .025], [.06, .07, .025], .007, mat.iron()); rod(g, [0, 0, .028], [0, .13, .028], .005, mat.iron()); return g; }
  function calendar(p, pos, ry = 0) { const t = canvasTexture(256, 360, g => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 256, 360); g.fillStyle = '#b5342a'; g.fillRect(0, 0, 256, 100); fitText(g, 'CALENDAR', 128, 52, 36, '#fff', 220); for (let i = 0; i < 30; i++) fitText(g, String(i + 1), 28 + (i % 7) * 33, 130 + Math.floor(i / 7) * 44, 20, i % 7 ? '#333' : '#b5342a', 30, 600); }); const m = plane(p, .34, .48, own(new THREE.MeshStandardMaterial({ map: t, roughness: .9 })), pos); m.rotation.y = ry; return m; }
  const labels = new Map();
  function packageLabel(index, color) {
    if (labels.has(index)) return labels.get(index);
    const map=canvasTexture(256,384,(c,w,h)=>{
      c.fillStyle=color; c.fillRect(0,0,w,h);
      c.fillStyle='#ffefc8'; c.fillRect(0,76,w,92);
      for (const y of [14,23,60,178,339,352]) c.fillRect(0,y,w,4);
      fitText(c,['TEA','BESAN','RICE','SALT','OATS','SOAP','SPICE'][index],128,124,54,'#392911',218);
      c.beginPath(); c.ellipse(128,242,70,51,0,0,Math.PI*2); c.fill();
      c.fillStyle=color;
      for (let i=0;i<18;i++) { c.beginPath(); c.ellipse(92+72*rnd(i),213+55*rnd(i+2),6,12,i,0,7); c.fill(); }
      fitText(c,'NET  250 g',128,318,19,'#fff5dc',188);
    });
    const surface=own(new THREE.MeshStandardMaterial({map,roughness:.62}));
    labels.set(index,surface);
    return surface;
  }
  function shelves(p, pos, { w = 2, rows = 4, goods = true, ry = 0, seed = 1 } = {}) {
    const g = group(p, pos, ry), frame = mat.metal('#8a9097', .45), colors = ['#c0392b', '#e8a317', '#2e7d5b', '#2f5f9e', '#efe6d0', '#8e44ad', '#d35400'];
    for (const x of [-w / 2, w / 2]) box(g, .05, rows * .45 + .15, .38, frame, [x, (rows * .45 + .15) / 2, 0]);
    for (let r = 0; r < rows; r++) {
      const y = .18 + r * .45; box(g, w, .035, .38, frame, [0, y, 0]);
      if (!goods) continue;
      let x = -w / 2 + .12, i = 0;
      while (x < w/2-.14) {
        const k=seed*31+r*17+i++, bw=.09+rnd(k)*.12, bh=.14+rnd(k+1)*.2;
        if (x+bw>w/2-.03) break;
        const index=Math.floor(rnd(k+3)*7), center=[x+bw/2,y+bh/2+.02,.035];
        const label=packageLabel(index,colors[index]);
        if (rnd(k+2)>.55) {
          cyl(g,bw/2.4,bw/2.4,bh,label,center,16);
          cyl(g,bw/2.32,bw/2.32,.016,mat.metal('#cac5b5',.4),[center[0],center[1]+bh/2,center[2]],16);
        } else box(g,bw,bh,.22,label,center,.009);
        x+=bw+.025;
      }
    }
    return g;
  }
  function table(p, pos, { w = 1.3, d = .7, h = .76, ry = 0, top = mat.wood(1.5, 1), leg = mat.wood(1, 1, '#8c6f52') } = {}) { const g = group(p, pos, ry); box(g, w, .045, d, top, [0, h - .02, 0], .012); for (const x of [-1, 1]) for (const z of [-1, 1]) box(g, .055, h - .04, .055, leg, [x * (w / 2 - .06), (h - .04) / 2, z * (d / 2 - .06)]); return g; }
  function chair(p, pos, ry = 0) { return place('plastic_monobloc_chair_01', group(p, pos, ry), .88); }
  function bench(p, pos, ry = 0) { return place('painted_wooden_bench', group(p, pos, ry), .9); }
  function counter(p, pos, { w = 2, h = .96, d = .6, ry = 0, front = mat.oak(2, 1), top = mat.wood(2, 1) } = {}) { const g = group(p, pos, ry); box(g, w - .06, h - .06, d - .04, front, [0, (h - .06) / 2, 0], .012); box(g, w, .05, d + .03, top, [0, h - .025, 0], .012); box(g, w - .1, .08, d, mat.iron(), [0, .05, 0]); return g; }
  function lampPost(p, pos, lamps, side = 1) { const g = group(p, pos), m = mat.metal('#6a7077', .5); rod(g, [0, 0, 0], [0, 4.4, 0], .055, m); rod(g, [0, 4.4, 0], [-side * .7, 4.55, 0], .035, m); box(g, .36, .1, .18, m, [-side * .75, 4.52, 0], .03); box(g, .28, .03, .13, lamps ? mat.glow('#ffe2a8', 2.2) : mat.paper('#d8d8d0'), [-side * .75, 4.46, 0]); return g; }
  function utilityPole(p, pos) { const g = group(p, pos), c = mat.concrete(1, 3, '#a7a296'); cyl(g, .09, .13, 6, c, [0, 3, 0], 10); box(g, 1.3, .07, .07, mat.iron(), [0, 5.7, 0]); for (const x of [-.55, 0, .55]) { cyl(g, .025, .025, .09, mat.plastic('#70452f'), [x, 5.79, 0], 8); const span = new THREE.QuadraticBezierCurve3(V(x,5.82,0),V(x,5.05,4.5),V(x,5.82,9));
      add(g,new THREE.TubeGeometry(span,18,.008,5,false),mat.rubber()).castShadow=false; } return g; }
  function compoundWall(p, a, b, h = 1.25, color = '#d9cbb0') { const g = group(p); const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx); const w = group(g, [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2], ry); box(w, len, h, .16, mat.plaster(color, len / 2, 1), [0, h / 2, 0], .01); box(w, len + .05, .08, .24, mat.concrete(3, 1), [0, h + .03, 0], .01); return g; }
  // fence/railing with instanced posts
  function railing(p, a, b, h = 1, color = '#3c4248') { const g = group(p), m = mat.metal(color, .5), n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .16)); const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.011, .011, h, 6), m, n + 1), o = new THREE.Object3D(); for (let i = 0; i <= n; i++) { o.position.set(a[0] + (b[0] - a[0]) * i / n, h / 2, a[1] + (b[1] - a[1]) * i / n); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); } mesh.castShadow = true; g.add(mesh); for (const y of [h, h * .2]) rod(g, [a[0], y, a[1]], [b[0], y, b[1]], .022, m); return g; }
  // flat ground-hugging field of blades (instanced)
  function grass(p, x0, x1, z0, z1, count, h, color, seed = 1, sway) { const n = Math.round(count * quality.detail), geo = new THREE.PlaneGeometry(.045, h, 1, 3); geo.translate(0, h / 2, 0); const a = geo.attributes.position; for (let i = 0; i < a.count; i++) { const k = a.getY(i) / h; a.setX(i, a.getX(i) * (1 - k * .85)); a.setZ(i, k * k * h * .25); } geo.computeVertexNormals(); const mesh = new THREE.InstancedMesh(geo, mat.leaf(color), n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { o.position.set(x0 + rnd(seed + i) * (x1 - x0), 0, z0 + rnd(seed + i + .5) * (z1 - z0)); o.rotation.set((rnd(seed + i + 1) - .5) * .3, rnd(seed + i + 2) * 6.283, (rnd(seed + i + 3) - .5) * .3); o.scale.setScalar(.6 + rnd(seed + i + 4) * .8); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); } mesh.receiveShadow = true; const g = group(p); g.add(mesh); sway?.push(t => { g.position.x = Math.sin(t * 1.4 + seed) * .012; }); return g; }

  return { THREE, V, rnd, add, group, box, cyl, ball, rod, plane, canvasTexture, fitText, sign, foliage, tree, palm, bush, floor, windowUnit, door, building, apartments, room, tubeLight, ceilingFan, wallClock, calendar, shelves, table, chair, bench, counter, lampPost, utilityPole, compoundWall, railing, grass, own };
}
