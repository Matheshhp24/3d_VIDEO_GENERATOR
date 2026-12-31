// 2D overlays in logical 1080x1920 units: captions, HUD elements and scene transitions.
import { clamp, ease } from './timeline.js';
import { LOGICAL } from './renderer.js';
const { W, H } = LOGICAL;
const FONT = '"Segoe UI", "Nirmala UI", "Noto Sans Tamil", Arial';

function lines(g, text, max) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let row = '';
    for (const word of para.split(' ')) { const next = row ? row + ' ' + word : word; if (g.measureText(next).width > max && row) { out.push(row); row = word; } else row = next; }
    out.push(row);
  }
  return out;
}
function block(g, text, x, y, size, color, { max = 920, weight = 800, shadow = true, gap = 1.22 } = {}) {
  g.font = `${weight} ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const rows = lines(g, text, max);
  g.save(); if (shadow) { g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 18; g.shadowOffsetY = 3; }
  g.fillStyle = color; rows.forEach((s, i) => g.fillText(s, x, y + (i - (rows.length - 1) / 2) * size * gap, max));
  g.restore(); return rows.length * size * gap;
}
const plate = (g, x, y, w, h, r, fill) => { g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 24; g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.restore(); };
const appear = (t, a, b) => ({ k: ease((t - a) / .3), out: ease((b - t) / .22) });

export function drawCaptions(g, captions, t) {
  for (const c of captions || []) {
    if (t < c.start || t >= c.end) continue;
    const { k, out } = appear(t, c.start, c.end), y = c.position === 'top' ? 300 : c.position === 'centre' ? H / 2 : 1520;
    g.save(); g.globalAlpha = Math.min(k, out); if(!c.position || c.position==="bottom") {g.font="800 "+(c.size??56)+"px "+FONT;const h=lines(g,c.text,920).length*(c.size??56)*1.22+32;plate(g,52,y-h/2+(1-k)*26,976,h,24,"#26213de8");} block(g, c.text, W / 2, y + (1 - k) * 26, c.size ?? 56, c.color ?? '#ffffff'); g.restore();
  }
}
export function drawHud(g, huds, t, anchor) {
  for (const h of huds || []) {
    if (t < h.start || t >= h.end) continue;
    const { k, out } = appear(t, h.start, h.end);
    g.save(); g.globalAlpha = Math.min(k, out);
    const slide = (1 - k) * 60, accent = h.color || '#1f5a48';
    if (h.type === 'title') {
      const y = h.position === 'bottom' ? 1660 : h.position === 'centre' ? H / 2 : 265;
      const height = block(g, h.text, W / 2, y - slide, 76, '#fff', { weight: 900 });
      if (h.sub) {
        g.font = '800 42px ' + FONT;
        block(g, h.sub, W / 2, y + 20 + height / 2 + lines(g, h.sub, 920).length * 26 - slide, 42, '#ffe9b8');
      }
    }
    else if (h.type === 'lowerThird') { plate(g, 70 - slide, 1560, 660, h.sub ? 158 : 108, 22, accent); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = `800 56px ${FONT}`; g.fillText(h.text, 110 - slide, 1614, 590); if (h.sub) { g.font = `600 34px ${FONT}`; g.fillStyle = '#f2ead2'; g.fillText(h.sub, 110 - slide, 1680, 590); } }
    else if (h.type === 'tag') { g.font = `800 42px ${FONT}`; const w = Math.min(940, g.measureText(h.text).width + 70), y = h.position === 'bottom' ? 1600 : 190; plate(g, W / 2 - w / 2, y - 40 - slide, w, 80, 40, accent); block(g, h.text, W / 2, y - slide, 42, '#fff', { shadow: false, max: 880 }); }
    else if (h.type === 'card') { plate(g, 90, 1420 + slide, 900, 170, 30, '#fbfbf6'); g.fillStyle = accent; g.fillRect(90, 1450 + slide, 14, 110); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#2c3a36'; g.font = `800 44px ${FONT}`; g.fillText(h.text, 140, 1505 + slide, 480); g.textAlign = 'right'; g.fillStyle = accent; g.font = `900 82px ${FONT}`; g.fillText(h.value ?? '', 945, 1508 + slide, 360); }
    else if (h.type === 'counter') { const v = Math.round((h.from ?? 0) + ((h.to ?? 100) - (h.from ?? 0)) * ease((t - h.start) / ((h.end - h.start) * .7))); block(g, `${h.prefix ?? ''}${v.toLocaleString('en-IN')}${h.suffix ?? ''}`, W / 2, 330, 140, '#fff', { weight: 900 }); if (h.text) block(g, h.text, W / 2, 450, 44, '#ffe9b8'); }
    else if (h.type === 'speech') {
      const p = anchor(h.actor); if (p) {
        g.font = `700 46px ${FONT}`; const rows = lines(g, h.text, 620), w = Math.min(700, Math.max(...rows.map(s => g.measureText(s).width)) + 80), hh = rows.length * 58 + 52;
        const x = clamp(p.x + 60, w / 2 + 30, W - w / 2 - 30), y = clamp(p.y - 150 - hh / 2, hh / 2 + 140, H - hh);
        plate(g, x - w / 2, y - hh / 2, w, hh, 36, '#ffffff'); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 34, y + hh / 2 - 2); g.lineTo(clamp(p.x + 10, x - w / 2 + 30, x + w / 2 - 30), y + hh / 2 + 44); g.lineTo(x + 16, y + hh / 2 - 2); g.fill();
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#14181d'; rows.forEach((s, i) => g.fillText(s, x, y + (i - (rows.length - 1) / 2) * 58, w - 40));
      }
    }
    g.restore();
  }
}
// k: 0 at the start of the incoming scene, 1 when the transition is complete. prev: canvas of the outgoing frame
export function drawTransition(g, type, k, prev) {
  if (k >= 1 || type === 'cut') return;
  g.save();
  if (type === 'fade' || type === 'dipWhite') { g.globalAlpha = 1 - ease(k); g.fillStyle = type === 'fade' ? '#000' : '#fff'; g.fillRect(0, 0, W, H); }
  else if (prev && type === 'crossfade') { g.globalAlpha = 1 - ease(k); g.drawImage(prev, 0, 0, W, H); }
  else if (prev && type === 'wipe') { const x = ease(k) * W; g.beginPath(); g.rect(x, 0, W - x, H); g.clip(); g.drawImage(prev, 0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x, 0, 8, H); }
  else if (prev && type === 'iris') { g.beginPath(); g.rect(0, 0, W, H); g.arc(W / 2, H / 2, ease(k) * 1150, 0, Math.PI * 2, true); g.clip('evenodd'); g.drawImage(prev, 0, 0, W, H); }
  g.restore();
}
