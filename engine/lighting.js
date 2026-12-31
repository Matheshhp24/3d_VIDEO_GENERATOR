// Sun, sky, image-based lighting, fog and exposure from a lighting preset (optionally blended).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const RAD = Math.PI / 180;
const kelvin = k => {
  const t = k / 100, c = v => Math.max(0, Math.min(255, v)) / 255;
  const r = t <= 66 ? 255 : 329.7 * (t - 60) ** -.1332, g = t <= 66 ? 99.47 * Math.log(t) - 161.1 : 288.1 * (t - 60) ** -.0755, b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5 * Math.log(t - 10) - 305;
  return new THREE.Color().setRGB(c(r), c(g), c(b), THREE.SRGBColorSpace);
};
const dirOf = (az, el) => new THREE.Vector3(Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), Math.cos(az * RAD) * Math.cos(el * RAD));

export function blendPresets(a, b, k) {
  const out = { ...(k < .5 ? a : b) };
  for (const key of ['sunK', 'sun', 'azimuth', 'elevation', 'hemi', 'env', 'exposure', 'fog', 'lamps', 'shafts']) out[key] = a[key] + (b[key] - a[key]) * k;
  for (const key of ['top', 'horizon']) out[key] = '#' + new THREE.Color(a[key]).lerp(new THREE.Color(b[key]), k).getHexString();
  return out;
}

