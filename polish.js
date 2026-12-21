'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {Game}=require('./recorded');
const routes=require('./continuous.json'),rounds=require('./keyruns.json');
const base={flag:10,total:0,deaths:0,kills:0,half:true};
function play(s,step){
  for(const run of s.split(' ')){
    const k={x:+run.includes('R')-run.includes('L'),jump:run.includes('J'),hold:run.includes('H'),
      hit:run.includes('A'),dash:run.includes('K')};
    for(let i=0;i<parseInt(run);i++)step(k);
  }
}
// Replay actual key edges, with directions and actions chosen every 8 ticks.
for(const [phase,plans] of Object.entries(rounds)){
  for(const [flag,s] of Object.entries(plans)){
    const g=new Game(),half=phase==='half';
    g.restore({...base,flag:+flag,half},true,true);
    const e=g.squads.find(b=>b.checkpoint===+flag);
    assert.equal(e.hp,half?e.max/2:e.max);
    let prior={},i=0;
    play(s,k=>{
      const press={...k,jump:k.hold&&!prior.hold,hit:k.hit&&!prior.hit,dash:k.dash&&!prior.dash};
      if(press.hit||press.dash||press.jump)assert.equal(i%8,0);
      g.tick(press);prior=k;i++;
      assert(!g.dead&&g.assisted);
    });
    assert.equal(e.hp,0);
    g.rewind();
    assert.equal(g.squads[e.gate.rank].hp,half?e.max/2:e.max);
    g.die('fall');for(let i=0;i<65;i++)g.tick();
    assert.equal(g.practiceHalf,half);
    assert.equal(g.squads[e.gate.rank].hp,half?e.max/2:e.max);
    g.restore(base);
    assert.equal(g.squads[3].hp,48);
    assert(!g.practiceHalf&&!g.assisted);
  }
}
{
  const events=[];
  const g=new Game(n=>events.push(n));
  g.restore(base,true,true);
  // Isolate the double dash from the randomized first volley.
  play('80R 64RHJ 96R 32 1HJ 55H 1K 20',k=>g.tick(k));
  const p=g.p;
  g.bullets.push({x:p.x+34,y:p.y-16,vx:-170,vy:0,source:g.squads[3],life:1});
  play('1A 11 1K 5',k=>g.tick(k));
  assert.equal(events.filter(n=>n==='dash').length,2);
  assert.equal(events.filter(n=>n==='refill').length,1);
  assert(!g.dead&&!g.p.floor&&!g.p.ready&&g.p.dash>0);
}
for(const early of [true,false]){
  const g=new Game(),p=g.p;
  Object.assign(p,{floor:null,y:p.y-(early?7:48),vy:210,ready:false,coyote:0});
  g.tick({dash:true});assert.equal(p.dash,0);
  for(let i=0;i<(early?6:24);i++)g.tick();
  assert.equal(p.dash>0,early);
}
const store=new Map(),pb=new Map();
const context=vm.createContext({
  localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},atob,btoa,
  Ranks:{best:(hard,n)=>pb.get(+hard+'-'+n)??null}
});
const ghost=vm.runInContext(fs.readFileSync(require.resolve('./ghost'),'utf8')+'\nGhost',context);
for(const hard of [false,true]){
  let done=0;
  const g=new Game(name=>{
    if(name==='spawn')ghost.reset();
    if(name==='marker'||name==='win'){
      ghost.finish(g);
      pb.set(+hard+'-'+(++done),g.lastSegment);
    }
  },hard);
  for(const [i,s]of routes.entries()){
    const start=g.p.x;
    play(s,k=>{ghost.record(g);g.tick(k);});
    const last=g.lastSegment;
    ghost.reset();ghost.title({flag:i,hardcore:hard});
    assert.equal(ghost.pose(0).x,Math.round(start));
    assert.equal(ghost.pose(last).x,Math.round(g.p.x));
    assert.equal(ghost.pose(last+1),null);
  }
  assert.equal(done,11);assert(g.finished);
}
assert.equal(store.size,22);
const before=JSON.stringify([...store]);
const practice=new Game(n=>{if(n==='marker')ghost.finish(practice)});
practice.restore(null,true,true);ghost.reset();
play(routes[0],k=>{ghost.record(practice);practice.tick(k)});
assert.equal(JSON.stringify([...store]),before);
context.localStorage.getItem=()=>{throw Error('blocked')};
ghost.reset();ghost.title(practice);assert.equal(ghost.pose(0),null);
console.log('All 8 keyboard fights, half-HP restores, aerial recharge, buffered dash, 22 ghosts and practice isolation passed.');
