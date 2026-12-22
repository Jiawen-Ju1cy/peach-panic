'use strict';
const assert=require('node:assert/strict');
const {Game,stepTime}=require('./recorded');
const moves=require('./duels');
const shot=(g,kind={})=>({x:g.p.x,y:g.p.y-12,vx:0,vy:0,life:1,...kind});
for(const hard of [false,true]){
  const g=new Game(undefined,hard);
  assert(!g.invincible);
  g.toggleInvincibility();
  g.bullets.push(shot(g),shot(g,{riposte:true}),shot(g,{royal:true}),shot(g,{source:{summoned:true}}));
  g.tick({x:1});
  assert(!g.dead&&!g.assisted&&!g.deaths);
  assert.equal(g.bullets.length,0);
  g.bullets.push(shot(g,{x:g.p.x+10}));
  g.tick({hit:true});
  assert(g.bullets[0].back);
  const p=g.p;
  g.saws=[{x:p.x,home:p.y-12,amp:0,period:1}];
  g.traps=[[p.x-4,p.y,8]];
  g.tick();assert(!g.dead);
  g.waves=[{x:p.x,y:p.y,vx:1,source:{f:{x:0},gate:{x:p.x+300}}}];
  moves.waves(g,stepTime);assert(!g.dead);
  for(const skill of ['beat','echo','lunge','cut','blaze']){
    const e={skill,from:p.x,to:p.x,x:p.x,y:p.y,f:p.floor,gate:{x:p.x+99},hp:1,max:2,
      markX:p.x,markY:p.y-13,span:1,timer:stepTime};
    moves.update(g,e,stepTime);
    assert(!g.dead&&!p.stun&&e.skill!==skill,skill);
  }
  g.restore({flag:2,total:44,splits:[1400,5280],kills:2,deaths:0});
  for(let i=1;i<=2;i++){
    g.p.y=g.bottom+100;g.p.floor=null;g.tick({x:1});
    assert(g.dead>0);assert.equal(g.cause,'fall');assert.equal(g.deaths,i);
    for(let j=0;j<70;j++)g.tick();
    assert(g.invincible&&!g.assisted&&!g.dead);
    assert.equal(g.deaths,i);
    assert.equal(g.p.x,g.map.flags[hard?0:2].x);
    assert(hard?g.total===0:g.total>44);
    assert.deepEqual(g.splits,hard?[]:[1400,5280]);
    g.bullets.push(shot(g));g.tick({x:1});
    assert(!g.dead);assert.equal(g.deaths,i);
  }
  g.toggleInvincibility();g.bullets.push(shot(g));g.tick({x:1});
  assert.equal(g.cause,'pit');
  assert.equal(g.deaths,3);
}
console.log('Both modes passed. Each fall counts once and projectile immunity survives respawn.');
