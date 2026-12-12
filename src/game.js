import * as THREE from 'three';
import { createMicroduck } from './microduck.js';
import { createGameAudio } from './audio.js';
import { sectors, stageConfig } from './levels.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const $=id=>document.getElementById(id), TAU=Math.PI*2;
const cyan=0x40ffe2, magenta=0xff286f, orange=0xffa653, arenaSize=25;
const lang=document.documentElement.lang==='it'?'it':'en';
let stage=0, config=stageConfig(stage), limit=config.seconds;
const coarse=matchMedia('(pointer:coarse)').matches, reduceMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;
const keys=new Set(), audio=createGameAudio();
let state='welcome', elapsed=0, collected=0, health=3, cooldown=0, dashTime=0, invulnerable=0, timer=0, audioOn=false, soundTouched=false, best=0, lastHUD=-1, toastTimer=0;
let yaw=.5, pitch=.37, distance=9.6, closeView=false, lastTime=0, dragging=false, dragX=0, dragY=0, dragTime=0, width=innerWidth, height=innerHeight;
const player={x:0,z:3,y:0,vy:0,dx:0,dz:-1,walk:0,angle:0};
const bestKey=()=>config.level===0?'microduck-3d-best':'microduck-3d-best-'+config.level;
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('world'),antialias:true,powerPreference:'high-performance'});}catch(e){$('error').style.display='flex';throw e}
renderer.info.autoReset=false;
renderer.setPixelRatio(Math.min(devicePixelRatio,coarse?1.4:1.75));
renderer.setSize(width,height);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x030711);scene.fog=new THREE.FogExp2(0x06121e,.012);
const camera=new THREE.PerspectiveCamera(57,width/height,.1,220);
const pmrem=new THREE.PMREMGenerator(renderer), room=new RoomEnvironment();
scene.environment=pmrem.fromScene(room,.05).texture;room.dispose();pmrem.dispose();scene.environmentIntensity=.12;
const ambient=new THREE.HemisphereLight(0x8bcbd9,0x101324,.8);scene.add(ambient);
const moon=new THREE.DirectionalLight(0xc0e2ff,2);moon.position.set(12,27,10);moon.castShadow=true;moon.shadow.mapSize.set(coarse?1024:2048,coarse?1024:2048);moon.shadow.camera.left=-32;moon.shadow.camera.right=32;moon.shadow.camera.top=32;moon.shadow.camera.bottom=-32;moon.shadow.camera.far=90;moon.shadow.normalBias=.035;moon.shadow.bias=-.0002;scene.add(moon);
const rim=new THREE.DirectionalLight(cyan,.7);rim.position.set(-15,8,-18);scene.add(rim);
const keyLight=new THREE.PointLight(0xffbc8a,8,15,2);scene.add(keyLight);
const playerLight=new THREE.PointLight(cyan,1,7,2);scene.add(playerLight);
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(width,height),.32,.2,1.5);composer.addPass(bloom);composer.addPass(new OutputPass());
const basic=(c,power=1,opacity=1)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(power),transparent:opacity<1,opacity,depthWrite:opacity===1});
const metal=(c,rough=.35,metalness=.7)=>new THREE.MeshStandardMaterial({color:c,roughness:rough,metalness});
const dark=metal(0x101e2b,.28,.85),joint=metal(0x597282,.3,.85),cyanMat=basic(cyan,3.2),pinkMat=basic(magenta,2.8),orangeMat=basic(orange,2.8);
const cubeGeo=new THREE.BoxGeometry(1,1,1),sphereGeo=new THREE.SphereGeometry(1,16,12),roundedGeo=new RoundedBoxGeometry(1,1,1,3,.14);
function cube(parent,x,y,z,w,h,d,mat,rounded=false){const m=new THREE.Mesh(rounded?roundedGeo:cubeGeo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function sphere(parent,x,y,z,r,mat,sx=1,sy=1,sz=1){const m=new THREE.Mesh(sphereGeo,mat);m.position.set(x,y,z);m.scale.set(r*sx,r*sy,r*sz);parent.add(m);return m}
function cylinder(parent,x,y,z,r,h,mat,top=r,segments=16){const m=new THREE.Mesh(new THREE.CylinderGeometry(top,r,h,segments),mat);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
function ring(parent,x,y,z,r,t,mat,vertical=false){const m=new THREE.Mesh(new THREE.TorusGeometry(r,t,8,64),mat);m.position.set(x,y,z);if(!vertical)m.rotation.x=Math.PI/2;parent.add(m);return m}
function glowTexture(){const c=document.createElement('canvas');c.width=c.height=64;const ct=c.getContext('2d'),g=ct.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#ffffff');g.addColorStop(.15,'#ffffffaa');g.addColorStop(.55,'#ffffff22');g.addColorStop(1,'#ffffff00');ct.fillStyle=g;ct.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
const glowMap=glowTexture();
function groundGlow(parent,x,z,color,size=3,opacity=.4){const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({color,map:glowMap,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending}));m.rotation.x=-Math.PI/2;m.position.set(x,.035,z);parent.add(m);return m}
function lineSegments(parent,points,color,power=1){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));const m=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:new THREE.Color(color).multiplyScalar(power),transparent:true,opacity:.8}));parent.add(m);return m}

