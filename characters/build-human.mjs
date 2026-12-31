// Offline MakeHuman adapter. The motion rig contributes bind transforms only.
// Run from the project root after unpacking the CC0 assets in output/mh.
import * as T from 'three';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {Document,NodeIO} from '@gltf-transform/core';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
const dir='output/mh/', out=process.argv.includes('--stage')?'output/human-build/':'assets/humans/';
fs.mkdirSync(out,{recursive:true});
const read=p=>fs.readFileSync(dir+p,'utf8');
const vec=(...p)=>new T.Vector3(...p), quat=()=>new T.Quaternion();
globalThis.window={URL:globalThis.URL};
T.TextureLoader.prototype.load=()=>new T.Texture();
const buf=fs.readFileSync('assets/av/Male_Adult_11.fbx');
const ref=new FBXLoader().parse(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'');
ref.updateMatrixWorld(true);
const bones=[];ref.traverse(b=>{if(b.isBone) bones.push(b)});
const joint=name=>ref.getObjectByName('Bip01_'+name);
const at=name=>joint(name).getWorldPosition(vec());
const weights=JSON.parse(read('weights.default.json')).weights;
function obj(file) {
  const points=[],uv=[],faces=[],groups={};
  let group='body';
  for(const line of read(file+'.obj').split(/\r?\n/)){
    const [op,...args]=line.trim().split(/\s+/);
    if(op==='v')points.push(vec(...args.map(Number)));
    if(op==='vt')uv.push(args.slice(0,2).map(Number));
    if(op==='g')group=args[0];
    if(op==='f'){
      const face=args.map(x=>x.split('/').slice(0,2).map(i=>Number(i)-1));
      if(file!=='base'||group==='body')faces.push(face);
      for(const [i] of face)(groups[group]??=new Set()).add(i);
    }
  }
  return {points,uv,faces,groups};
}
const base=obj('base');
const targets={};
function target(key){
  if(!targets[key]){
    const data=gunzipSync(fs.readFileSync(dir+key+'.target.gz')).toString();
    const result=[];
    for(const line of data.split('\n')){
      const [i,x,y,z]=line.trim().split(/\s+/).map(Number);
      if(Number.isFinite(z))result[i]=vec(x,y,z);
    }
    targets[key]=result;
  }
  return targets[key];
}
const shapes={JawOpen:'mouth-open',MouthPucker:'mouth-pursing',MouthClose:'mouth-compression',MouthSmile:'mouth-corner-puller',MouthFrown:'mouth-depression',MouthStretch:'mouth-retraction'};
for(const side of ['Left','Right']){
  const s=side.toLowerCase();
  for(const [key,name] of Object.entries({EyeBlink:'eye-'+s+'-closure',EyeWide:'eye-'+s+'-opened-up',EyeSquint:'eye-'+s+'-slit',BrowDown:'eyebrows-'+s+'-down',BrowOuterUp:'eyebrows-'+s+'-extern-up',Inner:'eyebrows-'+s+'-inner-up'}))shapes[key+side]=name;
}
function proxy(name,p,hidden) {
  const mesh=obj(name);
  const source=read(name+'.mhclo').replaceAll('\r','');
  const [meta,verts]=source.split(/\nverts\s+0\s*\n/);
  const scale=['x','y','z'].map((axis,i)=>{
    const row=meta.split('\n').find(x=>x.startsWith(axis+'_scale '));
    if(!row)return 1;
    const [,a,b,c]=row.split(/\s+/);
    return Math.abs(p[a].getComponent(i)-p[b].getComponent(i))/Number(c);
  });
  const [table,mask]=verts.split(/\ndelete_verts\s*\n/);
  if(mask)for(const m of mask.matchAll(/(\d+)(?:\s*-\s*(\d+))?/g)){
    for(let i=+m[1];i<=+(m[2]||m[1]);i++)hidden.add(i);
  }
  const rows=table.trim().split('\n').filter(l=>/^\s*\d/.test(l)).map(l=>l.trim().split(/\s+/).map(Number));
  mesh.refs=mesh.points.map((_,i)=>{
    const r=rows[i]; if(!p[r[0]]) throw Error(JSON.stringify([name,i,r,p.length]));
    return r.length===1?[[r[0],1]]:r.slice(0,3).map((v,j)=>[v,r[3+j]]);
  });
  mesh.points=mesh.refs.map((refs,i)=>{
    const result=vec();
    for(const [j,w] of refs)result.addScaledVector(p[j],w);
    if(rows[i].length>=9)result.add(vec(...rows[i].slice(6,9)).multiply(vec(...scale)));
    return result;
  });
  return mesh;
}
function fit(p) {
  const centre=name=>{
    const ids=base.groups['joint-'+name], sum=vec();
    for(const i of ids)sum.add(p[i]);
    return sum.multiplyScalar(1/ids.size);
  };
  const eye=centre('l-eye').lerp(centre('r-eye'),.5);
  const eyeTarget=at('LEye').lerp(at('REye'),.5);
  const transforms={};
  function segment(name,a,b,A,B,rotation=null){
    const start=centre(a),d=centre(b).sub(start),end=at(B).sub(at(A));
    const q=rotation||quat().setFromUnitVectors(d.clone().normalize(),end.clone().normalize());
    const scale=T.MathUtils.clamp(end.length()/d.length(),8.4,11.6);
    transforms[name]=v=>v.clone().sub(start).applyQuaternion(q).multiplyScalar(scale).add(at(A));
  }
  const pelvis=centre('pelvis'),neck=centre('neck');
  const trunk=v=>v.clone().sub(pelvis).multiply(vec(10.4,63/(neck.y-pelvis.y),10)).add(at('Pelvis'));
  transforms.Head=v=>v.clone().sub(eye).multiplyScalar(10.2).add(eyeTarget);
  transforms.Neck=v=>trunk(v).lerp(transforms.Head(v),T.MathUtils.smoothstep(v.y,neck.y,eye.y-.5));
  for(const side of ['L','R']){
    const s=side.toLowerCase()+'-', prefix=side+'_';
    segment(prefix+'UpperArm',s+'shoulder',s+'elbow',prefix+'UpperArm',prefix+'Forearm');
    segment(prefix+'Forearm',s+'elbow',s+'hand',prefix+'Forearm',prefix+'Hand');
    segment(prefix+'Thigh',s+'upper-leg',s+'knee',prefix+'Thigh',prefix+'Calf');
    segment(prefix+'Calf',s+'knee',s+'ankle',prefix+'Calf',prefix+'Foot');
    const ankle=centre(s+'ankle');
    transforms[prefix+'Foot']=v=>v.clone().sub(ankle).multiplyScalar(10).add(at(prefix+'Foot'));
    function basis(wrist,index,pinky) {
      const x=index.clone().lerp(pinky,.5).sub(wrist).normalize();
      const y=index.clone().sub(pinky).cross(x).normalize();
      return quat().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,x.clone().cross(y)));
    }
    const handRotation=basis(at(prefix+'Hand'),at(prefix+'Finger1'),at(prefix+'Finger4')).multiply(
      basis(centre(s+'hand'),centre(s+'finger-2-1'),centre(s+'finger-5-1')).invert());
    segment(prefix+'Hand',s+'hand',s+'finger-3-1',prefix+'Hand',prefix+'Finger2',handRotation);
    for(let d=0;d<5;d++){
      const dest=prefix+'Finger'+d,src=s+'finger-'+(d+1)+'-';
      for(let j=0;j<3;j++){
        const name=dest+(j||''),anchor=centre(src+(j+1));
        const dir=centre(src+(j+2)).sub(anchor).normalize().applyQuaternion(handRotation);
        const axis=vec(1,0,0).applyQuaternion(joint(name).getWorldQuaternion(quat()));
        const rot=quat().setFromUnitVectors(dir,axis).multiply(handRotation), origin=at(name);
        transforms[name]=v=>v.clone().sub(anchor).applyQuaternion(rot).multiplyScalar(9.8).add(origin);
      }
    }
  }
  function mapped(n) {
    const [key,s]=n.split('.'),prefix=s+'_';
    const finger=key.match(/^finger(\d)-(\d)/);
    if(finger)return prefix+'Finger'+(+finger[1]-1)+((+finger[2]-1)||'');
    for(const [from,to] of Object.entries({upperarm:'UpperArm',lowerarm:'Forearm',metacarpal:'Hand',wrist:'Hand',upperleg:'Thigh',lowerleg:'Calf',foot:'Foot',toe:'Foot',shoulder:'Clavicle',clavicle:'Clavicle'}))
      if(key.startsWith(from))return prefix+to;
    if(key.startsWith('neck'))return 'Neck';
    return ({root:'Pelvis',pelvis:'Pelvis',spine05:'Pelvis',spine04:'Spine',spine03:'Spine1',spine02:'Spine2',spine01:'Spine2',breast:'Spine2'})[key]||'Head';
  }
  const skin=p.map(()=>({}));
  for(const [key,rows] of Object.entries(weights)){
    const name=mapped(key);
    for(const [i,w] of rows)skin[i][name]=(skin[i][name]||0)+w;
  }
  return (v,refs,part)=>{
    const mix={};
    for(const [i,w] of refs)for(const [key,k] of Object.entries(skin[i]))mix[key]=(mix[key]||0)+k*w;
    if(['Hair','Brows','Teeth','Eyes'].includes(part)){for(const key in mix)delete mix[key];mix.Head=1;}
    const list=Object.entries(mix).filter(([,w])=>w>0).sort((a,b)=>b[1]-a[1]).slice(0,4);
    if(!list.length)list.push([v.y>5?'Head':'Pelvis',1]);
    const sum=list.reduce((a,b)=>a+b[1],0), pos=vec(), joints=[0,0,0,0], values=[0,0,0,0];
    list.forEach(([name,w],i)=>{
      pos.addScaledVector((transforms[name]||trunk)(v),w/sum);
      joints[i]=bones.indexOf(joint(part==='Eyes'?(v.x>0?'LEye':'REye'):name));values[i]=w/sum;
      if(joints[i]<0)throw Error(name);
    });
    return {pos,joints,values};
  };
}
async function build(id,ancestry,age,suit,style,skinFile) {
  const p=base.points.map(v=>v.clone());
  const morph=(name,w)=>target(name).forEach((v,i)=>p[i].addScaledVector(v,w));
  for(const [stage,w] of [['young',1-age],['old',age]]){
    ['asian','african','caucasian'].forEach((key,i)=>morph(key+'-male-'+stage,ancestry[i]*w));
    morph('universal-male-'+stage+'-averagemuscle-averageweight',w);
  }
  const doc=new Document(),scene=doc.createScene(), buffer=doc.createBuffer();
  const data=(type,arr,ctor=Float32Array)=>doc.createAccessor().setType(type).setArray(new ctor(arr)).setBuffer(buffer);
  const nodes=bones.map(b=>doc.createNode(b.name).setTranslation(b.position.toArray()).setRotation(b.quaternion.toArray()).setScale(b.scale.toArray()));
  const skin=doc.createSkin();
  bones.forEach((b,i)=>{(b.parent.isBone?nodes[bones.indexOf(b.parent)]:scene).addChild(nodes[i]);skin.addJoint(nodes[i]);});
  skin.setInverseBindMatrices(data('MAT4',bones.flatMap(b=>b.matrixWorld.clone().invert().toArray())));
  const hidden=new Set(), suitName='male_casualsuit0'+suit, hairName='short0'+style;
  const partPaths={Outfit:'clothes/'+suitName+'/'+suitName,Shoes:'clothes/shoes02/shoes02',Eyes:'eyes/high-poly/high-poly',Brows:'eyebrows/eyebrow003/eyebrow003',Teeth:'teeth/teeth_base/teeth_base',Hair:'hair/'+hairName+'/'+hairName};
  const parts={};
  for(const [part,path] of Object.entries(partPaths))parts[part]=proxy(path,p,hidden);
  parts.Skin={...base,points:p};
  const convert=fit(p);
  const textures={Outfit:partPaths.Outfit+'_diffuse',Shoes:partPaths.Shoes+'_diffuse',Skin:skinFile,Hair:partPaths.Hair+'_diffuse',Eyes:'eyes/materials/brown_eye',Brows:partPaths.Brows,Teeth:'teeth/teeth_base/teeth'};
  const images={};
  function image(key){
    if(images[key])return images[key];
    const path=dir+key+'.png', jpg=!/hair|eyebrow|eyes/.test(key);
    const file=dir+key.split('/').pop()+(jpg?'.jpg':'.png');
    if(!fs.existsSync(file)){
      if(jpg)execFileSync('ffmpeg',['-y','-v','error','-i',path,'-vf','scale=min(3072\\,iw):-2','-q:v','2',file]);
      else fs.copyFileSync(path,file);
    }
    const texture=doc.createTexture().setMimeType(jpg?'image/jpeg':'image/png').setImage(fs.readFileSync(file));
    return images[key]=texture;
  }
  for(const [part,mesh] of Object.entries(parts)){
    const source=mesh.points.map((v,i)=>convert(v,mesh.refs?.[i]||[[i,1]],part));
    const idx=[],uv=[],positions=[],js=[],ws=[],order=[],unique=new Map();
    const smooth=source.map(()=>vec());
    const expand=([vi,ti])=>{
      const key=vi+':'+ti;
      if(!unique.has(key)){
        const {pos,joints,values}=source[vi];
        unique.set(key,order.length);order.push(vi);positions.push(...pos.toArray());
        uv.push(mesh.uv[ti][0],1-mesh.uv[ti][1]);js.push(...joints);ws.push(...values);
      }
      return unique.get(key);
    };
    for(const face of mesh.faces){
      if(part==='Skin' && face.every(([i])=>hidden.has(i)))continue;
      for(let i=2;i<face.length;i++){
        const f=[face[0],face[i-1],face[i]];
        const [a,b,c]=f.map(([j])=>source[j].pos);
        const normal=b.clone().sub(a).cross(c.clone().sub(a));
        for(const v of f){idx.push(expand(v));smooth[v[0]].add(normal);}
      }
    }
    // Phong subdivision rounds the silhouette while preserving eyelids and
    // expression deltas. Use welded source normals on both sides of UV seams.
    const normals=order.flatMap(i=>smooth[i].normalize().toArray());
    const midpoints=[];
    if(part==='Skin') {
      const cache=new Map();
      function midpoint(a,b) {
        const key=Math.min(a,b)*100000+Math.max(a,b);
        if(cache.has(key))return cache.get(key);
        const pa=vec().fromArray(positions,a*3),pb=vec().fromArray(positions,b*3);
        const na=vec().fromArray(normals,a*3),nb=vec().fromArray(normals,b*3);
        const mid=pa.clone().lerp(pb,.5),edge=pb.clone().sub(pa);
        if(mid.y>155 && na.dot(nb)>.55)mid.addScaledVector(na,-.105*edge.dot(na)).addScaledVector(nb,.105*edge.dot(nb));
        const id=positions.length/3;
        midpoints.push([a,b]);cache.set(key,id);
        positions.push(...mid.toArray());normals.push(...na.add(nb).normalize().toArray());
        uv.push((uv[a*2]+uv[b*2])/2,(uv[a*2+1]+uv[b*2+1])/2);
        const blend={};
        for(const i of [a,b])for(let j=4*i;j<4*i+4;j++)blend[js[j]]=(blend[js[j]]||0)+ws[j];
        const list=Object.entries(blend).sort((a,b)=>b[1]-a[1]).slice(0,4);
        const sum=list.reduce((s,v)=>s+v[1],0);
        for(let i=0;i<4;i++){js.push(+(list[i]?.[0]||0));ws.push((list[i]?.[1]||0)/sum);}
        return id;
      }
      const original=idx.splice(0);
      for(let i=0;i<original.length;i+=3){
        const [a,b,c]=original.slice(i,i+3);
        if(Math.max(positions[3*a+1],positions[3*b+1],positions[3*c+1])<153){idx.push(a,b,c);continue;}
        const x=midpoint(a,b),y=midpoint(b,c),z=midpoint(c,a);
        idx.push(a,x,z,x,b,y,y,c,z,x,y,z);
      }
    }
    const mat=doc.createMaterial(part).setBaseColorTexture(image(textures[part])).setMetallicFactor(0).setRoughnessFactor(part==='Eyes'?.19:part==='Skin'?.58:.84);
    if(['Hair','Brows','Eyes'].includes(part))mat.setDoubleSided(true).setAlphaMode('MASK').setAlphaCutoff(.34);
    if(part==='Eyes')mat.setDoubleSided(false).setAlphaCutoff(.65);
    if(part==='Skin') {
      const nrm=age>.25?'skins/mindfront_skin_male_african_middleage/skin_male_african_middleage_NRM':'skins/mindfront_aksel_skin/Aksel_Skin_NRM';
      mat.setNormalTexture(image(nrm)).setNormalScale(.84);
    }
    if(part==='Outfit'&&fs.existsSync(dir+partPaths.Outfit+'_normal.png'))mat.setNormalTexture(image(partPaths.Outfit+'_normal')).setNormalScale(.65);
    const prim=doc.createPrimitive().setIndices(data('SCALAR',idx,Uint32Array)).setMaterial(mat);
    for(const [key,size,arr] of [['POSITION',3,positions],['NORMAL',3,normals],['TEXCOORD_0',2,uv],['JOINTS_0',4,js],['WEIGHTS_0',4,ws]])
      prim.setAttribute(key,data('VEC'+size,arr,key==='JOINTS_0'?Uint16Array:Float32Array));
    const dest=doc.createMesh(part).addPrimitive(prim);
    if(['Skin','Brows'].includes(part)){
      const names=Object.keys(shapes);
      for(const name of names){
        const delta=target(shapes[name]);
        const arr=order.flatMap(i=>{
          const v=vec();
          for(const [j,w] of mesh.refs?.[i]||[[i,1]])if(delta[j])v.addScaledVector(delta[j],10.2*w);
          return v.toArray();
        });
        for(const [a,b] of midpoints)for(let j=0;j<3;j++)arr.push((arr[3*a+j]+arr[3*b+j])*.5);
        prim.addTarget(doc.createPrimitiveTarget(name).setAttribute('POSITION',data('VEC3',arr)));
      }
      dest.setWeights(names.map(()=>0)).setExtras({targetNames:names});
    }
    scene.addChild(doc.createNode(part).setMesh(dest).setSkin(skin));
    console.log(id,part,positions.length/3,idx.length/3);
  }
  await new NodeIO().write(out+id+'.glb',doc);
}
await build('arun',[.49,.18,.33],.03,3,1,'skins/young_asian_male/young_lightskinned_male_diffuse3');
await build('dev',[.19,.48,.33],.08,6,2,'skins/young_african_male/young_darkskinned_male_diffuse');
await build('ravi',[.36,.27,.37],.48,1,4,'skins/middleage_asian_male/middleage_lightskinned_male_diffuse2');
