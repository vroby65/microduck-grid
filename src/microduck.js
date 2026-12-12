/**
 * Microduck CAD © Pollen Robotics, CC BY-NC-SA 4.0.
 * https://github.com/pollen-robotics/microduck_rl
 * Converted STL meshes and original MJCF articulation, embedded for offline use.
 * See MODEL-SOURCE.md for the pinned upstream revision and conversion details.
 */
import * as THREE from 'three';
import { gunzipSync, strFromU8 } from 'fflate';
import packedModel from '../model/microduck.model.gz';

function bytes(base64){return Uint8Array.from(atob(base64),c=>c.charCodeAt(0))}
const data=JSON.parse(strFromU8(gunzipSync(bytes(packedModel))));
function pose(object,transform){object.position.fromArray(transform.p);const [w,x,y,z]=transform.q;object.quaternion.set(x,y,z,w).normalize()}

export function createMicroduck(){
 const robot=new THREE.Group();robot.name='Microduck / Pollen Robotics';
 const fit=new THREE.Group();robot.add(fit);
 // Proper right-handed rotation: MuJoCo +X forward/+Z up to character +Z forward/+Y up.
 const coordinates=new THREE.Group();coordinates.quaternion.setFromRotationMatrix(new THREE.Matrix4().set(0,1,0,0,0,0,1,0,1,0,0,0,0,0,0,1));fit.add(coordinates);
 const geometries=new Map(),materials=new Map(),joints=new Map(),soles=[];let meshCount=0,triangleCount=0;
 for(const [name,part]of Object.entries(data.meshes)){
  const pBytes=bytes(part.p),nBytes=bytes(part.n),iBytes=bytes(part.i),quantized=new Uint16Array(pBytes.buffer),normalsPacked=new Int8Array(nBytes.buffer),positions=new Float32Array(quantized.length),normals=new Float32Array(normalsPacked.length);
  for(let i=0;i<positions.length;i++){const k=i%3;positions[i]=part.origin[k]+quantized[i]/65535*part.extent[k];normals[i]=normalsPacked[i]/127}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.BufferAttribute(normals,3));geometry.setIndex(new THREE.BufferAttribute(part.indexBytes===4?new Uint32Array(iBytes.buffer):new Uint16Array(iBytes.buffer),1));geometry.normalizeNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();geometries.set(name,geometry);
 }
 for(const [name,rgba]of Object.entries(data.materials)){
  const plastic=/shell|eye|jaw|foot_|upper_leg_|cable_guide|prt0001/.test(name),rubber=/sole_|soft_/.test(name),servo=/xl330|battery|np_f550/.test(name);
  const material=new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(...rgba.slice(0,3),THREE.SRGBColorSpace),roughness:rubber?.78:plastic?.4:servo?.4:.3,metalness:rubber?.02:plastic?.04:servo?.2:.65});material.name=name;materials.set(name,material);
 }
 function buildBody(def,parent){
  const body=new THREE.Group();body.name=def.n;pose(body,def);parent.add(body);let content=body;
  for(const j of def.j){const pivot=new THREE.Group();pivot.position.fromArray(j.p);content.add(pivot);const contents=new THREE.Group();contents.position.fromArray(j.p).negate();pivot.add(contents);const axis=new THREE.Vector3().fromArray(j.a).normalize(),home=data.home[j.n]||0;joints.set(j.n,{pivot,axis,home,range:j.range});pivot.quaternion.setFromAxisAngle(axis,home);content=contents;}
  for(const g of def.g){const mesh=new THREE.Mesh(geometries.get(g.mesh),materials.get(g.m));mesh.name=g.mesh;pose(mesh,g);mesh.castShadow=true;mesh.receiveShadow=true;content.add(mesh);meshCount++;triangleCount+=mesh.geometry.index.count/3;if(g.mesh.startsWith('sole_'))soles.push(mesh)}
  for(const child of def.c)buildBody(child,content);
 }
 buildBody(data.rig,coordinates);robot.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(coordinates),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),scale=2.85/size.y;
 fit.scale.setScalar(scale);fit.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);const restY=fit.position.y;
 const feetBounds=new THREE.Box3(),partBounds=new THREE.Box3();
 function angle(name,delta=0){const j=joints.get(name);if(j)j.pivot.quaternion.setFromAxisAngle(j.axis,THREE.MathUtils.clamp(j.home+delta,j.range[0],j.range[1]));}
 let gaitWeight=0;
 function animate({time,phase,walking,airborne,dashing,dt}){
  // Stretch one half of the cycle: a short, stiff step answers a longer one.
  gaitWeight+=((walking&&!airborne&&!dashing?1:0)-gaitWeight)*(1-Math.exp(-dt*20));
  const weight=airborne||dashing?0:gaitWeight;
  const beat=phase+.32*Math.sin(phase),shift=Math.sin(beat+.35);
  fit.position.x=-center.x*scale+weight*.16*shift;
  fit.rotation.set(weight*(.035-.055*Math.cos(beat)),weight*.045*shift,weight*-.23*shift);
  for(const side of ['left','right']){
   const left=side==='left',sign=left?1:-1,step=Math.sin(beat+(left?0:Math.PI));
   const swing=weight*step*(left?.36:.23),bend=weight*Math.max(0,-step)*(left?.57:.27);
   const hip=airborne?-sign*.16:-sign*swing,knee=airborne?sign*.42:sign*bend;
   angle(side+'_hip_pitch',hip);angle(side+'_knee',knee);angle(side+'_ankle',-hip-knee*.8);angle(side+'_hip_roll',weight*.06*shift);
  }
  angle('neck_pitch',Math.sin(time*1.7)*.025+weight*.05*Math.cos(beat));
  angle('head_pitch',Math.sin(time*1.7)*.025+weight*.035*Math.sin(2*beat));
  angle('head_yaw',THREE.MathUtils.lerp(Math.sin(time*.7)*.11,.07*shift,weight));
  angle('head_roll',Math.sin(time*1.2)*.025+weight*.06*shift);
  angle('mouth',THREE.MathUtils.lerp(Math.max(0,Math.sin(time*.9)-.65)*.45,.025,weight));
  fit.position.y=restY;robot.updateMatrixWorld(true);feetBounds.makeEmpty();for(const sole of soles){partBounds.copy(sole.geometry.boundingBox).applyMatrix4(sole.matrixWorld);feetBounds.union(partBounds)}
  if(!feetBounds.isEmpty())fit.position.y+=robot.position.y-feetBounds.min.y;
 }
 robot.userData.model={source:data.source,commit:data.commit,license:data.license,meshes:meshCount,uniqueMeshes:geometries.size,joints:joints.size,triangles:triangleCount,originalHeightMeters:size.y};
 return{robot,animate,info:robot.userData.model};
}