// A real three-dimensional arena: floor, collision volumes, city and distant structures.
const floor=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshStandardMaterial({color:0x030a12,metalness:.6,roughness:.4}));floor.rotation.x=-Math.PI/2;floor.position.y=-.28;floor.receiveShadow=true;scene.add(floor);
const platform=cube(scene,0,-.25,0,52,.5,52,metal(0x0b1922,.3,.8));platform.castShadow=false;
const grid=new THREE.GridHelper(50,25,0x268b91,0x143e4c);grid.position.y=.008;grid.material.transparent=true;grid.material.opacity=.85;scene.add(grid);
const gridCanvas=document.createElement('canvas');gridCanvas.width=gridCanvas.height=256;const gridContext=gridCanvas.getContext('2d');gridContext.strokeStyle='#48afa8';gridContext.lineWidth=3;gridContext.strokeRect(0,0,256,256);const gridTexture=new THREE.CanvasTexture(gridCanvas);gridTexture.colorSpace=THREE.SRGBColorSpace;gridTexture.wrapS=gridTexture.wrapT=THREE.RepeatWrapping;gridTexture.repeat.set(25,25);gridTexture.anisotropy=renderer.capabilities.getMaxAnisotropy();const gridSurface=new THREE.Mesh(new THREE.PlaneGeometry(50,50),new THREE.MeshBasicMaterial({map:gridTexture,transparent:true,opacity:.58,depthWrite:false,blending:THREE.AdditiveBlending}));gridSurface.rotation.x=-Math.PI/2;gridSurface.position.y=.025;scene.add(gridSurface);grid.visible=false;
const farGrid=new THREE.GridHelper(240,60,0x12313e,0x0b202e);farGrid.position.y=-.02;scene.add(farGrid);
const arenaTrim=basic(cyan,1.6),stripe=metal(0x344a54,.5,.5);
for(const side of [-1,1]){
  cube(scene,side*25.55,.12,0,.75,.3,52,stripe);cube(scene,0,.12,side*25.55,52,.3,.75,stripe);
  cube(scene,side*25.2,.31,0,.055,.055,51,arenaTrim);cube(scene,0,.31,side*25.2,51,.055,.055,arenaTrim);
  for(let i=-24;i<=24;i+=6){cube(scene,side*25.6,.38,i,.65,.1,.24,orangeMat);cube(scene,i,.38,side*25.6,.24,.1,.65,orangeMat)}
}
for(let x=-20;x<=20;x+=10)for(let z=-20;z<=20;z+=10){if(Math.abs(x)<4&&Math.abs(z)<4)continue;cube(scene,x,.021,z,1.4,.015,.045,arenaTrim);cube(scene,x,.021,z,.045,.015,1.4,arenaTrim)}
const pylons=[];
for(const x of [-25.5,25.5])for(const z of [-25.5,-12,0,12,25.5]){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);cube(g,0,.18,0,1.1,.36,1.1,dark,true);cube(g,0,2.5,0,.32,5,.32,joint);cube(g,0,2.7,.18,.07,4,.07,cyanMat);sphere(g,0,5.2,0,.14,cyanMat);groundGlow(g,0,0,cyan,4,.28);pylons.push(g);
}
let seed=42;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const windowLines=[];
for(let i=0;i<78;i++){
 const a=i/78*TAU,r=43+rand()*43,x=Math.sin(a)*r,z=Math.cos(a)*r,w=2+rand()*4,d=2+rand()*4,h=5+rand()*31;
 const tower=cube(scene,x,h/2-.2,z,w,h,d,metal(0x07121e,.5,.65));tower.castShadow=false;
 const edge=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w,h,d)),new THREE.LineBasicMaterial({color:i%6===0?0x8b345f:0x164355}));edge.position.copy(tower.position);scene.add(edge);
 for(let k=0;k<3;k++){const xx=x-w*.3+k*w*.3;windowLines.push(xx,.8,z+d/2+.01,xx,h*(.45+rand()*.5),z+d/2+.01)}
 if(i%4===0)cube(scene,x,h-.1,z,w+.12,.07,d+.12,i%8===0?pinkMat:arenaTrim);
}
lineSegments(scene,windowLines,0x2a909f,1.1);
const horizon=new THREE.Group();horizon.position.set(0,23,-81);scene.add(horizon);ring(horizon,0,0,0,14,.06,basic(0xff803e,2),true);ring(horizon,0,0,0,13.4,.025,basic(0xff803e,1.2),true);for(let i=-5;i<=5;i++){const y=i*1.6,len=Math.sqrt(12.8**2-y*y);cube(horizon,0,y,0,len*2,.035,.035,basic(0xff7139,1.3))}
const starPositions=[];for(let i=0;i<800;i++){starPositions.push((rand()-.5)*250,25+rand()*85,(rand()-.5)*250)}const starsGeo=new THREE.BufferGeometry();starsGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPositions,3));scene.add(new THREE.Points(starsGeo,new THREE.PointsMaterial({color:0x9ccedf,size:.12,transparent:true,opacity:.7,sizeAttenuation:true})));

