// Repaints an avatar's texture atlases from a resolved appearance (skin, hair, clothing colours, patterns).
// Each "atlas" entry says which pixels of that body texture are skin, top, bottom or shoes.
import { SKIN, HAIR } from './character-registry.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const soft = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const manSkin = (r, g, b) => r > 90 && r > g * 1.12 && g > b * 1.02 && r - b > 30;
const womanSkin = (r, g, b) => r > 90 && r > g * 1.08 && g >= b * .98;
const sides = (u, v) => v < .44 && (u < .305 || u > .695);
const jacket = (u, v) => (u > .29 && u < .71 && v < .845) || ((u <= .29 || u >= .71) && v > .43 && v < .83 && !(u > .2 && u < .8 && v > .72));
const hoodie = (u, v, r, g, b) => (u > .325 && u < .69 && (v < .8 || b > r + 25)) || ((u < .325 || u > .69) && v > .435 && v < .84 && !(u > .2 && u < .8 && v > .7));

// Atlas boundaries follow the garment islands on the additional adult meshes.
function casual(u,v,r,g,b) {
  if (v<.44 && (u<.304 || u>.696)) return 'bottom';
  if ((u<.317 || u>.683) && v>.565) return manSkin(r,g,b)?'skin':'shoes';
  if (v>.88) return 'shoes';
  return 'top';
}
export const ATLAS = {
  pocket: (u,v,r,g,b) => v>.875 && v<.95 && u>.37 && u<.63 ? 'top' : casual(u,v,r,g,b),
  crew: casual,
  tailored: (u,v,r,g,b) => {
    if (v<.42 && (u<.30 || u>.70)) return 'bottom';
    if (v>.84 && (u<.23 || u>.77)) return manSkin(r,g,b)?'skin':'shoes';
    return v>.89?'shoes':'top';
  },
  shirt: (u, v, r, g, b) => (b > r + 12 && b > 80 ? 'top' : manSkin(r, g, b) ? 'skin' : v < .47 && (u < .31 || u > .69) ? 'bottom' : v > .69 && r + g + b < 260 ? 'shoes' : null),
  tshirt: (u, v, r, g, b) => (sides(u, v) ? 'bottom' : manSkin(r, g, b) ? 'skin' : b > r + 18 ? 'top' : v > .7 ? 'shoes' : null),
  hoodie: (u, v, r, g, b) => (manSkin(r, g, b) ? 'skin' : v > .7 && !(u > .3 && u < .7) ? 'shoes' : sides(u, v) ? 'bottom' : hoodie(u, v, r, g, b) || (u > .31 && u < .69 && v < .845) || (b > r + 25 && v > .3) || (v > .8 && u > .4 && u < .6 && Math.min(r, g, b) > 120) ? 'top' : null),
  jacket: (u, v, r, g, b) => (manSkin(r, g, b) && !(g < r * .55) ? 'skin' : sides(u, v) ? 'bottom' : jacket(u, v) ? 'top' : v > .83 ? 'shoes' : null),
  femaleTop: (u, v, r, g, b) => ((u > .325 && u < .665 && v < .9) || (v > .63 && v < .76 && !womanSkin(r, g, b)) ? 'top' : womanSkin(r, g, b) ? 'skin' : b > r + 12 ? 'bottom' : null),
  femaleDress: (u, v, r, g, b) => ((u > .325 && u < .665 && v < .775 && !(r > 120 && r > g * 1.1)) || (v > .38 && v < .61 && !(r > 100 && r > g * 1.15)) || ((u < .33 || u > .665) && v > .255 && v < .42) ? 'top' : womanSkin(r, g, b) ? 'skin' : null),
};

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
function patterned(spec, lum, mid, x, y, unit) {
  const base = rgb(spec.color), s = clamp(.22 + .78 * lum / Math.max(mid, 24), .38, 1.48);
  let c = base;
  if (spec.pattern === 'check') {
    const n = 72 * unit, p = x % n, q = y % n;
    if ((p < n * .38) !== (q < n * .38)) c = base.map(v => v * .76);
    if (p < n * .38 && q < n * .38) c = base.map(v => v * .54);
    if ((p > n * .66 && p < n * .695) || (q > n * .66 && q < n * .695)) c = base.map(v => v + (244 - v) * .27);
  } else if (spec.pattern === 'stripe' && x % (22 * unit) < 6 * unit) c = base.map(v => v + (255 - v) * .55);
  // Alternating warp and weft threads retain the folds in the source atlas.
  const twill = ((x + 2*y) % 5 < 2 ? .027 : -.018) + .016*Math.sin(.89*x + .1*y);
  return c.map(v => Math.min(255, v * s * (1+twill)));
}
function canvasOf(img, max) {
  const k = Math.min(1, max / img.width), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height); return c;
}
function eachPixel(c, fn) {
  const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const i = (y * c.width + x) * 4; if (p[i + 3] === 0 || p[i] + p[i + 1] + p[i + 2] < 6) continue;
    const o = fn(x / c.width, y / c.height, p[i], p[i + 1], p[i + 2], x, y);
    if (o) { p[i] = o[0]; p[i + 1] = o[1]; p[i + 2] = o[2]; }
  }
  g.putImageData(d, 0, 0); return c;
}

