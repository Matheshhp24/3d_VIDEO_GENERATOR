// Particle effects, scene transitions and HUD element types.
// An effect's build(ctx) returns { group, update(t) } where t is seconds since it started (pure function of t).
export function registerEffects(r) {
  const sprites = (ctx, n, material, place) => {
    const group = new ctx.THREE.Group();
    const list = Array.from({ length: n }, () => { const m = new ctx.THREE.Sprite(material.clone()); group.add(m); return m; });
    return { group, update: t => list.forEach((s, i) => place(s, i, t)) };
  };
  const soft = ctx => ctx.kit.canvasTexture(128, 128, g => { const q = g.createRadialGradient(64, 64, 2, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const puff = (color, rise, size, opacity) => ctx => {
    const rnd = ctx.kit.rnd, mat = new ctx.THREE.SpriteMaterial({ map: soft(ctx), color, transparent: true, depthWrite: false });
    return sprites(ctx, 18, mat, (s, i, t) => {
      const k = (t * .4 + i / 18) % 1; s.position.set((rnd(i) - .5) * .12 * (1 + k * 3), k * rise, (rnd(i + 7) - .5) * .12);
      s.scale.setScalar(size * (.35 + k)); s.material.opacity = Math.sin(k * Math.PI) * opacity * Math.min(1, t * 3);
    });
  };
  r.effect.register('steam', { build: puff('#ffffff', .45, .14, .3) });
  r.effect.register('smoke', { build: puff('#777a80', 1.3, .5, .4) });
  r.effect.register('dust', { build: puff('#c7a982', .5, .7, .3) });
  r.effect.register('sparkle', { build: ctx => {
    const rnd = ctx.kit.rnd, mat = new ctx.THREE.SpriteMaterial({ map: soft(ctx), color: '#ffe9a0', transparent: true, depthWrite: false, blending: ctx.THREE.AdditiveBlending });
    return sprites(ctx, 24, mat, (s, i, t) => { const k = (t * 1.2 + rnd(i)) % 1, a = rnd(i + 3) * 6.28; s.position.set(Math.cos(a) * k * .5, (rnd(i + 5) - .3) * k * .7, Math.sin(a) * k * .5); s.scale.setScalar(.06 * (1 - k)); s.material.opacity = 1 - k; });
  } });
  r.effect.register('confetti', { build: ctx => {
    const { THREE } = ctx, rnd = ctx.kit.rnd, N = 180;
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(.025, .045), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .6 }), N);
    const o = new THREE.Object3D(), cols = ['#e5484d', '#f5a524', '#3e9b4f', '#3b7ddd', '#8e5bd9'];
    for (let i = 0; i < N; i++) mesh.setColorAt(i, new THREE.Color(cols[i % 5]));
    mesh.frustumCulled = false;
    const group = new THREE.Group(); group.add(mesh);
    return { group, update: t => { for (let i = 0; i < N; i++) { const a = rnd(i) * 6.28, v = .4 + rnd(i + 1), y = (rnd(i + 2) * 2.2 + .8) * t - 1.9 * t * t; o.position.set(Math.cos(a) * v * Math.min(t, 1.4), Math.max(-1.3, y), Math.sin(a) * v * Math.min(t, 1.4)); o.rotation.set(t * 7 * rnd(i + 3), t * 5 * rnd(i + 4), i); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); } mesh.instanceMatrix.needsUpdate = true; } };
  } });
}
export function registerTransitions(r) {
  for (const n of ['cut', 'fade', 'dipWhite', 'crossfade', 'wipe', 'iris']) r.transition.register(n, {});
}
export function registerHud(r) {
  r.hud.register('title', { description: 'large centred headline (text, sub)' });
  r.hud.register('lowerThird', { description: 'name strip near the bottom (text, sub)' });
  r.hud.register('tag', { description: 'small rounded label (text)' });
  r.hud.register('card', { description: 'white card with a label and a big value (text, value)' });
  r.hud.register('speech', { description: 'speech bubble above a character (text, actor)' });
  r.hud.register('counter', { description: 'number that counts up (text, from, to, prefix, suffix)' });
}