const wallSets=sectors.map(sector=>{
 const group=new THREE.Group();
 group.visible=false;
 scene.add(group);
 for(const o of sector.walls){
  const g=new THREE.Group();g.position.set(o.x,0,o.z);group.add(g);
  cube(g,0,.17,0,o.w+.3,.34,o.d+.3,dark,true);
  cube(g,0,.9,0,o.w,1.25,o.d,new THREE.MeshStandardMaterial({color:0x4d0d2f,emissive:0xff1259,emissiveIntensity:.3,metalness:.6,roughness:.2,transparent:true,opacity:.65}));
  cube(g,0,1.51,0,o.w+.05,.055,o.d+.05,pinkMat);
  for(const sign of [-1,1]){
   const x=o.w>o.d?sign*(o.w/2-.08):0,z=o.d>o.w?sign*(o.d/2-.08):0;
   cube(g,x,.86,z,.14,1.4,.14,joint);cube(g,x,1.62,z,.2,.1,.2,pinkMat);
  }
  const edges=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(o.w,1.25,o.d)),new THREE.LineBasicMaterial({color:magenta}));
  edges.position.y=.9;g.add(edges);groundGlow(g,0,0,magenta,Math.max(o.w,o.d)*1.3,.16);
 }
 return group;
});
let obstacles=config.layout.walls;

// Official Pollen Robotics CAD meshes with the original 15 articulated joints.
const microduck=createMicroduck(),robot=microduck.robot;scene.add(robot);
const robotHalo=groundGlow(scene,0,3,cyan,3.4,.27);ring(robot,0,.035,0,.75,.014,basic(cyan,1));