export function createLighting(renderer, scene, quality, assets) {
  const sun = new THREE.DirectionalLight('#fff', 2);
  sun.castShadow = true; sun.shadow.mapSize.set(quality.shadowMap, quality.shadowMap);
  sun.shadow.bias = -.00025; sun.shadow.normalBias = .025; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 });
  const rim = new THREE.DirectionalLight('#bcd4ff', .6), hemi = new THREE.HemisphereLight('#cfe2ff', '#8a735a', .7);
  const fill = [new THREE.PointLight('#fff2dc', 0, 9, 1.6), new THREE.PointLight('#ffdfb0', 0, 9, 1.6)];
  scene.add(sun, sun.target, rim, rim.target, hemi, ...fill);
  scene.fog = new THREE.FogExp2('#ffffff', 0);

  const skyUniforms = { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunColor: { value: new THREE.Color() }, clouds: { value: .35 }, time: { value: 0 } };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: skyUniforms, fog: false,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top, horizon, sunDir, sunColor; uniform float clouds, time; varying vec3 d;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=0.5; } return s; }
      void main(){
        float y = clamp(d.y, 0.0, 1.0);
        vec3 c = mix(horizon, top, pow(y, 0.55));
        vec2 uv = d.xz / (d.y + 0.18) * 1.3 + vec2(time*0.006, 0.0);
        float cl = smoothstep(0.52, 0.85, fbm(uv)) * clouds * smoothstep(0.0, 0.12, d.y);
        c = mix(c, mix(horizon, vec3(1.0), 0.65), cl);
        float s = max(dot(normalize(d), sunDir), 0.0);
        c += sunColor * (pow(s, 600.0) * 6.0 + pow(s, 12.0) * 0.18);
        if (d.y < 0.0) c = mix(horizon, horizon * 0.35, clamp(-d.y*3.0, 0.0, 1.0));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 24), skyMat); sky.frustumCulled = false; sky.userData.noAO = true; scene.add(sky);

  const pmrem = new THREE.PMREMGenerator(renderer), envCache = new Map();
  let room = null;
  function environment(p, name) {
    const hdr = assets.hdri(name);
    if (hdr) return envCache.get(name) || envCache.set(name, pmrem.fromEquirectangular(hdr).texture).get(name);
    if (p.indoor) return room ||= pmrem.fromScene(new RoomEnvironment(), .04).texture;
    if (!envCache.has(name)) {
      const s = new THREE.Scene(), m = skyMat.clone(); m.uniforms = THREE.UniformsUtils.clone(skyUniforms); setSky(m.uniforms, p, 0);
      s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), m));
      envCache.set(name, pmrem.fromScene(s, .02).texture);
    }
    return envCache.get(name);
  }
  function setSky(u, p, t) {
    u.top.value.set(p.top); u.horizon.value.set(p.horizon); u.sunDir.value.copy(dirOf(p.azimuth, p.elevation));
    u.sunColor.value.copy(kelvin(p.sunK)).multiplyScalar(Math.min(1.2, p.sun / 2)); u.clouds.value = p.weather === 'rain' ? .95 : p.sun < 1.2 && p.elevation > 45 && p.hemi > 1 ? .8 : p.lamps > .9 ? .15 : .45; u.time.value = t;
  }

  // centre: where shadows are needed this frame
  function apply(p, name, centre, t) {
    const d = dirOf(p.azimuth, p.elevation);
    sun.color.copy(kelvin(p.sunK)); sun.intensity = p.sun;
    sun.position.copy(centre).addScaledVector(d, 22); sun.target.position.copy(centre); sun.target.updateMatrixWorld();
    rim.intensity = p.indoor ? .5 : .35 + (p.lamps > .9 ? .3 : 0); rim.position.copy(centre).add(new THREE.Vector3(-d.x * 8, 5, -8)); rim.target.position.copy(centre); rim.target.updateMatrixWorld();
    hemi.intensity = p.hemi; hemi.color.set(p.horizon).lerp(new THREE.Color('#ffffff'), .35);
    fill.forEach((f, i) => { f.intensity = p.indoor ? p.lamps * 2.2 : p.lamps * (i ? 5 : 3.5) + Math.min(1,p.hemi)*(i ? 1.6 : 4.3); f.position.set(centre.x + (i ? 2 : -2), 2.6, centre.z + (i ? -1.6 : 1.4)); f.color.set(i ? '#ffd9a4' : p.indoor ? '#fff2dc' : p.lamps>.75 ? '#ffc77a' : '#fff6ec'); });
    setSky(skyUniforms, p, t);
    sky.visible = !p.indoor; sky.position.set(centre.x, 0, centre.z);
    scene.background = new THREE.Color(p.indoor ? p.top : p.horizon);
    scene.environment = environment(p, name); scene.environmentIntensity = p.env;
    scene.fog.color.set(p.horizon); scene.fog.density = p.fog;
    renderer.toneMappingExposure = p.exposure;
    return { sunDir: d };
  }
  // One static local probe per set and lighting preset. Keep moving actors and
  // the planar reflector out of the capture to avoid ghosts and recursion.
  const probes = new Map();
  function probe(group, name) {
    if (!quality.reflections) return;
    const key = group.uuid + name;
    if (!probes.has(key)) {
      const hidden = scene.children.filter(o => o.visible && o !== group && o !== sky && !o.isLight);
      group.traverse(o => {
        if (o.material?.userData?.localProbe) {
          o.material.envMap = null;
          o.material.needsUpdate = true;
        }
      });
      hidden.forEach(o => { o.visible = false; });
      try {
        probes.set(key, pmrem.fromScene(scene, 0, .08, 250, {
          size: quality.reflections / 4, position: new THREE.Vector3(0, 1.55, 0)
        }));
      } finally {
        hidden.forEach(o => { o.visible = true; });
      }
    }
    group.traverseVisible(o => { if (o.isMesh) localReflection(o.material, probes.get(key).texture); });
    for (const child of scene.children) {
      if (child.visible && child !== group && child.isGroup) child.traverseVisible(o => {
        if (o.isMesh) localReflection(o.material, probes.get(key).texture);
      });
    }
  }
  function localReflection(m, texture) {
    if (!m?.isMeshStandardMaterial || m.roughness > .42 || m.envMap === texture) return;
    if (!m.envMap) m.needsUpdate = true;
    m.userData.localProbe = true;
    m.envMap = texture;
    m.envMapIntensity = .8;
  }
  return { sun, apply, probe };
}
