'use strict';
const assert=require('node:assert/strict');
const {Game,stepTime,groundSword,touchesBlade,reflectPit}=require('./engine');
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b);
function setup(face=1){
  const events=[];
  const g=new Game(n=>events.push(n)),p=g.p,e=g.foes[0];
  g.moving=true;p.face=face;p.x=192;e.x=p.x+face*129;e.cool=8;
  g.locals=[e];
  return {g,p,e,events};
}
for(const face of [-1,1]){
  // Changing height or the side of contact should change the trajectory.
  for(const height of [0,-18,9]){
    const {g,p,e,events}=setup(face);
    const x=face*33;
    const b={x:p.x+x+face,y:p.y-13+height,vx:-face*120,vy:0,life:2,source:e};
    g.bullets=[b];g.tick({hit:true});
    const r=Math.hypot(x,height);
    assert.equal(b.back,true);near(b.vx,324*x/r);near(b.vy,324*height/r);
    assert(events.includes('parry'));
    for(let i=0;i<45;i++)g.tick();
    assert.equal(e.hp,height===0?1:2);
    assert.equal(g.dead,0);
    if(!height)assert.equal(g.bullets.length,0);
  }
  // A centered pit from a real enemy hits its owner, and only once.
  {
    const {g,p,e}=setup(face);
    g.aim(e,'single',stepTime);
    for(let i=0;i<100&&!g.dead&&e.hp===2;i++){
      g.tick({hit:g.bullets.some(b=>!b.back&&Math.abs(b.x-p.x)<43)});
    }
    assert.equal(e.hp,1);assert.equal(g.bullets.length,0);assert(!g.dead);
  }
  // A different peach can intercept the return.
  {
    const {g,p,e}=setup(face);
    const other={...e,x:p.x+face*76};
    g.locals.push(other);
    g.bullets=[{x:p.x+face*39,y:p.y-13,vx:0,vy:0,life:2,source:e}];
    g.tick({hit:true});
    for(let i=0;i<18;i++)g.tick();
    assert.equal(e.hp,2);assert.equal(other.hp,1);assert.equal(g.bullets.length,0);
    const b={x:p.x,y:p.y-13};reflectPit(p,b);
    near(b.vx,face*324);near(b.vy,0);
  }
  // A peach approaching the trailing tip gets pushed, with firing unaffected.
  {
    const {g,p,e,events}=setup(face);
    e.x=p.x-face*73;
    g.aim(e,'single',.10);
    for(let i=0;i<12&&!e.shove;i++)g.tick();
    assert.equal(Math.sign(e.shove),-face);
    const start=e.x;
    for(let i=0;i<16;i++)g.tick();
    assert((e.x-start)*face<-12);assert(!p.spring);assert.equal(e.hp,2);
    assert.equal(events.filter(n=>n==='clank').length,1);
    assert(events.includes('pit'));assert(!e.flash&&!g.kills);
  }
  // The blade also works while running. It cannot block during attacks,
  // vaults or dashes and should not protect the knight's front.
  for(const input of [{x:face},{hit:true},{jump:true,hold:true},{dash:true}]){
    const {g,p,e,events}=setup(face);
    e.x=p.x-face*48;
    g.tick(input);
    assert.equal(events.includes('clank'),!!input.x);
    assert.equal(e.hp,2);
  }
  {
    const {p,e}=setup(face);
    const blade=groundSword(p,0);
    e.x=p.x-face*48;
    assert(touchesBlade(p,e,blade));
    e.y=p.y-21;assert(!touchesBlade(p,e,blade));
    e.y=p.y;e.x=p.x+face*42;assert(!touchesBlade(p,e,blade));
    e.x=p.x-face*70;assert(!touchesBlade(p,e,blade));
  }
}
// One clank per continuous overlap even if a platform edge prevents a skid.
{
  const {g,p,e,events}=setup();
  e.x=18;p.x=65;
  for(let i=0;i<65;i++)g.tick();
  assert.equal(e.x,18);assert.equal(e.hp,2);
  assert.equal(events.filter(n=>n==='clank').length,1);
}
console.log('Directional pit returns, damage, interception, dragging and firing passed.');