export function paintBody(img, atlas, a, maxSize, gain = 1) {
  const classify = ATLAS[atlas]; if (!classify) throw new Error(`no atlas definition "${atlas}"`);
  const c = canvasOf(img, maxSize), unit = c.width / 2048, skin = SKIN[a.skinTone].map((v, i) => Math.min(1.05, (v * .74 + SKIN[a.skinTone][0] * .26) * gain * [1, 1.035, 1.05][i]));
  // mean brightness per region, so any source garment keeps its folds after recolouring
  const sum = {}, count = {};
  eachPixel(c, (u, v, r, g, b) => { const k = classify(u, v, r, g, b); if (k) { sum[k] = (sum[k] || 0) + (r + g + b) / 3; count[k] = (count[k] || 0) + 1; } return null; });
  const mid = k => sum[k] / count[k];
  eachPixel(c, (u, v, r, g, b, x, y) => {
    const k = classify(u, v, r, g, b), lum = (r + g + b) / 3;
    if (atlas==='tailored' && a.garment==='veshti' && v<.043 && (u<.31 || u>.69)) return [221,211,187];
    if (k === 'skin') return [r * skin[0], g * skin[1], b * skin[2]];
    if (k === 'top') {
      // The tee's centre print is baked into the atlas. Use mean garment shading before laying down the requested pattern.
      const edge=Math.min(u-.392,.638-u,v-.511,.765-v);
      const mask=(atlas==='tshirt'||atlas==='crew')?Math.max(0,Math.min(1,edge/.044)):0;
      const brightness=lum+.91*mask*mask*(3-2*mask)*(mid('top')-lum);
      return patterned(a.top,brightness,mid('top')*(atlas==='crew'?1.35:1),x,y,unit);
    }
    if (k === 'bottom') return patterned({ ...a.bottom, pattern: 'solid' }, lum, mid('bottom'), x, y, unit);
    if (k === 'shoes') return patterned({ ...a.footwear, pattern: 'solid' }, lum, mid('shoes'), x, y, unit);
    return null;
  });
  if (atlas==='tshirt' && a.top.pattern==='check') {
    const ctx=c.getContext('2d');
    ctx.save(); ctx.scale(c.width,c.height);
    ctx.fillStyle='rgba(0,0,0,.23)'; ctx.fillRect(.488,.51,.025,.327);
    ctx.strokeStyle='rgba(255,244,215,.42)'; ctx.lineWidth=.0009;
    ctx.setLineDash([.002,.0014]);
    ctx.strokeRect(.49,.512,.019,.322);
    ctx.strokeRect(.546,.562,.072,.079);
    ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(.546,.562,.072,.008);
    for (let i=0;i<5;i++) {
      const y=.531+i*.067;
      ctx.fillStyle='#292619';ctx.beginPath();ctx.arc(.5,y+.001,.004,0,7);ctx.fill();
      ctx.fillStyle='#d1c39f';ctx.beginPath();ctx.arc(.5,y,.0032,0,7);ctx.fill();
      ctx.fillStyle='#4a4739';ctx.fillRect(.498,y-.0008,.004,.0016);
    }
    ctx.restore();
  }
  return c;
}

const hairColour = (a, lum) => { const h = HAIR[a.hairColor], s = clamp(.25 + (lum / 155) ** 1.65, .36, 2.25); return h.map(v => Math.min(255, v * s)); };
const mix = (x, y, w) => x.map((v, i) => v + (y[i] - v) * w);

