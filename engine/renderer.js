// Owns the WebGL renderer, camera, post chain, floor reflections, and the 2D canvas that gets encoded.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { createComposer } from './postprocessing.js';

export const LOGICAL = { W: 1080, H: 1920 };   // overlays are authored in these units at every resolution

function reflectorPlane(size) {
  const shader = {
    name: 'FloorReflection',
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, strength: { value: .2 } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 u; varying vec3 w; void main(){ u = textureMatrix * vec4(position,1.0); w = (modelMatrix*vec4(position,1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float strength; varying vec4 u; varying vec3 w;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3,289.1)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float ripple = n(w.xz*9.0) - 0.5, patches = smoothstep(0.25, 0.75, n(w.xz*0.9));
        vec4 c = vec4(0.0); for (int i=-2;i<=2;i++) c += texture2DProj(tDiffuse, u + vec4(ripple*0.012 + float(i)*0.0035, float(i)*0.007, 0.0, 0.0)*u.w);
        gl_FragColor = vec4(c.rgb/5.0, strength * (0.35 + 0.65*patches));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  };
  const m = new Reflector(new THREE.PlaneGeometry(40, 40), { textureWidth: size, textureHeight: size * 2, shader, multisample: 0 });
  m.material.transparent = true; m.material.depthWrite = false; m.rotation.x = -Math.PI / 2; m.position.y = .014; m.userData.noAO = true;
  return m;
}

export function createRenderer(quality) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(quality.width, quality.height);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, quality.width / quality.height, .03, 400);
  const out = document.createElement('canvas'); out.width = quality.width; out.height = quality.height; out.style.height = '100vh'; document.body.appendChild(out);
  const g = out.getContext('2d');
  const composer = createComposer(renderer, scene, camera, quality);
  let mirror = null;
  if (quality.reflections) { mirror = reflectorPlane(quality.reflections); mirror.visible = false; scene.add(mirror); }

  function draw({ eye, at, fov, focus, aperture, frame, shafts, sunDir, warmth, reflect }) {
    camera.position.copy(eye); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(at); camera.updateMatrixWorld();
    if (mirror) { mirror.visible = reflect > 0; mirror.material.uniforms.strength.value = reflect; }
    const s = sunDir.clone().applyQuaternion(camera.quaternion.clone().invert());
    composer.render({ focus, aperture, frame, shafts, warmth, sun: new THREE.Vector2(s.x, Math.max(.2, s.y)).normalize() });
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(renderer.domElement, 0, 0);
    g.setTransform(quality.width / LOGICAL.W, 0, 0, quality.height / LOGICAL.H, 0, 0);
  }
  // world point -> logical overlay coordinates
  const project = p => { const v = p.clone().project(camera); return { x: (v.x + 1) / 2 * LOGICAL.W, y: (1 - v.y) / 2 * LOGICAL.H, visible: v.z < 1 }; };
  return { renderer, scene, camera, out, g, draw, project };
}