let crystalSites=config.layout.crystals;
const crystalGeometry=new THREE.OctahedronGeometry(.47),crystals=[];
for(let i=0;i<crystalSites.length;i++){const [x,z]=crystalSites[i],g=new THREE.Group();g.position.set(x,0,z);scene.add(g);cylinder(g,0,.09,0,.75,.18,dark);ring(g,0,.2,0,.66,.025,cyanMat);const gem=new THREE.Mesh(crystalGeometry,new THREE.MeshStandardMaterial({color:0x4ffff0,emissive:0x20ffd5,emissiveIntensity:1.4,metalness:.2,roughness:.08,flatShading:true}));gem.position.y=1.65;g.add(gem);const orbit=ring(g,0,1.65,0,.8,.013,arenaTrim);orbit.rotation.x=.65;const beam=cylinder(g,0,1.4,0,.08,2.8,basic(cyan,1,.08));const glow=groundGlow(g,0,0,cyan,4,.6);crystals.push({x,z,g,gem,orbit,glow,taken:false,id:i})}
const portal={x:0,z:-22.4};const exit=new THREE.Group();exit.position.set(portal.x,0,portal.z);scene.add(exit);cylinder(exit,0,.12,0,2.3,.24,dark,2.4,64);ring(exit,0,.28,0,2.1,.035,orangeMat);
const portalMaterial=metal(0x252b35,.24,.8);const portalFrame=ring(exit,0,2.6,0,2.25,.24,portalMaterial,true);const portalRing=ring(exit,0,2.6,.06,2.26,.045,orangeMat,true);const portalInner=ring(exit,0,2.6,.06,1.96,.025,basic(cyan,2),true);
for(const side of [-1,1])cube(exit,side*2.15,.85,0,.5,1.7,.8,joint,true);
const portalField=new THREE.Mesh(new THREE.CircleGeometry(1.95,64),new THREE.MeshBasicMaterial({color:orange,transparent:true,opacity:.02,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));portalField.position.set(0,2.6,.01);exit.add(portalField);const exitGlow=groundGlow(exit,0,0,orange,8,.13),portalLight=new THREE.PointLight(orange,0,14,2);portalLight.position.y=2;exit.add(portalLight);
const exitSparks=[];for(let i=0;i<30;i++){const m=sphere(exit,(rand()-.5)*3,.3+rand()*4,.1,.025,orangeMat);exitSparks.push(m)}
const drones=[];
for(const [i,p]of config.layout.drones.entries()){
 const g=new THREE.Group();g.position.set(...[p[0],1.3,p[1]]);scene.add(g);const body=sphere(g,0,0,0,.42,dark,1.2,.65,1.2);const halo=ring(g,0,0,0,.65,.055,pinkMat);const lens=sphere(g,0,0,.43,.14,pinkMat,1,1,.45);const rotorA=cube(g,0,.03,0,1.6,.055,.1,joint,true),rotorB=cube(g,0,.03,0,.1,.055,1.6,joint,true);for(const a of [-1,1])for(const b of [-1,1])ring(g,a*.53,.04,b*.53,.22,.025,pinkMat);const glow=groundGlow(scene,p[0],p[1],magenta,3,.45);drones.push({id:i,x:p[0],z:p[1],g,halo,glow,stun:0,active:i<config.droneCount})
}
const particleCount=480,particleData=new Float32Array(particleCount*3),particleColors=new Float32Array(particleCount*3),particles=[];
for(let i=0;i<particleCount;i++)particleData[i*3+1]=-100;
const particleGeo=new THREE.BufferGeometry();particleGeo.setAttribute('position',new THREE.BufferAttribute(particleData,3));particleGeo.setAttribute('color',new THREE.BufferAttribute(particleColors,3));const particleMesh=new THREE.Points(particleGeo,new THREE.PointsMaterial({size:.1,vertexColors:true,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending}));particleMesh.frustumCulled=false;scene.add(particleMesh);let particleIndex=0;
const trailPool=Array.from({length:24},()=>{const m=groundGlow(scene,0,0,orange,2,.0);m.visible=false;return{m,life:0}});let trailIndex=0;
function burst(x,y,z,color,n=28){const c=new THREE.Color(color).multiplyScalar(2);for(let i=0;i<n;i++){const index=particleIndex++%particleCount,a=rand()*TAU,s=1+rand()*5;particles[index]={x,y,z,vx:Math.sin(a)*s,vy:rand()*5+1,vz:Math.cos(a)*s,life:.4+rand()*.7};particleColors.set([c.r,c.g,c.b],index*3)}particleGeo.attributes.color.needsUpdate=true}

function toast(text,seconds=2.8){$('toast').textContent=text;$('toast').style.opacity=1;toastTimer=seconds}
function timeString(s){s=Math.max(0,Math.ceil(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function reset(){applyStage();Object.assign(player,{x:config.layout.spawn[0],z:config.layout.spawn[1],y:0,vy:0,dx:0,dz:-1,walk:0,angle:0});elapsed=collected=cooldown=dashTime=invulnerable=0;health=3;lastHUD=-1;keys.clear();for(const c of crystals){c.taken=false;c.g.visible=true}particles.length=0;particleData.fill(0);for(let i=0;i<particleCount;i++)particleData[i*3+1]=-100;particleGeo.attributes.position.needsUpdate=true;trailPool.forEach(t=>{t.life=0;t.m.visible=false});yaw=.5;pitch=.37;distance=9.6;closeView=false}
function applyStage(){
 config=stageConfig(stage);
 limit=config.seconds;
 obstacles=config.layout.walls;
 crystalSites=config.layout.crystals;
 wallSets.forEach((group,i)=>group.visible=i===config.level);
 crystals.forEach((c,i)=>{
  [c.x,c.z]=crystalSites[i];
  c.g.position.set(c.x,0,c.z);
 });
 [portal.x,portal.z]=config.layout.portal;
 exit.position.set(portal.x,0,portal.z);
 drones.forEach((d,i)=>{
  [d.x,d.z]=config.layout.drones[i];
  d.stun=0;d.active=i<config.droneCount;
  d.g.visible=d.glow.visible=d.active;
 });
 gridContext.clearRect(0,0,256,256);
 gridContext.strokeStyle='#'+config.layout.accent.toString(16).padStart(6,'0');
 gridContext.strokeRect(0,0,256,256);
 gridTexture.needsUpdate=true;
 arenaTrim.color.setHex(config.layout.accent).multiplyScalar(1.6);
 $('sectorLabel').textContent=(lang==='it'?'LIV. ':'LV. ')+(config.level+1)+'/4 · '+config.layout.name[lang].toUpperCase()+' · '+(lang==='it'?'GIRO ':'ROUND ')+config.round;
 best=0;
 try{best=Number(localStorage.getItem(bestKey()))||0}catch{}
}
function start(){const advance=state==='won';if(advance)stage++;reset();state='playing';document.body.classList.add('playing');$('welcome').style.display='none';$('result').style.display='none';$('pause').style.display='none';$('hud').style.display='block';$('minimap').style.display='block';$('pauseBtn').classList.remove('hidden');$('pauseBtn').textContent='Ⅱ';$('footerStatus').textContent='TRASCINA: RUOTA · ROTELLA: ZOOM · C: VISUALE';camera.clearViewOffset();cameraTarget.set(player.x,1.4,player.z);setCamera(true);toast('8 CRISTALLI · SPAZIO: SALTO · SHIFT: SCATTO',4);if(!advance)audio.setPlaying(true,true);if(!soundTouched&&!audioOn)void setSound(true);else audio.play('start');updateHUD()}
function pause(){if(state==='playing'){state='paused';audio.setPlaying(false);keys.clear();$('pause').style.display='flex';$('pauseBtn').textContent='▶';$('pauseBtn').setAttribute('aria-label','Riprendi')}else if(state==='paused'){state='playing';audio.setPlaying(true);keys.clear();$('pause').style.display='none';$('pauseBtn').textContent='Ⅱ';$('pauseBtn').setAttribute('aria-label','Pausa')}}
function dash(){if(state!=='playing'||cooldown>0)return;cooldown=2.2;dashTime=.22;burst(player.x,player.y+.4,player.z,orange,12);audio.play('dash')}
function jump(){const onWall=obstacles.some(o=>Math.abs(player.y-o.h)<.03&&Math.abs(player.x-o.x)<o.w/2+.35&&Math.abs(player.z-o.z)<o.d/2+.35);if(state!=='playing'||Math.abs(player.vy)>.01||(player.y>.025&&!onWall))return;player.vy=9.5;audio.play('jump')}
function toggleCamera(){closeView=!closeView;distance=closeView?6.2:11.5;pitch=closeView?.24:.48;if(state==='playing')toast(closeView?'VISUALE RAVVICINATA':'VISUALE PANORAMICA',1.5)}
function finish(won){state=won?'won':'lost';keys.clear();document.body.classList.remove('playing');$('result').style.display='flex';$('pauseBtn').classList.add('hidden');$('resultEyebrow').textContent=won?'MISSIONE COMPLETATA':'CONNESSIONE INTERROTTA';$('resultTitle').innerHTML=won?'Rete <em>liberata.</em>':'Riproviamo,<br><em>Microduck.</em>';$('resultText').textContent=won?'Otto cristalli, un portale e un piccolo robot. Il lockdown è disattivato. La rete è di nuovo libera.':health<=0?'Scudi esauriti. Salta le barriere e usa lo scatto per disattivare temporaneamente i droni.':'Il lockdown è scattato. Controlla la minimappa e usa lo scatto per accorciare il percorso.';const next=stageConfig(stage+1);$('again').firstChild.textContent=(won?(next.round>config.round?(lang==='it'?'PROSSIMO GIRO':'NEXT ROUND'):(lang==='it'?'PROSSIMO LIVELLO':'NEXT LEVEL')):(lang==='it'?'RIPROVA':'TRY AGAIN'))+' ';if(won)$('resultText').textContent=lang==='it'?('Prossimo: '+next.layout.name.it+' · giro '+next.round+'. Hai meno tempo e i droni sono più veloci.'):('Next: '+next.layout.name.en+' · round '+next.round+'. Less time and faster drones.');if(won&&(!best||elapsed<best)){best=elapsed;try{localStorage.setItem(bestKey(),String(best))}catch{}}$('finalCrystals').textContent=collected+'/8';$('finalTime').textContent=timeString(elapsed);$('finalBest').textContent=best?timeString(best):'—';toastTimer=0;$('toast').style.opacity=0;if(!won)audio.setPlaying(false);audio.play(won?'win':'lose');if(won)burst(player.x,2,player.z,cyan,100)}
function blocked(x,z,r=.43,y=0){return Math.abs(x)>arenaSize-r||Math.abs(z)>arenaSize-r||obstacles.some(o=>y<o.h&&Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r)}
function move(entity,dx,dz,r=.43,y=0){const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.2));for(let i=0;i<n;i++){if(!blocked(entity.x+dx/n,entity.z,r,y))entity.x+=dx/n;if(!blocked(entity.x,entity.z+dz/n,r,y))entity.z+=dz/n}}
const cameraTarget=new THREE.Vector3(0,1.3,3),desiredCamera=new THREE.Vector3(),forward=new THREE.Vector3(),right=new THREE.Vector3();
function setCamera(snap=false,dt=.016){const intro=state==='welcome',r=intro?(width<600?8.3:9.3):distance;const orbit=intro?(yaw+Math.sin(timer*.09)*.15):yaw;const target=new THREE.Vector3(player.x,1.35+player.y*.3,player.z);cameraTarget.lerp(target,snap?1:1-Math.exp(-dt*7));desiredCamera.set(cameraTarget.x+Math.sin(orbit)*Math.cos(pitch)*r,cameraTarget.y+Math.sin(pitch)*r,cameraTarget.z+Math.cos(orbit)*Math.cos(pitch)*r);camera.position.lerp(desiredCamera,snap?1:1-Math.exp(-dt*8));camera.lookAt(cameraTarget);if(intro){camera.setViewOffset(width,height,-width*(width<600?.14:.19),0,width,height)}else if(camera.view?.enabled)camera.clearViewOffset();}
function update(dt){if(state!=='paused'){timer+=dt;if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('toast').style.opacity=0}}if(state==='paused')return;
 let walking=false,dashing=false,rollDistance=0;
 if(state==='playing'){
  elapsed+=dt;if(elapsed>=limit){finish(false);return}cooldown=Math.max(0,cooldown-dt);invulnerable=Math.max(0,invulnerable-dt);
  let sx=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),sz=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);
  const len=Math.hypot(sx,sz);let dx=0,dz=0;if(len){sx/=len;sz/=len;dx=Math.cos(yaw)*sx-Math.sin(yaw)*sz;dz=-Math.sin(yaw)*sx-Math.cos(yaw)*sz;if(dashTime<=0){player.dx=dx;player.dz=dz}}
  dashing=dashTime>0;if(dashing){dx=player.dx;dz=player.dz;dashTime=Math.max(0,dashTime-dt);const t=trailPool[trailIndex++%trailPool.length];t.m.position.set(player.x,.04,player.z);t.life=.36;t.m.visible=true}
  if(len||dashing){const oldX=player.x,oldZ=player.z;move(player,dx*(dashing?24:6.7)*dt,dz*(dashing?24:6.7)*dt,.43,player.y);rollDistance=Math.hypot(player.x-oldX,player.z-oldZ);walking=!dashing&&rollDistance>1e-5;if(walking&&player.vy===0)player.walk=(player.walk+rollDistance*1.28)%TAU;const a=Math.atan2(dx,dz);player.angle+=Math.atan2(Math.sin(a-player.angle),Math.cos(a-player.angle))*(1-Math.exp(-dt*15))}
  if(player.y>0||player.vy>0){const oldY=player.y;player.vy-=24*dt;player.y+=player.vy*dt;const under=obstacles.find(o=>Math.abs(player.x-o.x)<o.w/2+.35&&Math.abs(player.z-o.z)<o.d/2+.35);if(under&&player.vy<0&&oldY>=under.h&&player.y<under.h){player.y=under.h;player.vy=0}else if(player.y<0){player.y=0;player.vy=0}}
  // Walk off an elevated obstacle instead of remaining suspended in the air.
  if(player.y>0&&player.vy===0&&!obstacles.some(o=>Math.abs(player.x-o.x)<o.w/2+.35&&Math.abs(player.z-o.z)<o.d/2+.35))player.vy=-.1;
  for(const c of crystals)if(!c.taken&&Math.hypot(player.x-c.x,player.z-c.z)<1.15&&player.y<2.8){c.taken=true;c.g.visible=false;collected++;burst(c.x,1.6,c.z,cyan,40);audio.play('crystal',collected);toast(collected===8?'PORTALE ATTIVO · SEGUI IL SEGNALE ARANCIO':'CRISTALLO RECUPERATO · '+collected+' / 8',collected===8?4:1.3)}
  for(const d of drones){if(!d.active)continue;d.stun=Math.max(0,d.stun-dt);if(d.stun>0)continue;let tx=player.x,tz=player.z;const dist=Math.hypot(tx-d.x,tz-d.z);if(dist>12){[tx,tz]=crystalSites[(d.id*2+Math.floor(elapsed/12))%8]}const l=Math.hypot(tx-d.x,tz-d.z)||1,speed=(dist<12?2.45+collected*.1:1.6)*config.droneSpeed;move(d,(tx-d.x)/l*speed*dt,(tz-d.z)/l*speed*dt,.45);if(Math.hypot(player.x-d.x,player.z-d.z)<1.12&&player.y<1.6){if(dashing){d.stun=4;burst(d.x,1.3,d.z,magenta,35);audio.play('stun')}else if(invulnerable<=0){health--;invulnerable=2.2;d.stun=.85;burst(player.x,1,player.z,orange,40);audio.play('hit');if(health<=0){finish(false);return}toast('SCUDO PERSO · SHIFT PER DISATTIVARE I DRONI',2)}}}
  if(collected===8&&Math.hypot(player.x-portal.x,player.z-portal.z)<1.8){finish(true);return}updateHUD();
 }
 robot.position.set(player.x,player.y,player.z);robot.rotation.y=player.angle;
 microduck.animate({time:timer,phase:player.walk,walking,airborne:Math.abs(player.vy)>.01,dashing,dt,rollDistance});
 robot.visible=!(invulnerable>0&&Math.floor(timer*14)%2===0);robotHalo.position.set(player.x,.035,player.z);robotHalo.material.opacity=.27/(1+player.y);keyLight.position.set(player.x+2,player.y+4,player.z+4);playerLight.position.set(player.x,player.y+.25,player.z+1.4);
 crystals.forEach(c=>{if(c.taken)return;c.gem.rotation.y=timer*.7+c.id;c.gem.position.y=1.65+Math.sin(timer*2+c.id)*.18;c.orbit.rotation.z=timer*.5;c.orbit.rotation.x=.7+Math.sin(timer+c.id)*.25;c.glow.material.opacity=.45+Math.sin(timer*2+c.id)*.1});
 drones.forEach(d=>{d.g.position.set(d.x,1.3+Math.sin(timer*3+d.id)*.15,d.z);d.g.rotation.y=Math.atan2(player.x-d.x,player.z-d.z);d.g.rotation.z=d.stun>0?Math.sin(timer*20)*.15:0;d.halo.rotation.z=timer*2;d.glow.position.set(d.x,.035,d.z);d.glow.material.opacity=d.stun>0?.06:.35});
 portalRing.material.color.set(orange).multiplyScalar(collected===8?3:.35);portalInner.visible=collected===8;portalField.material.opacity=collected===8?.12+.05*Math.sin(timer*3):.015;portalLight.intensity=collected===8?35:0;exitGlow.material.opacity=collected===8?.5:.08;exitSparks.forEach((m,i)=>{m.visible=collected===8;m.position.y=.4+(timer*.9+i*.14)%4.4;m.position.x=Math.sin(timer*.5+i)*1.7});
 for(let i=0;i<particleCount;i++){const p=particles[i];if(!p)continue;p.life-=dt;if(p.life<=0){particles[i]=null;particleData[i*3+1]=-100;continue}p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy-=8*dt;particleData.set([p.x,Math.max(.05,p.y),p.z],i*3)}particleGeo.attributes.position.needsUpdate=true;
 trailPool.forEach(t=>{t.life-=dt;t.m.visible=t.life>0;t.m.material.opacity=Math.max(0,t.life)*.9});setCamera(false,dt);
}
const map=$('minimap'),mc=map.getContext('2d');
function updateHUD(){$('time').textContent=timeString(limit-elapsed);$('time').style.color=limit-elapsed<25?'#ff527e':'';$('dashProgress').style.width=(1-cooldown/2.2)*100+'%';$('dashState').textContent=cooldown>0?cooldown.toFixed(1)+'s':'PRONTO';if(lastHUD!==collected*10+health){lastHUD=collected*10+health;$('count').textContent=collected+' / 8';$('progress').style.width=collected/8*100+'%';$('lives').textContent='◆'.repeat(health)+'◇'.repeat(3-health);$('objective').textContent=collected===8?'Portale sbloccato':'Cristalli di energia';$('missionHint').innerHTML=collected===8?'Raggiungi il portale arancio.<br>La rete aspetta te.':'Spazio: salta · Shift: scatta.<br>Trascina per ruotare la visuale.'}drawMap()}
function drawMap(){const c=145,s=4.8;mc.clearRect(0,0,290,290);mc.strokeStyle='#173443';for(let i=-24;i<=24;i+=8){mc.beginPath();mc.moveTo(c+i*s,25);mc.lineTo(c+i*s,265);mc.moveTo(25,c+i*s);mc.lineTo(265,c+i*s);mc.stroke()}mc.strokeStyle='#427582';mc.strokeRect(25,25,240,240);for(const o of obstacles){mc.fillStyle='#ff527e88';mc.fillRect(c+(o.x-o.w/2)*s,c+(o.z-o.d/2)*s,Math.max(3,o.w*s),Math.max(3,o.d*s))}for(const cr of crystals){if(!cr.taken){mc.fillStyle='#6afbe5';mc.fillRect(c+cr.x*s-3,c+cr.z*s-3,6,6)}}for(const d of drones){if(!d.active)continue;mc.fillStyle=d.stun>0?'#635678':'#ff527e';mc.beginPath();mc.arc(c+d.x*s,c+d.z*s,3,0,TAU);mc.fill()}mc.strokeStyle=collected===8?'#ffaf62':'#497580';mc.lineWidth=2;mc.beginPath();mc.arc(c+portal.x*s,c+portal.z*s,7,0,TAU);mc.stroke();mc.save();mc.translate(c+player.x*s,c+player.z*s);mc.rotate(player.angle);mc.fillStyle='#ffbf73';mc.beginPath();mc.moveTo(0,7);mc.lineTo(-4,-5);mc.lineTo(4,-5);mc.closePath();mc.fill();mc.restore();mc.font='13px monospace';mc.fillStyle='#8cabb1';mc.fillText((lang==='it'?'LIV.':'LV.')+(config.level+1)+' / 4',16,18);mc.fillText('N ↑',244,18)}