export function paintHead(img, female, a, maxSize, gain = 1) {
  const c = canvasOf(img, maxSize), skin = SKIN[a.skinTone].map((v, i) => Math.min(1.05, (v * .74 + SKIN[a.skinTone][0] * .26) * gain * [1, 1.035, 1.05][i]));
  eachPixel(c, (u, v, r, g, b) => {
    const lum = (r + g + b) / 3, tan = [r * skin[0], g * skin[1], b * skin[2]];
    const face = ((u - .5) / .2) ** 2 + ((v - .37) / .25) ** 2;
    const brow = ((Math.abs(u - .5) - .072) / .06) ** 2 + ((v - .253) / .018) ** 2;
    if (female) {
      if (v > .82) return lum < 120 && u > .25 ? hairColour(a, lum) : null;
      if (lum < 85 && (face > .8 || v < .2)) return hairColour(a, lum);
      if (brow < 1.3) return mix(tan, hairColour(a, 40), soft(1.3, .5, brow) * .45);
      return lum < 75 ? null : tan;
    }
    if (v > .8) return null;
    const ear = ((Math.abs(u - .5) - .245) / .055) ** 2 + ((v - .36) / .075) ** 2;
    const w = Math.max(soft(.8, 1.2, face) * soft(.5, .42, v) * soft(1, 1.6, ear), soft(1.3, .5, brow) * soft(190, 140, lum) * .4);
    return mix(tan, hairColour(a, lum), w);
  });
  // Local luminance contrast restores eyelid, cheek and lip relief after tinting.
  const g=c.getContext('2d'), data=g.getImageData(0,0,c.width,c.height);
  const src=data.data.slice(), step=4*Math.max(1,Math.round(c.width/600));
  for (let y=Math.floor(.15*c.height);y<.68*c.height;y++) {
    for (let x=Math.floor(.26*c.width);x<.74*c.width;x++) {
      const i=(y*c.width+x)*4+1, row=c.width*step;
      const detail=src[i]-(src[i-step]+src[i+step]+src[i-row]+src[i+row])*.25;
      const delta=clamp(detail*.47,-10,10);
      for (let j=i-1;j<=i+1;j++) data.data[j]+=delta;
    }
  }
  g.putImageData(data,0,0);
  // warm brown irises
  return eachPixel(c, (u,v,r,g,b) => {
    if (v < .894 || Math.abs(u-.263)>.04) return null;
    const d=Math.hypot(u-.263,v-.932), l=(r+g+b)/3;
    if (d>.021 || l>205) return null;
    const ring=1-.31*soft(.014,.018,d)*(1-soft(.018,.021,d));
    return [l*.81*ring,l*.54*ring,l*.36*ring];
  });
}
export function paintHairCards(img, a, maxSize) {
  return eachPixel(canvasOf(img, maxSize), (u, v, r, g, b) => hairColour(a, (r + g + b) / 3));
}

// Rocketbox stores specular strength, not a metalness or roughness map.
// Convert the photographed highlights into a bounded dielectric roughness.
export function skinRoughness(image, face, maxSize) {
  const canvas = canvasOf(image, maxSize);
  const context = canvas.getContext('2d'), pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    const strength = Math.min(1, data[i] / 112);
    const u=(i/4%canvas.width)/canvas.width, v=Math.floor(i/4/canvas.width)/canvas.height;
    const cornea=face && v>.9 && Math.hypot(u-.263,v-.932)<.03;
    const value = cornea ? .22 : face ? .73 - .27 * Math.sqrt(strength) : .94 - .33 * strength;
    data[i] = data[i+1] = data[i+2] = Math.round(value * 255);
  }
  context.putImageData(pixels, 0, 0);
  return canvas;
}

// Each fitted suit has a different UV layout. Keep seams and tailoring in
// the normal map and use the story palette for the woven surface.
export function paintSuit(img,layout,a,maxSize) {
  const c=canvasOf(img,maxSize);
  return eachPixel(c,(u,v,r,g,b,x,y)=>{
    const lum=(r+g+b)/3;
    if (layout==='stripe') {
      if (v<.58 && b>r*1.17 && b>g*1.025) return patterned(a.bottom,lum,104,x,y,c.width/2048);
      const shade=r>g*1.45||lum>120 ? 41 : Math.min(54,lum);
      return patterned(a.top,shade,37,x,y,c.width/2048);
    }
    if(layout==='indigo') {
      if(u>.34 && u<.725) return patterned(a.bottom,lum,69,x,y,c.width/2048);
      return patterned(a.top,lum,64,x,y,c.width/2048);
    }
    return v<.44 ? patterned(a.top,(u>.5 && v<.22 ? 214 : lum),206,x,y,c.width/2048) : patterned(a.bottom,lum,94,x,y,c.width/2048);
  });
}
