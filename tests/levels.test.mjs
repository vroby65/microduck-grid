import test from 'node:test';
import assert from 'node:assert/strict';
import {sectors,stageConfig} from '../src/levels.js';

test('Difficulty climbs across the four arenas and into the next round',()=>{
  let prev=stageConfig(0);
  assert.equal(prev.seconds,120);
  for(let n=1;n<80;n++){
    const current=stageConfig(n);
    assert.equal(current.level,n%4);
    assert.equal(current.round,Math.floor(n/4)+1);
    assert.ok(current.seconds<=prev.seconds&&current.seconds>=45);
    assert.ok(current.droneSpeed>prev.droneSpeed&&current.droneSpeed<2.02);
    assert.ok(current.droneCount>=prev.droneCount&&current.droneCount<=8);
    prev=current;
  }
  assert.ok(stageConfig(4).seconds<stageConfig(3).seconds);
  assert.deepEqual(stageConfig(4).layout,stageConfig(0).layout);
});

test('All pickups and portals are reachable on foot, and spawns are clear',()=>{
  const keys=new Set();
  for(const sector of sectors){
    const blocked=(x,z)=>Math.abs(x)>24.55||Math.abs(z)>24.55||
      sector.walls.some(o=>Math.abs(x-o.x)<o.w/2+.43&&Math.abs(z-o.z)<o.d/2+.43);
    const id=(x,z)=>x+','+z;
    const queue=[sector.spawn];
    const seen=new Set([id(...sector.spawn)]);
    keys.add(JSON.stringify(sector.walls));
    assert.equal(sector.crystals.length,8);
    assert.equal(sector.drones.length,8);
    assert.ok(!blocked(...sector.spawn));
    for(let i=0;i<queue.length;i++){
      const [x,z]=queue[i];
      for(const [a,b] of [[x+.5,z],[x-.5,z],[x,z+.5],[x,z-.5]]){
        if(!seen.has(id(a,b))&&!blocked(a,b)){seen.add(id(a,b));queue.push([a,b])}
      }
    }
    for(const [x,z] of [...sector.crystals,sector.portal,...sector.drones]){
      assert.ok(!blocked(x,z),sector.name.en+' '+id(x,z)+' is blocked');
      assert.ok(seen.has(id(Math.round(x*2)/2,Math.round(z*2)/2)),sector.name.en+' '+id(x,z)+' unreachable');
    }
  }
  assert.equal(keys.size,4);
});
