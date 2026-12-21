'use strict';
const assert=require('node:assert/strict');
const {Game,stepTime}=require('./recorded');
const moves=require('./duels');
function arena(rank){
  const g=new Game();
  const flag=g.map.gates[rank].checkpoint;
  g.restore({flag,total:0,kills:0,deaths:0});
  const boss=g.squads[rank],p=g.p;
  Object.assign(p,{x:boss.x-150,y:boss.y,floor:boss.f});
  g.moving=true;g.center=-Infinity;g.nearby();
  return {g,boss,p};
}
assert.deepEqual(new Game().squads.map(e=>e.hp),[18,28,36,48]);
// A missed beat launches the player even from a ledge. The echo can still be dodged.
for(const safe of ['none','jump','dash','ledge','recover']){
  const {g,boss:e,p}=arena(0);
  e.mode=1;moves.after(g,e,true);
  if(safe==='jump')p.floor=null;
  if(safe==='ledge'){
    p.floor=moves.highLedges(g,e)[0];p.x=p.floor.x+20;p.y=p.floor.y;
  }
  if(safe==='dash')p.dash=.1;
  const count=Math.ceil(e.span/stepTime);
  for(let i=0;i<count;i++)moves.update(g,e,stepTime);
  if(safe==='jump'||safe==='dash'){
    assert(!p.stun);assert.equal(e.skill,'beat');assert(!e.encore);
  }else{
    assert.equal(e.skill,'echo');assert(p.stun>.6&&p.vy<0&&p.vx>0&&!p.floor);
    g.tick({hit:true,jump:true,dash:true,x:-1});
    assert(!p.attack&&!p.dash&&p.vx>0);
    for(let i=0;i<152&&!g.dead;i++)g.tick({jump:i===110&&safe==='recover',hold:true});
    if(safe==='recover'){assert.equal(g.dead,0);assert.equal(e.skill,'beat');}
    else assert.equal(g.cause,'echo');
  }
}
for(const rage of [false,true]){
  const {g,boss:e,p}=arena(1);
  if(rage)e.hp=e.max/2;
  moves.after(g,e,rage);
  for(let i=0;i<150&&e.skill==='tide';i++)moves.update(g,e,stepTime);
  assert.equal(g.waves.length,4);
  const high=g.waves.filter(w=>w.left!==undefined);
  assert.equal(high.length,2);assert(high[0].vx*high[1].vx<0);
  assert(high.every(w=>w.y===e.y-64&&!w.echo));assert.equal(e.skill,'surf');
  const right=g.waves.find(w=>w.vx>0);
  right.x=e.gate.x-.2;moves.waves(g,stepTime);
  assert.equal(g.waves.includes(right),rage);
  if(rage){
    assert(right.vx<0&&!right.echo&&right.returning);
    assert.equal(right.vx,-.58*e.swell);
    p.x=e.gate.x-3;
    for(let i=0;i<41;i++){
      moves.waves(g,stepTime);assert.equal(g.dead,0);assert.equal(right.x,e.gate.x);
    }
    p.x=e.x-150;right.x=e.f.x+.1;
    for(let i=0;i<3;i++)moves.waves(g,stepTime);
    assert(!g.waves.includes(right));
  }
  const w=g.waves[0];w.x=p.x;
  p.dash=.1;moves.waves(g,stepTime);assert.equal(g.dead,0);
  p.dash=0;moves.waves(g,stepTime);assert(g.dead);
  g.retry();assert.equal(g.waves.length,0);
}
{
  const {g,boss:e,p}=arena(2);
  moves.prepare(g,e,false);g.hit(e);assert.equal(e.hp,e.max);
  g.bullets.push({source:e,x:e.x-26,y:e.y-24,vx:100,vy:0,life:2,back:true});
  g.tick();assert(e.caught);assert.equal(e.hp,e.max);
  for(let i=0;i<210&&!g.dead&&e.hp===e.max;i++){
    g.tick({hit:g.bullets.some(b=>b.riposte&&!b.back&&b.x<=p.x+43)});
  }
  assert.equal(g.dead,0);assert.equal(e.hp,e.max-1);
  assert.equal(e.mirror,0);assert.equal(e.skill,'dizzy');
}
for(const dash of [true,false]){
  const {g,boss:e,p}=arena(2);
  e.mode=2;e.rng=76545;moves.after(g,e,false);assert.equal(e.skill,'lane');
  for(let i=0;i<220;i++){p.dash=dash?.1:0;moves.update(g,e,stepTime);}
  assert.equal(!!g.dead,!dash);
}
// A real central pit must return from below and from either side. No
// damage from the sword is allowed, even during the first takeoff tick.
for(const dx of [-153,0,105]){
  const {g,boss:e,p}=arena(3);
  e.hp=25;g.hit(e);assert(e.enraged&&e.skill==='rise');
  e.flash=0;g.hit(e);assert.equal(e.hp,24);
  for(let i=0;i<118;i++)moves.update(g,e,stepTime);
  assert.equal(e.y,e.f.y-136);g.hit(e);assert.equal(e.hp,24);
  e.callIn=10;e.cool=10;p.x=e.x+dx;p.face=dx>0?-1:1;
  g.aim(e,'single',stepTime);
  for(let i=0;i<220&&!g.dead&&e.hp===24;i++){
    const b=g.bullets[0];
    g.tick({hit:b&&!b.back&&Math.abs(b.x-p.x)<44&&b.y>p.y-42});
  }
  assert(!g.dead);assert.equal(e.hp,23);
  g.rewind();assert.equal(g.squads[3].skill,'');assert.equal(g.squads[3].enraged,false);
}
console.log('All four duels passed. Stun, surf, wave echoes, second parries, lunges, flight and pit-only damage verified.');
