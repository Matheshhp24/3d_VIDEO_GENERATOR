// Ambient occlusion, depth of field, bloom, tone mapping, then grade / vignette / haze / film grain.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const Grade = {
  uniforms: { tDiffuse: { value: null }, seed: { value: 0 }, grain: { value: .02 }, vignette: { value: .28 }, warmth: { value: 0 }, saturation: { value: .97 }, shafts: { value: 0 }, sun: { value: new THREE.Vector2(0, 1) } },
  vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float seed, grain, vignette, warmth, saturation, shafts; uniform vec2 sun; varying vec2 v;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, v).rgb;
      float l = dot(c, vec3(0.2126,0.7152,0.0722));
      c = mix(vec3(l), c, saturation);
      c = mix(c, c*c*(3.0-2.0*c), 0.16);                       // gentle filmic contrast
      c += (1.0 - l) * vec3(-0.012, 0.004, 0.022);             // cool shadows
      c += l * vec3(0.022, 0.006, -0.018) * (1.0 + warmth);    // warm highlights
      if (shafts > 0.0) {
        vec2 p = v - (vec2(0.5) + sun*0.75); float d = length(p), a = atan(p.y, p.x);
        float rays = 0.55 + 0.25*sin(a*23.0) + 0.2*sin(a*41.0+1.7);
        c += vec3(1.0,0.82,0.55) * shafts * rays * smoothstep(1.35, 0.2, d) * 0.07 * (1.0 - l*0.6);
      }
      vec2 q = (v - 0.5) * vec2(0.82, 1.0);
      c *= 1.0 - vignette * smoothstep(0.28, 0.78, length(q));
      c += (h(v*vec2(1080.0,1920.0) + seed) - 0.5) * grain * (1.0 - l*0.5);
      gl_FragColor = vec4(c, 1.0);
    }`,
};

export function createComposer(renderer, scene, camera, quality) {
  const W = quality.width, H = quality.height;
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: quality.msaa }));
  composer.addPass(new RenderPass(scene, camera));
  let ao = null, dof = null;
  if (quality.ao) {
    ao = new GTAOPass(scene, camera, W, H);
    ao.updateGtaoMaterial({ radius: .32, distanceExponent: 1, thickness: 1, samples: quality.ao });
    ao.blendIntensity = .9;
    // cut-out leaves, glass, sprites and sky would darken the occlusion buffer: leave them out of it
    const base = ao._overrideVisibility.bind(ao);
    ao._overrideVisibility = () => { base(); scene.traverse(o => { if (o.visible && (o.isSprite || o.userData.noAO || (o.isMesh && !Array.isArray(o.material) && (o.material.transparent || (o.material.alphaTest > 0 && !o.isSkinnedMesh))))) { o.visible = false; ao._visibilityCache.push(o); } }); };
    composer.addPass(ao);
  }
  if (quality.dof) { dof = new BokehPass(scene, camera, { focus: 4, aperture: .002, maxblur: .007 }); composer.addPass(dof); }
  if (quality.bloom) composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), .22, .5, 1.7));
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(Grade); composer.addPass(grade);
  if (!quality.grain) grade.uniforms.grain.value = 0;

  return {
    render({ focus, aperture, frame, shafts, sun, warmth }) {
      if (dof) { dof.uniforms.focus.value = focus; dof.uniforms.aperture.value = .0017 * aperture; dof.uniforms.maxblur.value = .0075 * Math.min(1, aperture); dof.uniforms.aspect.value = camera.aspect; }
      grade.uniforms.seed.value = (frame % 997) * .013; grade.uniforms.shafts.value = shafts; grade.uniforms.sun.value.copy(sun); grade.uniforms.warmth.value = warmth;
      composer.render();
    },
  };
}
