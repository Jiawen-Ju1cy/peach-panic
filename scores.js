'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const {Game}=require('./recorded');
const routes=require('./continuous.json');
const code=fs.readFileSync(require.resolve('./ranks'),'utf8');
const stored=new Map(),server=new Map(),events={};
let online=false,lostAck=true;
const ctx=vm.createContext({
  crypto,AbortSignal,location:new URL('https://jiawen-ju1cy.github.io/peach-panic/'),
  window:{addEventListener:(name,f)=>events[name]=f},
  localStorage:{getItem:key=>stored.get(key),setItem:(key,val)=>stored.set(key,val)},
  fetch:async(url,options)=>{
    if(!online)throw Error('offline');
    if(url==='./scores.json')return {ok:true,json:()=>({url:'https://demo.firebaseio.com'})};
    if(options.method==='PUT'){
      if(server.has(url))return {ok:false};
      server.set(url,JSON.parse(options.body));
      if(lostAck){lostAck=false;throw Error('Lost response');}
    }
    return {ok:true,json:()=>server.get(url)};
  }
});
const board=vm.runInContext(code+'\nRanks',ctx);
function play(g,sequence,reference){
  for(const r of sequence.split(' ')){
    const input={x:+r.includes('R')-r.includes('L'),hit:r.includes('A'),hold:r.includes('H'),jump:r.includes('J'),dash:r.includes('K')};
    for(let i=0;i<parseInt(r);i++){
      if(!reference){g.tick(input);continue;}
      // Reproduce the actual takeoff ticks. Early buffered presses in the
      // normal recording would now trigger immediate midair jumps.
      reference.jumped=false;
      reference.tick(input);
      g.tick({...input,jump:reference.jumped});
    }
  }
}
async function main(){
  for(const hard of [false,true]){
    const g=new Game(name=>{
      if(name==='marker')board.flag(g);
      if(name==='win')board.finish(g);
    },hard);
    for(const s of routes)play(g,s);
    assert(g.finished);assert.equal(g.splits.length,11);
    const time=g.total;g.tick();assert.equal(g.total,time);
    const test=new Game(undefined,hard);
    play(test,routes[0]);test.tick({x:1});
    const before=test.total;
    test.rewind();assert.equal(test.p.x,test.map.flags[1].x);
    assert.equal(test.total,before);assert.equal(test.assisted,hard);
    const cp=test.checkpoint();
    test.restore(cp);assert.deepEqual(test.splits,cp.splits);
    test.toggleFlight();test.rewind();assert(test.assisted&&!test.flying);
    board.finish(test);
  }
  const data=()=>JSON.parse(stored.get('peach.scores.1'));
  assert.equal(data().queue.length,24);
  await events.online();online=true;
  await events.online();
  assert.equal(server.size,24);assert.equal(data().queue.length,0);
  for(const hard of [0,1]){
    const rows=[...server.values()].filter(r=>r.hard===hard);
    const full=rows.find(r=>r.stage===0);
    assert.equal(rows.filter(r=>r.stage>0).reduce((a,b)=>a+b.ticks,0),full.ticks);
    assert.equal(full.deaths,0);
  }
  // Replay with the switch on. Tied splits keep their existing best,
  // while each finish is saved and synced to the same difficulty.
  for(const hard of [false,true]){
    const g=new Game(name=>{
      if(name==='marker')board.flag(g);
      if(name==='win')board.finish(g);
    },hard);
    g.toggleInvincibility();
    g.bullets.push({x:g.p.x,y:g.p.y-12,vx:0,vy:0,life:1});
    const reference=new Game(name=>{if(name==='jump')reference.jumped=true;},hard);
    for(const s of routes)play(g,s,reference);
    assert(g.finished&&!g.assisted&&g.invincible&&!g.deaths);
    await events.online();
    const clears=[...server.values()].filter(r=>r.stage===0&&r.hard===+hard);
    assert.equal(clears.length,2);
    assert.deepEqual(clears[0],clears[1]);
  }
  assert.equal(server.size,26);assert.equal(data().queue.length,0);
  console.log('11 splits, finish times, practice exclusions, both modes, offline retry and lost acknowledgement passed.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
