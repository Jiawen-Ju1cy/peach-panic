'use strict';
const assert=require('node:assert/strict');
const {Game,stepTime}=require('./engine');
const moves=require('./duels');
function setup(i,seed){
  const g=new Game(undefined,false,seed),flag=g.map.gates[i].checkpoint;
  g.restore({flag,total:0,deaths:0,kills:0});
  const e=g.squads[i],p=g.p;
  Object.assign(p,{x:e.f.x+230,y:e.y,floor:e.f});
  g.center=-Infinity;g.nearby();g.moving=true;
  return {g,e,p};
}
const patterns=new Set(),currents=new Set(),timings=new Set(),angles=new Set();
for(let i=0;i<36;i++){
  const seed=1831+i*274417;
  {
    const {g,e}=setup(0,seed);
    e.mode=1;moves.after(g,e,false);timings.add(e.span);
    assert(e.span>=.81&&e.span<=1.12);
  }
  {
    const {g,e,p}=setup(1,seed);
    moves.after(g,e,false);currents.add(e.current);
    const high=moves.highLedges(g,e);
    assert.equal(high.length,2);
    p.floor=high[i%2];p.y=p.floor.y;p.x=p.floor.x+45;
    for(let j=0;j<275&&!g.dead;j++)g.tick({hit:j%6===0});
    assert.equal(g.cause,'wave');
  }
  {
    const {g,e,p}=setup(2,seed);
    e.hp=16;e.mode=2;moves.after(g,e,true);
    patterns.add(e.skill+' '+e.combo);
    if(e.skill==='cross'){
      const x=p.x;
      if(i%2)p.x+=64;
      for(let j=0;j<135&&!g.dead;j++)moves.update(g,e,stepTime);
      assert.equal(e.markX,x);
      assert.equal(!!g.dead,i%2===0);
      if(g.dead)assert.equal(g.cause,'cross');
    }
  }
  {
    const {g,e,p}=setup(3,seed);
    e.enraged=true;e.mode=1;e.hp=21;moves.after(g,e,true);
    const sx=e.markX;
    assert(e.span>1&&Math.abs(e.second)>=107);angles.add(Math.sign(e.second));
    const h=g.helpers[0];h.hp=2;h.x=sx;
    p.x+=i%3===0?0:i%3===1?e.second:52;
    for(let j=0;j<175&&!g.dead;j++)moves.update(g,e,stepTime);
    assert.equal(e.markX,sx);assert.equal(h.hp,0);
    assert.equal(g.cause,i%3===2?null:'sun');
  }
}
assert.equal(patterns.size,4);assert.equal(angles.size,2);
assert.equal(currents.size,2);assert.equal(timings.size,36);
let trials=0;
for(let i=0;i<4;i++)for(const seed of [4317,7598234,42758559,1987254687]){
  const {g}=setup(i,seed),flag=g.flag;
  for(let x=6;x<=555;x+=8)for(const high of [false,true])for(const period of [6,13,35]){
    g.restore({flag,total:0,deaths:0,kills:0});
    const e=g.squads[i],p=g.p;
    const f=high?g.map.floors.find(f=>f.x<=e.f.x+x&&f.x+f.w>=e.f.x+x&&f.y===e.f.y-64):e.f;
    if(!f||!high&&Math.abs(x-404)<42)continue;
    trials++;
    Object.assign(p,{x:e.f.x+x,floor:f,y:f.y,face:x<404?1:-1});g.center=-Infinity;
    for(let t=0;t<120*85&&!g.dead&&e.hp;t++)g.tick({hit:t%period===0});
    assert(e.hp>0,JSON.stringify({i,x,high,seed,period}));
  }
}
console.log('36 attack seeds passed. Stationary J clears: 0 / '+trials);