function frame(now){const dt=Math.min(.04,(now-lastTime)/1000||.016);lastTime=now;update(dt);renderer.info.reset();composer.render();requestAnimationFrame(frame)}
function resize(){width=innerWidth;height=innerHeight;camera.aspect=width/height;camera.updateProjectionMatrix();renderer.setSize(width,height);composer.setSize(width,height);setCamera(true)}
addEventListener('resize',resize);applyStage();setCamera(true);requestAnimationFrame(frame);
$('start').onclick=start;$('again').onclick=start;$('pauseBtn').onclick=pause;$('resume').onclick=pause;$('cameraBtn').onclick=toggleCamera;
async function setSound(enabled,manual=false){
 const button=$('audio');if(button.disabled)return;
 button.disabled=true;if(manual)soundTouched=true;
 if(enabled){audioOn=await audio.enable();if(audioOn&&manual)audio.play('confirm')}
 else{audio.mute();audioOn=false}
 button.innerHTML=audioOn?'♪':'♪<span style="position:absolute;font-size:9px;transform:translate(8px,8px)">×</span>';
 button.title=audioOn?'Disattiva musica ed effetti sonori':'Attiva musica ed effetti sonori';
 button.setAttribute('aria-label',button.title);
 button.setAttribute('aria-pressed',String(audioOn));button.disabled=false;
}
$('audio').onclick=()=>void setSound(!audioOn,true);
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('app').requestFullscreen()}catch{toast('Schermo intero non disponibile in questo browser.')}};
addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.repeat)return;if(e.code==='Enter'&&['welcome','won','lost'].includes(state)){if(!['start','again','audio','full','cameraBtn'].includes(document.activeElement.id))start();return}if(e.code==='KeyP'||e.code==='Escape'){pause();return}if(e.code==='KeyC'){toggleCamera();return}if(state==='playing'){keys.add(e.code);if(e.code==='Space')jump();if(e.code==='ShiftLeft'||e.code==='ShiftRight')dash()}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();dragging=false;if(state==='playing')pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')pause()});
const canvas=renderer.domElement;canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{if(state!=='welcome'&&state!=='playing')return;dragging=true;dragX=e.clientX;dragY=e.clientY;dragTime=timer;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!dragging)return;yaw-=(e.clientX-dragX)*.006;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-dragY)*.004,.15,.95);dragX=e.clientX;dragY=e.clientY});
canvas.addEventListener('pointerup',()=>dragging=false);canvas.addEventListener('pointercancel',()=>dragging=false);canvas.addEventListener('wheel',e=>{e.preventDefault();distance=THREE.MathUtils.clamp(distance+e.deltaY*.008,5,17)},{passive:false});
// Let the introductory overlay pass gestures through to the real 3D viewport.
$('welcome').style.pointerEvents='none';$('start').style.pointerEvents='auto';
for(const b of document.querySelectorAll('[data-key]')){b.addEventListener('pointerdown',e=>{e.preventDefault();if(state!=='playing')return;b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);b.classList.add('active')});const release=()=>{keys.delete(b.dataset.key);b.classList.remove('active')};b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release);b.addEventListener('lostpointercapture',release)}
$('touchDash').addEventListener('pointerdown',e=>{e.preventDefault();dash()});$('touchJump').addEventListener('pointerdown',e=>{e.preventDefault();jump()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(state==='playing')pause();$('errorText').textContent='La GPU ha interrotto la scena. Ricarica il file per riprendere il gioco.';$('error').style.display='flex'});
// Read-only diagnostics for verifying that the delivered file renders real geometry.
Object.defineProperty(window,'microduck3D',{value:Object.freeze({get status(){return{engine:'Three.js',revision:THREE.REVISION,model:microduck.info,state,level:config.level+1,round:config.round,limit,droneCount:config.droneCount,droneSpeed:config.droneSpeed,elapsed,collected,health,cooldown,player:{x:player.x,y:player.y,z:player.z},camera:{x:camera.position.x,y:camera.position.y,z:camera.position.z,yaw,pitch},render:{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles},webgl2:renderer.capabilities.isWebGL2}}})});
// TEST_HOOK
