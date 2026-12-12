// Build-time conversion of official CAD, not a runtime asset download.
// Usage: node tools/pack-microduck.mjs indexed.json model/microduck.model.gz
import { readFile,writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { MeshoptSimplifier, MeshoptTangents } from 'meshoptimizer';
await Promise.all([MeshoptSimplifier.ready,MeshoptTangents.ready]);
const model=JSON.parse(await readFile(process.argv[2],'utf8'));
let totalBefore=0,totalAfter=0;
for(const [name,mesh]of Object.entries(model.meshes)){
 const rawP=Buffer.from(mesh.p,'base64'),rawI=Buffer.from(mesh.i,'base64');
 const positions=new Float32Array(rawP.buffer,rawP.byteOffset,rawP.length/4),indices=new Uint32Array(rawI.buffer,rawI.byteOffset,rawI.length/4);
 const target=/shell|face_part|jaw$|foot_|eye/.test(name)?5000:/xl330/.test(name)?1800:3000;
 const [simplified,error]=MeshoptSimplifier.simplify(indices,positions,3,Math.min(indices.length,target*3),.0015);
 const normals=MeshoptTangents.generateNormals(simplified,positions,3,Math.PI/4);
 const minimum=[Infinity,Infinity,Infinity],maximum=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<positions.length;i++) {const k=i%3;minimum[k]=Math.min(minimum[k],positions[i]);maximum[k]=Math.max(maximum[k],positions[i]);}
 const extent=maximum.map((v,k)=>v-minimum[k]||1),packedPositions=[],packedNormals=[],packedIndices=[],vertices=new Map();
 for(let i=0;i<simplified.length;i++){
  const old=simplified[i],nx=Math.round(normals[i*3]*127),ny=Math.round(normals[i*3+1]*127),nz=Math.round(normals[i*3+2]*127),key=old+','+nx+','+ny+','+nz;
  let index=vertices.get(key);
  if(index===undefined){index=vertices.size;vertices.set(key,index);for(let k=0;k<3;k++)packedPositions.push(Math.round((positions[old*3+k]-minimum[k])/extent[k]*65535));packedNormals.push(nx,ny,nz)}
  packedIndices.push(index);
 }
 const indexBytes=vertices.size>65535?4:2;
 model.meshes[name]={p:Buffer.from(new Uint16Array(packedPositions).buffer).toString('base64'),n:Buffer.from(new Int8Array(packedNormals).buffer).toString('base64'),i:Buffer.from((indexBytes===4?new Uint32Array(packedIndices):new Uint16Array(packedIndices)).buffer).toString('base64'),indexBytes,origin:minimum,extent,originalTriangles:mesh.originalTriangles,triangles:simplified.length/3,maxRelativeError:error};
 totalBefore+=mesh.originalTriangles;totalAfter+=simplified.length/3;
 console.log(name,mesh.originalTriangles,'→',simplified.length/3,'triangles');
}
model.conversion={description:'Official STL meshes converted to indexed, conservatively simplified geometry; positions quantized to 16 bits, crease normals encoded to 8 bits. Original MJCF joint frames, STAND pose, materials and proportions retained.',maxSimplifierRelativeError:.0015,originalTriangles:totalBefore,triangles:totalAfter};
const compressed=gzipSync(JSON.stringify(model),{level:9});await writeFile(process.argv[3],compressed);
await writeFile(process.argv[3]+'.json',JSON.stringify({source:model.source,commit:model.commit,license:model.license,copyright:model.copyright,conversion:model.conversion,meshes:Object.entries(model.meshes).map(([name,m])=>({name,originalTriangles:m.originalTriangles,triangles:m.triangles,maxRelativeError:m.maxRelativeError})),joints:Object.keys(model.home)},null,2));
console.log('Packed',totalBefore,'→',totalAfter,'triangles;',compressed.length,'bytes.');
