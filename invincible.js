'use strict';
const assert=require('node:assert/strict');
const {Game,stepTime}=require('./recorded');
const moves=require('./duels');
const shot=(g,kind={})=>({x:g.p.x,y:g.p.y-12,vx:0,vy:0,life:1,...kind});
function checkTide(hard,half){
  const g=new Game(undefined,hard);
  g.restore({flag:g.map.gates[1].checkpoint,total:0,kills:0,deaths:0});
  const e=g.squads[1];
  g.p.x=e.f.x+90;g.center=-Infinity;g.nearby();
  if(half)e.hp=e.max/2;
  Object.assign(e,{skill:'tide',timer:stepTime,span:1,swell:230,current:1,x:e.f.x+200,y:e.f.y});
  moves.update(g,e,stepTime);
  assert.equal(g.waves.length,4);
  const crests=g.waves;
  for(const crest of crests){
    const w={...crest};
    g.waves=[w];
    g.toggleInvincibility();
    let crossed=false,returned=false;
    for(let i=0;g.waves.length&&i<720;i++){
      // Stay inside the moving crest even after it reverses.
      g.p.x=w.x;g.p.y=w.y;
      moves.waves(g,stepTime);
      if(!w.gone&&!w.pause){
        if(w.returning)returned=true;else crossed=true;
      }
      assert(!g.dead&&!g.deaths);
    }
    assert(crossed&&!g.waves.length);
    assert.equal(returned,!!crest.echo);
    g.toggleInvincibility();
  }
  assert.equal(crests.filter(w=>w.echo).length,+half);
  g.toggleInvincibility();
  g.die('wave',g.p);
  assert(!g.dead&&!g.deaths&&!g.cause&&!g.impact);
  g.toggleInvincibility();
  const w=crests[0];
  g.p.x=w.x;g.p.y=w.y;g.waves=[w];
  moves.waves(g,stepTime);
  assert.equal(g.cause,'wave');assert.equal(g.deaths,1);
}
for(const hard of [false,true]){
  checkTide(hard,false);checkTide(hard,true);
  let jumps=0;
  const air=new Game(name=>{if(name==='jump')jumps++;},hard);
  const jump={jump:true,hold:true};
  air.tick(jump);
  const speed=air.p.vy;
  air.tick(jump);assert.equal(jumps,1);
  for(let i=0;i<48;i++)air.tick({hold:true});
  assert(air.p.vy>0);
  air.toggleInvincibility();
  for(let i=0;i<20;i++){
    air.tick(jump);
    assert.equal(air.p.vy,speed);
    assert(!air.p.vault);
    for(let j=0;j<10;j++)air.tick({hold:true});
    assert.equal(jumps,i+2);
    air.tick();
  }
  air.bounce({},{vx:722,vy:0});
  air.tick(jump);
  assert(!air.p.spring&&!air.p.slide&&air.p.vy===speed);
  air.tick({dash:true});
  air.tick(jump);
  for(let i=0;i<20&&air.p.dash>0;i++)air.tick({hold:true});
  assert.equal(air.p.vy,speed);
  assert(!air.p.ready);
  air.toggleInvincibility();
  air.tick(jump);
  assert.equal(jumps,23);
  assert(air.p.vy>speed);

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
console.log('Both modes passed. Floor, ledge and returning waves, air jumps, fall counts and respawn verified.');
