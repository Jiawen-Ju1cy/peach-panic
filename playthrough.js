'use strict';
const assert=require('node:assert/strict');
const {Game,SPRING,stepTime}=require('./recorded');
const routes=require('./continuous.json');
function play(game,sequence){
  for(const run of sequence.split(' ')){
    const [,length,keys]=/^(\d+)([RLHJAK]*)$/.exec(run);
    const input={x:+keys.includes('R')-keys.includes('L'),hold:keys.includes('H'),
      jump:keys.includes('J'),hit:keys.includes('A'),dash:keys.includes('K')};
    for(let i=0;i<Number(length);i++)game.tick(input);
  }
}
// Close range must not suppress single shots, fans or follow-up shots.
for(const kind of ['pad','C','M','T','F','boss']){
  const g=new Game();
  const e=g.foes.find(o=>kind==='boss'?o.boss:kind==='pad'?o.pad:!o.boss&&!o.pad&&o.key===kind);
  g.locals=[e];
  g.p.x=e.x-e.w-15;g.p.y=e.y;e.cool=0;
  const advance=n=>{for(let i=0;i<n;i++)g.enemies(1/120);};
  advance(1);assert.ok(e.wind>0,kind);
  assert.equal(e.wind,e.windLength);
  const facing=e.dir,angle=e.angle;
  advance(66);
  assert.ok(e.recoil>0&&e.recoil<=.18);
  assert.equal(e.spitDir,facing);assert.equal(e.spitAngle,angle);
  assert.equal(g.bullets.length,kind==='F'?3:1,kind);
  if(kind==='M'){advance(40);assert.equal(g.bullets.length,2);}
}
// An impact and a shot can animate at the same time. Neither timer
// affects the projectile, and both finish before the next volley.
{
  const g=new Game(),e=g.foes[0];
  g.locals=[e];g.p.x=e.x+30;
  g.aim(e,'single',stepTime);
  g.bounce(e,{vx:0,vy:-SPRING.speed});
  g.enemies(stepTime);
  assert.ok(e.recoil>0&&e.squish>0);
  assert.equal(g.bullets.length,1);
  for(let i=0;i<33;i++)g.enemies(stepTime);
  assert.equal(e.recoil,0);assert.equal(e.squish,0);
}
// A bounce does not interrupt a shot or restart the cooldown.
{
  const g=new Game(),e=g.foes[0];g.p.x=e.x+18;e.cool=0;
  g.tick({x:1});assert.equal(g.p.spring,true);assert.ok(e.wind>0);
  for(let i=0;i<68;i++)g.tick();
  assert.ok(g.bullets.some(b=>b.source===e));
  assert.equal(g.dead,0);
}
{
  const g=new Game(),e=g.foes[0];g.p.x=e.x+18;e.cool=.22;
  g.tick({x:1});assert.ok(e.cool>0&&e.cool<.22);
}
// Contact is passive, even during a dash or an attack. No repeat until separated.
for(const side of [-1,1])for(const dash of [true,false]){
  let count=0;
  const g=new Game(n=>{if(n==='bounce')count++;}),e=g.foes[0];
  g.p.x=e.x+side*18;g.p.face=-side;e.cool=0;
  g.tick({x:-side,dash,hit:true});
  assert.equal(g.p.vx,side*SPRING.speed);assert.equal(g.p.vy,0);assert.equal(g.p.dash,0);
  assert.equal(e.hp,2);assert.equal(g.p.ready,true);
  g.tick({dash:true});
  assert.ok(g.p.dash>0);assert.equal(Math.sign(g.p.vx),side);
  assert.equal(g.p.slide,0);assert.equal(g.p.spring,false);
  for(let i=0;i<7;i++)g.tick();
  assert.equal(count,1);assert.equal(g.dead,0);
}
// A single input starts play. Releasing it must not stall the peach at
// the old left patrol limit, even after it has begun aiming.
{
  let hits=0,shots=0;
  const g=new Game(n=>{if(n==='bounce')hits++;if(n==='pit')shots++;});
  g.tick({x:1});
  for(let i=0;i<110;i++)g.tick();
  assert.equal(hits,1);assert.equal(shots,1);
  assert.ok(g.p.x<20&&!g.dead);
}
// Facing the peach leaves the front exposed, even at the last supported pixel.
{
  const g=new Game(),e=g.foes[0];
  g.moving=true;g.p.face=-1;g.p.x=e.f.x+e.f.w+5;e.x=g.p.x-42;
  for(let i=0;i<34;i++)g.tick();
  assert.ok(g.p.x>e.f.x+e.f.w+60&&g.p.spring);
}
// Keep a live target at point-blank range for multiple volleys. Isolate
// the gun timer so neither player death nor a bounce ends this measurement.
for(const eType of ['pad','C','F','M','T','boss','relay']){
  const g=new Game(),e=g.foes.find(o=>eType==='pad'?o.pad:eType==='boss'?o.boss:
    eType==='relay'?o.relay:o.key===eType&&!o.pad&&!o.relay&&!o.lockX);
  g.locals=[e];
  for(let i=0;i<(e.boss?1260:780);i++){
    g.p.x=e.x+e.w+7;g.p.y=e.y;
    if(i===50&&!e.boss)g.hit(e);
    g.enemies(stepTime);
  }
  assert.ok(e.mode>=3,eType);
}
// A hit during wind-up cannot postpone the first shot.
{
  const g=new Game(),e=g.foes[0];e.cool=0;g.locals=[e];
  for(let i=0;i<60;i++)g.enemies(stepTime);
  g.hit(e);assert.ok(e.wind>0);
  for(let i=0;i<8;i++)g.enemies(stepTime);
  assert.equal(g.bullets.length,1);
}
// A stationary player launched by a pursuing peach skids across the ground.
for(const side of [-1,1]){
  const g=new Game(),e=g.foes[0],p=g.p;
  g.moving=true;p.x=e.x+side*34;p.face=-side;
  for(let i=0;i<30&&!p.spring;i++)g.tick();
  assert.equal(p.vx,side*SPRING.speed);assert.equal(p.vy,0);
  const x=p.x;
  for(let i=0;i<10;i++)g.tick();
  assert.equal(p.y,e.y);assert.ok((p.x-x)*side>55);
}
// Reach exactly the same contact point with different incoming velocities,
// facing directions, and movement keys. Compare the actual launch vectors.
for(const dx of [-12,-8,0,8,12]){
  const dy=-22*Math.sqrt(1-(dx/20)**2);
  for(const side of [-1,1]){
    const g=new Game(),e=g.foes[0],p=g.p;
    const vx=side*125,vy=side===1?380:200;
    g.moving=true;e.stationary=true; // Hold the contact point fixed while varying the approach.
    Object.assign(p,{x:e.x+dx-vx*stepTime,y:e.y+dy-vy*stepTime,
      floor:null,face:side,vx:vx-side*17.5,vy:vy-SPRING.gravity*stepTime});
    // Continue a fraction of a tick beyond contact to exercise interpolation.
    p.y+=.00001;
    g.tick({x:side});
    assert.equal(p.spring,true);
    assert.ok(Math.abs(p.vx-SPRING.speed*dx/Math.hypot(dx,dy))<.05);
    assert.ok(Math.abs(p.vy-SPRING.speed*dy/Math.hypot(dx,dy))<.05);
  }
}
{
  const g=new Game(),e=g.foes[0];g.moving=true;e.cool=0;
  g.tick();assert.equal(e.action,'single');
  for(let i=0;i<70;i++)g.tick();
  assert.ok(g.bullets.length>0);
}
{
  const g=new Game(),e=g.foes[0];g.p.x=e.x-46;
  g.tick({hit:true});assert.equal(e.hp,1);
  for(let i=0;i<42;i++)g.tick({x:i<8?1:0});
  g.tick({hit:true});assert.equal(e.hp,0);
  for(let i=0;i<200;i++)g.tick();
  assert.equal(e.hp,2);
}
// Steering starts on the very next tick, including a level hit. Compare
// against an unsteered bounce with the same impulse in both directions.
for(const side of [-1,1]){
  function startBounce(vx,vy){
    const g=new Game();
    g.moving=true;
    const peach=g.foes[0];
    g.p.x=240;g.p.y=peach.y-(vy?22:0);
    g.bounce(peach,{vx:vx*side,vy});
    peach.hp=0;
    return g;
  }
  const skid=startBounce(SPRING.speed,0);
  skid.tick({x:-side});
  assert.ok(skid.p.slide>0&&skid.p.vx*side<SPRING.speed&&skid.p.vx*side>0);
  const free=startBounce(300,-650),turn=startBounce(300,-650),push=startBounce(300,-650);
  for(let i=0;i<12;i++){
    free.tick();turn.tick({x:-side});push.tick({x:side});
    assert.equal(free.p.vx,side*300);
    assert.equal(turn.p.y,free.p.y);assert.equal(push.p.vy,free.p.vy);
    assert.ok(turn.p.vx*side<300&&push.p.vx*side>300);
  }
  const trimmed=turn.p.vx;
  turn.tick();assert.equal(turn.p.vx,trimmed);
  for(let i=0;i<18;i++)turn.tick({x:-side});
  assert.ok(turn.p.spring&&turn.p.vx*side<0&&turn.p.face===-side);
  assert.ok(turn.p.ready);
  const vertical=startBounce(0,-SPRING.speed);
  for(let i=0;i<80;i++)vertical.tick();
  assert.equal(vertical.p.x,240);assert.ok(vertical.p.vy>0);
  for(let i=0;i<18;i++)vertical.tick({x:side});
  assert.ok((vertical.p.x-240)*side>15&&vertical.p.spring);
  for(let i=0;i<12;i++)vertical.tick();
  assert.equal(Math.abs(vertical.p.vx),0);
}
// Wait for the actual cue and a short reaction interval, not the old
// pre-knockback timing. The first landing now nudges the peach away.
function prepareFirstJump(g){
  const a=g.map.springs[0];
  for(let i=0;i<216;i++)g.tick({jump:i===0,hold:true,x:1});
  assert.ok(g.p.x>=a.start&&g.p.x<=a.end&&g.p.floor===a.f);
  for(let i=0;i<150&&g.p.x-g.foes[0].x>61;i++)g.tick();
  assert.ok(g.p.luring&&g.p.x-g.foes[0].x<=61);
  for(let i=0;i<18;i++)g.tick();
  assert.ok(!g.dead&&g.p.luring);
}
{
  const g=new Game(),a=g.map.springs[0];
  prepareFirstJump(g);
  let high=0;
  for(let i=0;i<230;i++){g.tick({jump:i===0,hold:true});high=Math.max(high,a.f.y-g.p.y);}
  assert.equal(g.p.floor,a.dest);assert.ok(high>190);
}
// Cancel a real launch on ascent or descent. No second air dash or
// residual launch momentum. A subsequent landing restores the dash.
for(const direction of [-1,0,1])for(const delay of [18,80]){
  let dashes=0;
  const g=new Game(name=>{if(name==='dash')dashes++;}),p=g.p;
  prepareFirstJump(g);
  for(let i=0;i<110&&!p.spring;i++)g.tick({jump:i===0,hold:true});
  assert.ok(p.spring&&p.vx>0);
  for(let i=0;i<delay;i++)g.tick();
  assert.ok(delay===18?p.vy<0:p.vy>0);
  g.tick({dash:true,x:direction});
  assert.equal(p.spring,false);assert.equal(p.vy,0);
  assert.equal(p.vx,(direction||1)*575);assert.equal(p.ready,false);
  for(let i=0;i<20;i++)g.tick({dash:true});
  assert.equal(dashes,1);assert.equal(p.dash,0);
  assert.ok(p.vy>0&&Math.abs(p.vx)<=170);
  if(delay===80&&direction>=0){
    for(let i=0;i<70&&!p.floor;i++)g.tick({x:1});
    assert.equal(p.floor,g.map.springs[0].dest);assert.equal(p.ready,true);
  }
}
// At these two timings the dash out of the first bounce used to miss the
// high platform by a few pixels, horizontally and vertically.
for(const delay of [37,38]){
  const g=new Game(),p=g.p,dest=g.map.springs[0].dest;
  prepareFirstJump(g);
  for(let i=0;i<110&&!p.spring;i++)g.tick({jump:i===0,hold:true});
  for(let i=0;i<delay;i++)g.tick();
  for(let i=0;i<100&&!p.floor;i++)g.tick({x:1,dash:i===0});
  assert.equal(p.floor,dest);assert.equal(p.x,dest.x-3);
  for(let i=0;i<20;i++)g.tick();
  assert.equal(p.floor,dest);assert.ok(p.ready);
}
// Exercise both lips with a single local platform and no enemies.
function edgeCase(side,{gap=5,below=-1,vx=120,vy=180,type='steel',crack=0,spring=false}={}){
  const g=new Game(),p=g.p;
  const f={x:90,y:200,home:200,prev:200,w:60,type,crack,amp:12,period:3};
  const edge=side===1?f.x:f.x+f.w;
  g.floors=[f];g.locals=[];g.center=120;g.moving=true;
  Object.assign(p,{x:edge-side*(gap+6),y:f.y+below,floor:null,
    vx:side*vx,vy,spring,launchX:side*vx,ready:false});
  g.tick();
  return {g,f,p,edge};
}
for(const side of [-1,1]){
  for(const opts of [{},{type:'lift'},{type:'break'},{below:3},{spring:true,vx:300}]){
    const {f,p,edge}=edgeCase(side,opts);
    assert.equal(p.floor,f);assert.equal(p.y,f.y);assert.equal(p.x,edge-3*side);
    assert.ok(p.ready&&!p.spring);if(f.type==='break')assert.ok(f.crack>0);
  }
  for(const opts of [{gap:9},{below:6},{vy:-120,below:3},{below:3,vx:0},
    {vx:-120},{type:'break',crack:1},{gap:-19,below:2}]){
    assert.equal(edgeCase(side,opts).p.floor,null);
  }
  const {g,p}=edgeCase(side);
  for(let i=0;i<26;i++)g.tick({x:-side});
  assert.equal(p.floor,null);assert.ok(p.y>200);
}
// Sweep dash timing through a full normal jump. A full jump maximizes height.
// Even at the lowest lift position and with maximum steering, bouncing
// from the original peach position is insufficient to reach the lip.
{
  const g=new Game();let high=0;
  for(let dash=-1;dash<90;dash++){
    g.restore();g.foes[0].hp=0;
    const start=g.p.y;
    for(let i=0;i<110;i++){
      g.tick({jump:i===0,x:1,hold:true,dash:i===dash});
      high=Math.max(high,start-g.p.y);
    }
    assert.ok(g.p.x-57<250);
  }
  assert.ok(high>70&&high<76);
  for(const pad of g.map.springs){
    const rise=pad.rise-(pad.dest.type==='lift'?pad.dest.amp:0);
    assert.ok(rise>high);
    const e=g.foes[pad.peach];
    // Give steering the whole flight even though acceleration takes time.
    // Include the 5px vertical and 6px horizontal ledge assists.
    const {speed:v,gravity:a}=SPRING;
    const steer=pad.relay===undefined?SPRING.steer:SPRING.relaySteer;
    const ascent=Math.sqrt(v*v-2*a*(rise-e.h-5));
    const time=(v+ascent)/a+stepTime;
    const range=Math.max(170*time,v/a*ascent+steer*time+v*stepTime);
    assert.ok(e.x+e.w+6+range<pad.dest.x-12);
  }
}
{
  // Jump straight through the first overhead ledge and land on it.
  const g=new Game(),[base,ledge]=g.map.towers[0].steps;
  Object.assign(g.p,{x:ledge.x+13,y:base.y,floor:base});
  g.anchor=base.y;let passed=false;
  for(let i=0;i<140;i++){
    g.tick({jump:i===0,hold:true});
    if(g.p.vy<0&&g.p.y<ledge.y)passed=true;
  }
  assert.ok(passed);assert.equal(g.p.floor,ledge);assert.equal(g.p.y,ledge.y);
  for(let i=0;i<5;i++)g.tick({dash:i===0});
  assert.equal(g.p.floor,ledge);
}
{
  const g=new Game(undefined,true);
  play(g,routes[0]);assert.equal(g.flag,1);
  g.p.attack=g.p.dash=0;
  g.bullets.push({x:g.p.x,y:g.p.y-10,vx:0,vy:0,life:1});
  g.tick();assert.ok(g.dead>0);
  for(let i=0;i<70;i++)g.tick();
  assert.equal(g.flag,0);assert.equal(g.p.x,g.map.flags[0].x);
  assert.equal(g.deaths,1);assert.equal(g.total,0);assert.equal(g.kills,0);
  assert.equal(g.bullets.length,0);
  assert.ok(g.foes.every(e=>e.hp===(e.boss?e.max:2)));
}
console.log('Spring, combat, ledge correction, platforms and restart passed.');
// Free flight freezes the level, ignores collisions, and works past a live boss.
{
  const g=new Game(),p=g.p;
  g.toggleFlight();
  for(let i=0;i<120;i++)g.tick({x:1});
  assert.ok(p.x>g.foes[0].x&&!p.spring&&!g.dead);
  const y=p.y;
  for(let i=0;i<60;i++)g.tick({y:-1});
  const hover=p.y;g.tick();assert.ok(p.y===hover&&hover<y);
  const gate=g.squads[0].gate;
  while(p.x<gate.x+35)g.tick({x:1,boost:true});
  assert.equal(g.total,0);assert.ok(g.squads[0].hp>0);
  const x=p.x;
  g.toggleFlight();g.tick();
  assert.ok(!g.flying&&g.assisted&&p.x===x&&p.vy>0);
  g.restore();assert.ok(!g.assisted&&!g.flying);
  g.toggleFlight();
  for(let i=0;i<110;i++)g.tick({y:-1});
  g.toggleFlight();
  for(let i=0;i<100&&!g.p.floor;i++)g.tick();
  assert.ok(g.p.floor===g.map.flags[0].f&&!g.dead);
}
console.log('Free flight and landing passed.');
// Walk off the actual Summit tower, through the central gap to the base.
// The last takeoff point is 576 pixels above this safe landing.
for(const hard of [false,true]){
  const g=new Game(undefined,hard);
  g.restore({flag:9,total:0,kills:0,deaths:0});
  const tower=g.map.towers.at(-1),roof=tower.steps.at(-1),base=tower.steps[0];
  Object.assign(g.p,{x:roof.x+3,y:roof.y,floor:roof});
  g.anchor=roof.y;
  assert.equal(base.y-roof.y,576);
  for(let i=0;i<200&&g.p.floor!==base;i++)g.tick({x:i<25?-1:0});
  assert.equal(g.p.floor,base);assert.equal(g.deaths,0);
  assert.equal(g.p.y,base.y);assert.equal(g.anchor,base.y);
}
// A gap below the map kills at the same world coordinate after any launch.
for(const anchor of [-335,254,582]){
  const g=new Game();
  assert.ok(g.map.floors.every(f=>g.bottom>=f.home+(f.type==='lift'?f.amp:0)+180));
  g.moving=true;g.anchor=anchor;
  Object.assign(g.p,{x:520,y:g.bottom-5,vy:540,floor:null});
  g.tick();assert.equal(g.dead,0);assert.ok(g.p.y<g.bottom);
  g.tick();assert.equal(g.deaths,1);assert.ok(g.p.y>g.bottom);
  for(let i=0;i<70;i++)g.tick();
  assert.equal(g.p.floor,g.map.flags[0].f);
}
console.log('Summit drop, world fall boundary and respawn passed.');
// The last two ledges before the Cannery saw both give way.
{
  const g=new Game(),m=g.map;
  const ledge=m.path.find(f=>f.x<=57+.448*(m.width-115)&&f.x+f.w>=57+.448*(m.width-115));
  assert.equal(ledge.type,'break');
  assert.equal(m.path[m.path.indexOf(ledge)-1].type,'break');
  assert.ok(m.saws.some(s=>s.x>ledge.x+ledge.w&&s.x<ledge.x+ledge.w+70));
  g.restore({flag:4,total:0,deaths:0,kills:0});
  Object.assign(g.p,{x:ledge.x+ledge.w/2,y:ledge.y-1,vy:200,floor:null});
  g.anchor=ledge.y;g.moving=true;
  for(let i=0;i<58;i++)g.tick();
  assert.equal(g.p.floor,ledge);
  for(let i=0;i<12;i++)g.tick();
  assert.equal(g.p.floor,null);assert.ok(g.p.y>ledge.y);
  g.retry();assert.equal(ledge.crack,0);
}
// Each relay patrols both sides without a platform, even without a player
// above it. Air steering and dash remain available from the first bounce.
{
  const g=new Game(),pairs=g.map.springs.filter(a=>a.relay!==undefined);
  assert.equal(pairs.length,2);
  for(const a of pairs){
    g.restore();
    const e=g.foes[a.relay],cx=e.x;
    assert.ok(!g.map.floors.some(f=>f.x<cx+e.travel&&f.x+f.w>cx-e.travel));
    g.locals=[e];
    for(const [phase,sign] of [[.25,1],[.75,-1],[1,0]]){
      g.t=phase*e.period;g.enemies(stepTime);
      assert.ok(Math.abs(e.x-cx-sign*e.travel)<.001);
    }
    Object.assign(g.p,{x:a.end,y:a.f.y-20});
    g.moving=true;g.assisted=true;
    g.bounce(g.foes[a.peach],{vx:300,vy:-650});
    g.tick({x:-1});assert.ok(g.p.vx<300);
    g.tick({x:1});assert.equal(g.p.vx,300);
    g.tick({x:1});assert.ok(g.p.vx>300);
    g.tick({dash:true,x:-1});assert.ok(g.p.dash>0&&g.p.vx<0&&!g.p.spring);
  }
}
console.log('Cannery ledges and airborne patrols passed.');
// Continuous run from start to exit, with movement inputs only.
const events={},used=new Set(),relays=new Set();
const g=new Game((name,x,y,dir)=>{
  events[name]=(events[name]||0)+1;
  if(name==='bounce'){
    const e=g.locals.find(e=>e.squish>.25&&Math.abs(e.x-x)<=e.w+11);
    if(e?.relay)relays.add(e.id);
    if(e?.pad&&g.p.vy<0){
      used.add(e.pad.id);
      assert.ok(e.x-g.map.spawns[e.id].x>120);
      assert.equal(dir,1);
    }
  }
});
for(const sequence of routes)play(g,sequence);
assert.equal(g.finished,true);assert.equal(events.spawn,1);
assert.equal(g.deaths,0);assert.equal(events.marker,g.map.flags.length-1);
assert.ok(g.squads.every(e=>e.hp===0));
assert.ok(events.pit>0);
assert.equal(used.size,g.map.springs.length);
assert.equal(used.size,6);assert.equal(relays.size,2);
assert.ok(events.bounce>=used.size+relays.size);
assert.ok(g.foes.filter(e=>e.lockX).every(e=>!e.hp));
assert.equal(g.map.flags.length,11);
assert.equal(g.map.towers.length,4);
assert.ok(g.map.width/640>=60&&g.map.width/640<=80);
const hard=new Game(undefined,true);
for(const sequence of routes)play(hard,sequence);
assert.ok(hard.finished&&hard.deaths===0&&hard.total===g.total);
// Force a death at each real marker and check where the run resumes.
const campaign=new Game();
const sections=require('./sections.json');
for(const [index,route] of routes.entries()){
  let airborne=false,intercept=false;
  const retry=new Game(name=>{
    if(name==='dash'&&airborne)intercept=true;
    if(name==='bounce')airborne=retry.p.steer===SPRING.relaySteer;
  });
  retry.restore(campaign.checkpoint());
  const elapsed=retry.total;
  retry.die('pit');
  for(let j=0;j<70;j++)retry.tick();
  assert.equal(retry.flag,index);assert.equal(retry.p.floor,retry.map.flags[index].f);
  assert.equal(retry.deaths,1);assert.ok(retry.total>elapsed);
  assert.equal(retry.bullets.length,0);
  assert.ok(retry.barriers.every(e=>e.checkpoint<index?!e.hp:e.hp===e.max));
  play(retry,sections[index]);
  if(index===3||index===9)assert.ok(intercept);
  assert.equal(retry.deaths,1);
  if(index===routes.length-1)assert.ok(retry.finished);
  else assert.equal(retry.flag,index+1);
  play(campaign,route);
}
console.log('Both difficulties and all 11 respawns passed.');
console.log('Continuous route passed',g.total.toFixed(2),'seconds',events);
