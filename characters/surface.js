import * as THREE from 'three';

// Anatomical tint in the MakeHuman bind space, independent of outfit and lighting.
export function complexion(mesh){
  const g=mesh.geometry=mesh.geometry.clone(), p=g.attributes.position;
  const colors=new Float32Array(3*p.count).fill(1);
  for(let i=0;i<p.count;i++){
    const x=Math.abs(p.getX(i)), y=p.getY(i), z=p.getZ(i);
    if(y<153||z<1)continue;
    const front=THREE.MathUtils.smoothstep(z,1,8);
    const zone=(u,v,w,h)=>front*Math.exp(-(((x-u)/w)**2+((y-v)/h)**2));
    const cheek=zone(4.5,165.6,2.65,1.85)+.6*zone(0,165,1.35,1.4);
    const eye=zone(3.1,168.4,2.5,1.32);
    const jaw=zone(2.2,160,5.7,2.4)+.46*zone(5,162.7,2,2.2);
    const lip=zone(0,162.4,2.1,.63);
    colors.set([1+.066*cheek-.16*eye-.22*jaw,1-.094*cheek-.20*eye-.18*jaw-.12*lip,1-.063*cheek-.15*eye-.105*jaw-.075*lip],3*i);
  }
  g.setAttribute('color',new THREE.BufferAttribute(colors,3));
  mesh.material.vertexColors=true;
}

// Short tapered locks follow the exact skin weights of their roots.
export function flyaways(hair){
  const {position:p,skinIndex:ids,skinWeight:weights}=hair.geometry.attributes;
  if(!ids||!weights||!hair.skeleton)return ()=>{};
  const xyz=[],bones=[],influence=[],colors=[],indices=[],roots=[];
  let state=67201;
  const rand=()=>((state=Math.imul(1664525,state)+1013904223)>>>0)/4294967296;
  for(let i=0;i<3200;i++){
    const r=Math.floor(rand()*p.count), root=new THREE.Vector3().fromBufferAttribute(p,r);
    if(root.y<169)continue;
    const n=root.clone().sub(new THREE.Vector3(0,168,2)).normalize();
    const dir=new THREE.Vector3(.48+rand()*.5,-.45+rand()*.35,-1);
    dir.addScaledVector(n,-dir.dot(n)).normalize();
    const side=n.clone().cross(dir), length=.48+rand()*1.42, width=.018+.026*rand();
    const hue=.014+rand()**3*.046, start=xyz.length/3;
    roots.push(r);
    for(let k=0;k<=3;k++){
      const t=k/3;
      for(const sign of [-1,1]){
        xyz.push(...dir.clone().multiplyScalar(t*length).addScaledVector(n,-.065+.26*Math.sin(t*2.3)).addScaledVector(side,sign*width*(1-.95*t)).toArray());
        colors.push(hue,hue*.75,hue*.62);
        bones.push(ids.getX(r),ids.getY(r),ids.getZ(r),ids.getW(r));
        influence.push(weights.getX(r),weights.getY(r),weights.getZ(r),weights.getW(r));
      }
      const j=start+2*k;
      if(k)indices.push(j-2,j-1,j,j,j-1,j+1);
    }
  }
  if(!roots.length)return ()=>{};
  const g=new THREE.BufferGeometry(), pos=new THREE.Float32BufferAttribute(xyz,3);
  g.setIndex(indices);
  g.setAttribute('position',pos);
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(bones,4));
  g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(influence,4));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const locks=new THREE.SkinnedMesh(g,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.59}));
  locks.frustumCulled=false;
  hair.add(locks);
  locks.bind(hair.skeleton,hair.bindMatrix);
  function update(loads){
    roots.forEach((r,i)=>{
      const load=loads?.[i%8];
      for(let k=0;k<8;k++){
        const j=i*8+k, bend=load?36*(k>>1)/3:0;
        pos.setXYZ(j,p.getX(r)+xyz[j*3]+bend*(load?.[0]||0),p.getY(r)+xyz[j*3+1],p.getZ(r)+xyz[j*3+2]+bend*(load?.[2]||0));
      }
    });
    pos.needsUpdate=true;
  }
  update();
  g.computeVertexNormals();
  return update;
}
