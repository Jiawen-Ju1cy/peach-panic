'use strict';
const assert=require('node:assert/strict');
const {Game,stepTime}=require('./engine');
const fights=require('./duels');
const game=new Game(undefined,false,4317);
game.restore({flag:game.map.gates[1].checkpoint,total:0,kills:0,deaths:0});
const pirate=game.squads[1],floor=pirate.f;
game.p.x=floor.x+254;game.center=-Infinity;game.nearby();
const ledges=fights.highLedges(game,pirate);
assert.equal(ledges.length,2);
let traces=0,frames=0;
for(const f of ledges)for(const dir of [-1,1])for(const speed of [87,95,100,110,118,125]){
  const w=fights.ledgeWave(f,dir,speed,pirate);
  const g={p:{x:0,y:f.y},waves:[w],emit(){},die(){throw Error('Hit beyond the ledge');}};
  const first=dir===1?f.x+14:f.x+f.w-14,last=dir===1?f.x+f.w-14:f.x+14;
  let tick=0,turns=0;
  while(g.waves.length&&tick++<360){
    g.p.x=w.x<f.x+f.w/2?f.x-.01:f.x+f.w+.01;
    const before=Math.sign(w.vx);fights.waves(g,stepTime);
    assert(w.x>=f.x+14&&w.x<=f.x+f.w-14);
    if(tick===1)assert.equal(w.x,first);
    if(before!==Math.sign(w.vx)){turns++;assert.equal(w.x,last);}
    frames++;
  }
  assert(!g.waves.length);assert.equal(turns,0);
  assert.equal(w.x,last);
  const surface=fights.ledgeWave(f,dir,speed,pirate);
  let cause;
  fights.waves({p:{x:dir>0?f.x:f.x+f.w-.1,y:f.y},waves:[surface],die:s=>cause=s},stepTime);
  assert.equal(cause,'wave');traces++;
}
// Sample both corners, close quarters, a blocked destination and a crossing dash.
// A player's own approach is allowed. The boss must not contribute to closing
// the gap inside the buffer, even if the knight changes sides mid-surf.
let checks=0;
for(const bx of [42,48,75,117,300,404,444,498,518,526]){
  for(const px of [6,60,140,206,241,276,320,402,494,550]){
    for(const speed of [-170,0,170,575,-575]){
      const e={...pirate,x:floor.x+bx,skill:'tide',timer:stepTime,span:1,swell:230,current:1};
      const p={x:floor.x+px},g={p,waves:[],floors:ledges,emit(){}};
      fights.update(g,e,stepTime);
      const initial=p.x-e.x;
      if(Math.abs(initial)>=128)assert(Math.abs(e.to-p.x)>=128);
      if(initial)assert((p.x-e.to)*initial>0);
      for(let n=0;n<100&&e.skill==='surf';n++){
        p.x+=speed*stepTime;
        const last=e.x;
        fights.update(g,e,stepTime);
        if(Math.abs(p.x-e.x)<128-1e-7)assert(Math.abs(p.x-e.x)>=Math.abs(p.x-last)-1e-7);
        if(!speed&&initial)assert((p.x-e.x)*initial>0);
      }
      assert.equal(e.y,floor.y);assert.equal(e.skill,'rest');assert(e.timer>=.27);checks++;
    }
  }
}
// Run the pirate's own attack clock with the knight out of harm's way.
// Include half-health transitions during the fan and the tide warning.
let tides=0;
for(const phase of ['full','half','transition'])for(let k=1;k<=72;k++){
  const g=new Game(undefined,false,k*12688);
  g.restore({flag:5,total:0,deaths:0,kills:0});
  const e=g.squads[1];
  if(phase==='half')e.hp=e.max/2;
  Object.assign(g.p,{x:e.f.x+20+(k*197)%521,y:e.y-72,dash:1});
  g.center=-Infinity;g.nearby();g.locals=[e];e.x=e.f.x+42+(k*97)%480;
  let tick=0,clear=-Infinity,lastRebounded=false,rounds=0;
  g.emit=event=>{
    if(event==='tide'&&lastRebounded)assert.equal(g.waves.length,0);
    if(event!=='crest')return;
    rounds++;tides++;
    assert.equal(g.waves.length,4);
    assert((tick-clear)*stepTime>=(lastRebounded?.78:.49));
    lastRebounded=e.hp<=e.max/2;
    const marked=g.waves.filter(w=>w.echo);
    assert.equal(marked.length,+lastRebounded);
    if(marked.length){
      const w=marked[0];
      assert.equal(w.left,undefined);
      assert.equal(Math.sign(w.vx),e.x-e.f.x<e.gate.x-e.x?-1:1);
    }
  };
  for(;tick<5400;tick++){
    if(phase==='transition'&&tick===250+k*4)e.hp=e.max/2;
    g.enemies(stepTime);
    if(g.waves.length){
      fights.waves(g,stepTime);
      if(!g.waves.length)clear=tick;
    }
  }
  assert(rounds>=5);
}
console.log(traces+' wave paths, '+frames+' physics frames, '+checks+' surf approaches and '+tides+' separated tides passed.');
