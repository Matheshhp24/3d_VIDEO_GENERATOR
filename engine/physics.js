// Closed-form motion only (no integration), so any frame can be computed on its own.
import * as THREE from 'three';

export function createRain(scene, quality) {
  const n = Math.round(2600 * Math.min(1.4, quality.detail));
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.004, .26, .004), new THREE.MeshBasicMaterial({ color: '#c9d8ea', transparent: true, opacity: .38, depthWrite: false }), n);
  mesh.frustumCulled = false; mesh.visible = false; mesh.userData.noAO = true; scene.add(mesh);
  const o = new THREE.Object3D(), rnd = i => { const x = Math.sin(i * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };
  return {
    update(t, centre, on) {
      mesh.visible = on; if (!on) return;
      for (let i = 0; i < n; i++) { const y = 6 - ((rnd(i) * 6 + t * (7.5 + rnd(i + 1) * 2)) % 6); o.position.set(centre.x + (rnd(i + 2) - .5) * 14, y, centre.z + (rnd(i + 3) - .5) * 14); o.rotation.z = .07; o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
