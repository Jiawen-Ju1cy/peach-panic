'use strict';
const assert=require('node:assert/strict');
const {Game,stepTime}=require('./recorded');
const checkpoint={flag:10,total:0,deaths:0,kills:0};
for(const hard of [false,true]){
  let saves=0;
  const g=new Game(n=>{if(n==='marker')saves++;},hard);
  g.toggleFlight();
  for(let i=0;i<6000&&g.flag<10;i++)g.tick({x:1,boost:true});
  assert.equal(saves,10);assert.equal(g.flag,10);
  assert.equal(g.total,0);assert(g.flying&&g.assisted);
  g.tick({x:1,boost:true});g.tick({x:-1,boost:true});
  assert.equal(g.flag,10);
  g.toggleFlight();g.die('fall');
  for(let i=0;i<62;i++)g.tick();
  assert.equal(g.deaths,1);
  assert(g.developer&&g.assisted&&!g.flying);
  assert.equal(g.p.floor,g.map.flags[10].f);
  assert.equal(g.squads[3].hp,48);
  g.toggleFlight();
  for(let i=0;i<1100&&g.flag===10;i++)g.tick({x:-1,boost:true});
  assert.equal(g.flag,9);
  g.rewind();
  assert(!g.flying&&g.developer&&g.assisted&&g.p.floor===g.map.flags[9].f);
  g.restore();assert(!g.assisted&&!g.developer);
}
function setup(){
  const g=new Game();
  g.restore(checkpoint);
  const boss=g.squads[3],p=g.p;
  p.x=boss.f.x+210;p.floor=boss.f;p.y=boss.y;g.moving=true;
  g.center=-Infinity;g.nearby();
  return {g,p,boss};
}
for(const rage of [false,true]){
  const {g,boss}=setup();
  if(rage)boss.hp=12;
  const sizes=[];
  for(let i=0;i<1100&&sizes.length<2;i++){
    if(boss.skill==='sun')g.p.x=boss.markX+60;
    const shots=g.bullets.length;
    g.enemies(stepTime);
    const delta=g.bullets.slice(shots).filter(b=>b.source===boss).length;
    if(delta){
      if(boss.action==='fan')sizes.push(delta);
      else if(boss.shot===0&&boss.wind===0)sizes.push(g.bullets.filter(b=>b.source===boss).length-sizes[0]);
    }
  }
  assert.deepEqual(sizes,rage?[7,5]:[5,4]);
}
{
  const {g,p,boss}=setup();
  const advance=n=>{for(let i=0;i<n;i++)g.enemies(stepTime);};
  advance(130);
  const seed=g.helpers.find(h=>h.sprout>0);
  assert(seed&&!seed.hp);
  p.x=seed.x;advance(100);assert(g.helpers.every(h=>!h.hp));
  p.x=boss.f.x+175;boss.cool=100;
  for(let i=0;i<520&&!g.helpers.some(h=>h.hp);i++){
    if(boss.skill==='sun')p.x=boss.markX+65;
    advance(1);
  }
  assert.equal(g.helpers.filter(h=>h.hp).length,1);
  const first=g.helpers.find(h=>h.hp);
  assert.equal(first.hp,2);
  advance(165);assert(g.bullets.some(b=>b.source===first));
  advance(400);assert.equal(g.helpers.filter(h=>h.hp).length,2);
  boss.hp=12;advance(165);
  assert(boss.enraged);assert(g.helpers.every(h=>h.hp===2));
  g.hit(first,1,'return');assert.equal(first.hp,1);
  g.hit(boss,boss.hp,'return');
  assert(g.helpers.every(h=>!h.hp&&!h.sprout));
  assert(g.bullets.every(b=>b.gone));
  g.rewind();
  assert(g.helpers.every(h=>!h.hp&&!h.sprout));assert.equal(g.bullets.length,0);
  assert.equal(g.squads[3].hp,48);
}
console.log('Boss IV volleys, summons, cancellation, cleanup and developer flags passed.');