'use strict';
const createCityMap=typeof module==='undefined'?makeMap:require('./map.js').makeMap;
const fights=typeof module==='undefined'?Duels:require('./duels.js');
const stepTime = 1/120;
const clamp = (x,a,b)=>Math.min(b,Math.max(a,x));
const FOOT_HALF=6;
const BLADE=48;
// Same local outline as the rendered steel, excluding the hilt and guard.
const bladeOutline=[[6,-7],[14,-8],[BLADE,0],[42,9],[13,9],[6,5]];
function groundSword(p,bob){
  if(p.luring)return {x:-9,y:-16,angle:-2.13};
  const y=-12+bob;
  return {x:-8,y,angle:Math.PI-Math.asin(-y/BLADE),drag:true};
}
function touchesBlade(p,e,pose){
  const dx=(e.x-p.x)*p.face;
  if(!pose?.drag||dx>=0||dx< -58-e.w||e.y<p.y-26||e.y-e.h>p.y+1)return false;
  // Transform the fruit ellipse to a unit circle. Test each steel edge, as
  // well as the case where the center is entirely inside the polygon.
  const cs=Math.cos(pose.angle),sn=Math.sin(pose.angle);
  const cy=e.y-e.h/2-p.y;
  let ax,ay,inside=true;
  for(let i=-1;i<bladeOutline.length;i++){
    const [u,v]=bladeOutline.at(i);
    const bx=(pose.x+u*cs-v*sn-dx)/e.w,by=(pose.y+u*sn+v*cs-cy)/(e.h/2);
    if(i>=0){
      const x=bx-ax,y=by-ay,t=clamp(-(ax*x+ay*y)/(x*x+y*y),0,1);
      if((ax+x*t)**2+(ay+y*t)**2<=1)return true;
      if(ax*by-ay*bx<0)inside=false;
    }
    ax=bx;ay=by;
  }
  return inside;
}
function reflectPit(p,b){
  // Use the same torso center as enemy aim, independent of the shooter.
  const dx=b.x-p.x,dy=b.y-(p.y-13),r=Math.hypot(dx,dy);
  b.back=true;b.life=1.9;
  b.vx=r?324*dx/r:324*p.face;b.vy=r?324*dy/r:0;
}
const LEDGE={reach:6,rise:5,overlap:3};

// Only rescue a near miss at the incoming edge. Keep the normal landing
// sweep authoritative so a nearby higher ledge cannot steal a real landing.
function correctLedge(p,floors,oldX,oldFeet,maxX){
  let best=Infinity,targetX=p.x;
  for(const f of floors){
    if(f.crack>0&&f.crack<1.65)continue;
    const side=oldX<=f.x?1:oldX>=f.x+f.w?-1:0;
    if(!side)continue;
    const edge=side===1?f.x:f.x+f.w;
    const gap=(edge-p.x)*side-FOOT_HALF;
    const approach=(p.x-oldX)*side;
    const below=p.y-f.y,wasBelow=oldFeet-f.prev;
    if(approach<0||gap>LEDGE.reach||below<0||below>LEDGE.rise)continue;
    // A vertical fall can just miss the lip horizontally. A step up
    // from slightly below requires actual movement toward the platform.
    if(approach===0&&(wasBelow>0||below<=wasBelow))continue;
    const shift=Math.max(0,gap+LEDGE.overlap);
    const x=p.x+side*shift;
    if(x<9||x>maxX)continue;
    const cost=shift*shift+below*below;
    if(cost<best){best=cost;p.floor=f;targetX=x;}
  }
  p.x=targetX;
}

const RUN_SPEED=170,ACCEL=2100;
const SPRING={speed:722,steer:46,relaySteer:170,gravity:1120,slide:.19};
function steerBounce(p,x,dt){
  // Preserve the initial impulse. Countersteering can bleed it off all
  // the way to zero and then reverse, even during a sideways skid.
  const carry=clamp(p.vx,Math.min(0,p.launchX),Math.max(0,p.launchX));
  const target=x ? x*Math.max(RUN_SPEED,x*p.launchX+p.steer) : carry;
  p.vx=clamp(target,p.vx-ACCEL*dt,p.vx+ACCEL*dt);
}
// Both feet share the same baseline on a roof. The launch ray depends only
// on the point of contact, even if the player is dashing or standing still.
function launchVector(dx,dy){
  const length=Math.hypot(dx,dy);
  if(!length)return {vx:0,vy:-SPRING.speed};
  return {vx:SPRING.speed*dx/length,vy:SPRING.speed*dy/length};
}
function contact(p,e,prevX,prevY){
  const dx=p.x-e.x,dy=p.y-e.y,rx=e.w+6,ry=dy>0?24:e.h;
  // Count the outer edge on level ground. Never lose the skid to a
  // vertical rounding error as a player settles onto the same platform.
  if(Math.abs(dy)<.001&&Math.abs(dx)<=rx+5&&dx!==0)
    return launchVector(dx,0);
  if(Math.abs(dx)>rx||Math.abs(dy)>ry||(dx/rx)**2+(dy/ry)**2>1)return null;
  // Locate the first intersection with the rounded fruit between physics ticks.
  const a=prevX-e.prevX,b=prevY-e.y;
  let lo=0,hi=1;
  if((a/rx)**2+(b/ry)**2>1){
    for(let i=0;i<12;i++){
      const mid=(lo+hi)/2;
      if(((a+(dx-a)*mid)/rx)**2+((b+(dy-b)*mid)/ry)**2>1)lo=mid;
      else hi=mid;
    }
  }
  return launchVector(a+(dx-a)*hi,b+(dy-b)*hi);
}
const soloShot=[0],fanShot=[-.33,0,.33],wideFan=[-.48,-.24,0,.24,.48];
const summitFan=[-.66,-.44,-.22,0,.22,.44,.66];
// Shared by the aim guide and the actual volley.
function shotAngles(e){
  if(e.action!=='fan')return soloShot;
  const rage=e.boss&&e.hp<=e.max/2;
  if(e.gate?.rank===3)return rage?summitFan:wideFan;
  return rage?wideFan:fanShot;
}
function enemy(s){
  const {key,gate,f}=s,boss=!!gate;
  const hp=boss?fights.roster[gate.rank].hp:2;
  return {...s,hp,max:hp,boss,y:f.y,h:boss?48:22,w:boss?32:14,vx:0,vy:0,
    skill:'',timer:0,mirror:0,caught:0,dir:-1,flash:0,wind:0,cool:s.pad?.32:s.relay?1.15:boss?1.1:.65+(s.id%3)*.14,squish:0,mode:0,respawn:0,
    touching:false,onBlade:false,shove:0,offsetX:0,shot:0,action:'',windLength:0,recoil:0,spitDir:1,spitAngle:0,active:false};
}
class Game {
  constructor(emit=()=>{},hardcore=false,duelSeed=null){
    this.duelSeed=duelSeed;
    // A session switch. Checkpoint restores keep it, new runs start with it off.
    this.invincible=false;
    this.hardcore=hardcore;
    this.emit=emit;this.map=createCityMap();this.deaths=0;
    const heights=this.map.floors.map(f=>f.home);
    this.ceiling=Math.min(...heights)-180;
    // World Y increases downwards. Leave half a screen below the lowest
    // reachable platform, including the entire range of every lift.
    this.bottom=Math.max(...this.map.floors.map(f=>f.home+(f.type==='lift'?f.amp:0)))+180;
    this.restore();
  }
  checkpoint(){
    const cp={flag:this.flag,total:this.total,kills:this.savedKills,deaths:this.deaths,splits:this.splits.slice()};
    if(this.developer&&this.practiceHalf)cp.half=true;
    return cp;
  }
  retry(){
    if(this.developer)return this.rewind();
    this.restore(!this.hardcore&&!this.assisted?this.checkpoint():null);
  }
  rewind(){
    if(this.finished)return;
    const practice=this.assisted||this.hardcore;
    this.restore(this.checkpoint(),practice,this.developer);
  }
  split(){
    const stamp=Math.round(this.total*120);
    this.splits.push(stamp);
    this.lastSegment=stamp-this.segmentStart;
    this.segmentStart=stamp;
  }
  restore(save=null,practice=false,developer=false){
    this.developer=developer;
    this.flying=false;this.assisted=practice||developer;
    this.flag=save?.flag??0;this.total=save?.total??0;
    // An older save can be finished, but cannot invent times for missing flags.
    this.splits=Array.isArray(save?.splits)&&save.splits.length===this.flag?
      save.splits.slice():Array(this.flag).fill(null);
    this.segmentStart=Math.round(this.total*120);this.lastSegment=0;
    this.kills=this.savedKills=save?.kills??0;
    if(save)this.deaths=save.deaths;
    this.finished=false;
    const base=this.map.flags[this.flag];
    this.dead=0;this.cause=null;this.impact=null;this.moving=false;this.bullets=[];this.waves=[];this.t=0;
    this.p={x:base.x,y:base.y,vx:0,vy:0,face:1,floor:base.f,coyote:.085,buffer:0,
      ready:true,stun:0,dash:0,dashBuffer:0,attack:0,spring:false,launchX:0,slide:0,cool:0,cut:false,squash:0,queue:0};
    this.anchor=base.y;this.high=base.x;
    this.foes=this.map.spawns.map(enemy);
    // Only the section in progress resets. Earlier gates stay open.
    for(const e of this.foes)if(e.checkpoint<this.flag)e.hp=0;
    this.squads=this.foes.filter(e=>e.boss);
    // Gameplay randomness stays independent from drawing, sound and particles.
    // A supplied seed lets tests reproduce an exact input recording.
    const seed=this.duelSeed??Math.floor(Math.random()*2147483646)+1;
    for(const b of this.squads)b.rng=(seed+179909*b.gate.rank)%2147483647||1;
    const duel=this.squads.find(e=>e.checkpoint===this.flag);
    this.practiceHalf=!!(developer&&save?.half===true&&duel);
    if(this.practiceHalf)duel.hp=duel.max/2;
    const king=this.squads[3];
    king.callIn=1;king.enraged=false;
    // Reuse three slots, so a long fight never appends unbounded enemies.
    this.helpers=[0,1,2].map(i=>({
      ...enemy({id:this.foes.length+i,x:king.f.x+52,f:king.f,key:'C',summoned:true}),
      hp:0,sprout:0
    }));
    this.barriers=this.foes.filter(e=>e.boss||e.lockX);
    for(const f of this.map.floors){f.y=f.prev=f.home;f.crack=0;}
    for(const s of this.map.saws)s.y=s.home;
    this.center=-Infinity;this.nearby();
    this.emit('spawn',this.p.x,this.p.y);
  }
  toggleInvincibility(){
    if(this.dead||this.finished)return;
    this.invincible=!this.invincible;
    if(this.invincible)this.p.stun=0;
  }
  toggleFlight(){
    if(this.dead||this.finished)return;
    this.flying=!this.flying;
    this.assisted=this.developer=true;
    this.moving=true;
    const p=this.p;
    Object.assign(p,{vx:0,vy:0,floor:null,vault:null,stun:0,dash:0,dashBuffer:0,attack:0,slide:0,launchX:0,
      spring:false,ready:true,buffer:0,coyote:0,cool:0,queue:0,squash:0,cut:false});
    this.anchor=p.y;
    this.bullets=[];
    for(const e of this.locals)e.touching=false;
  }
  fly(k){
    const p=this.p,x=k.x||0,y=k.y||0;
    const speed=(k.boost?1080:310)/Math.max(1,Math.hypot(x,y));
    p.vx=x*speed;p.vy=y*speed;
    if(x)p.face=x;
    p.x=clamp(p.x+p.vx*stepTime,9,this.map.width-9);
    p.y=clamp(p.y+p.vy*stepTime,this.ceiling,this.bottom);
    this.anchor=p.y;
    this.nearby();
    const flags=this.map.flags,old=this.flag;
    // A practice flag can be tagged from above, in either direction.
    if(x>0)while(this.flag+1<flags.length&&p.x>=flags[this.flag+1].x-12)this.flag++;
    if(x<0)while(this.flag>0&&p.x<=flags[this.flag-1].x+12)this.flag--;
    if(old!==this.flag){
      this.practiceHalf=false;
      this.savedKills=this.kills;
      this.splits=Array(this.flag).fill(null);
      this.segmentStart=Math.round(this.total*120);
      const flag=flags[this.flag];
      this.emit('marker',flag.x,flag.y);
    }
  }
  nearby(){
    const x=this.p.x;
    if(Math.abs(x-this.center)<150)return;
    this.center=x;
    const near=a=>Math.abs(a.x-x)<970;
    this.floors=this.map.floors.filter(f=>f.x+f.w>x-970&&f.x<x+970);
    this.locals=this.foes.filter(e=>near(e)||e.boss).concat(this.helpers.filter(near));
    this.saws=this.map.saws.filter(near);
    this.traps=this.map.spikes.filter(a=>Math.abs(a[0]-x)<970);
  }
  get guard(){return this.squads.find(e=>e.hp>0&&this.p.x>=e.f.x-20&&this.p.x<e.gate.x+1);}
  get zone(){return this.map.zones.findLastIndex(z=>this.p.x>=z.x);}
  die(why,source){
    // All damage sources share this last check, including boss attacks.
    if(this.dead||this.finished||(this.invincible&&why!=='fall'))return;
    this.dead=.49;this.deaths++;
    this.cause=why;
    if(source)this.impact={x:source.x,y:source.y};
    this.emit('death',this.p.x,this.p.y-12,why);
  }
  hit(e,amount=1,kind='sword'){
    // A returned pit is consumed on its first hit, even during sword i-frames.
    if(e.hp<=0||(kind!=='return'&&(e.flash>0||e.lockX)))return;
    if(kind!=='return'&&(e.enraged||e.mirror||e.skill==='lunge'))return;
    e.hp=Math.max(0,e.hp-amount);
    if(e.gate?.rank===3&&!e.enraged&&e.hp<=e.max/2){
      e.hp=e.max/2;fights.rise(this,e);
    }
    e.flash=e.boss?.39:.32;
    if(!e.boss){
      if(!e.stationary&&!e.relay)e.x=clamp(e.x+Math.sign(e.x-this.p.x)*11,e.f.x+17,e.f.x+e.f.w-17);
    }
    if(!e.hp){
      if(e.boss){
        this.waves=this.waves.filter(w=>w.source!==e);
        for(const b of this.bullets)if(b.source===e)b.gone=true;
      }
      if(e.gate?.rank===3){
        for(const h of this.helpers){
          if(h.hp||h.sprout)this.emit('dismiss',h.x,h.y-10);
          h.hp=h.sprout=0;
        }
        for(const b of this.bullets)if(b.source?.summoned)b.gone=true;
      }
      if(e.pad||e.relay)e.respawn=1.65;
      this.kills++;
      this.emit('ko',e.x,e.y-15,e.lockX||e.boss?'Gate open':null);
    }else this.emit('bonk',e.x,e.y-20);
  }
  aim(e,action,delay){
    e.dir=Math.sign(this.p.x-e.x)||e.dir;
    e.wind=e.windLength=delay;e.action=action;
    e.angle=e.enraged?Math.atan2(this.p.y-13-(e.y-24),this.p.x-e.x):
      Math.atan2(this.p.y-13-(e.y-e.h*.6),this.p.x-e.x-e.dir*e.w);
  }
  fire(e){
    const {x,y}=fights.muzzle(e);
    const angles=shotAngles(e);
    const speed=e.enraged?251:e.boss?215:e.key==='T'?244:e.key==='M'?224:e.key==='C'?158:185;
    for(const spread of angles){
      const a=e.angle+spread;
      this.bullets.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,source:e,royal:!!e.enraged,life:2.4});
    }
    e.recoil=.18;e.spitDir=e.dir;e.spitAngle=e.angle;
    this.emit('pit',x,y);
  }
  bounce(e,{vx,vy}){
    const p=this.p;
    p.vault=null;
    p.steer=e.pad?.relay!==undefined?SPRING.relaySteer:SPRING.steer;
    p.spring=true;p.face=Math.sign(vx)||p.face;p.vx=p.launchX=vx;p.vy=vy;
    p.slide=vy===0?SPRING.slide:0;
    p.cut=true;p.coyote=p.buffer=p.dash=p.squash=0;p.floor=null;p.ready=true;
    this.anchor=p.y;
    e.squish=.26;
    this.emit('bounce',p.x,p.y,Math.sign(vx));
  }
  summon(king,dt){
    const rage=king.hp<=king.max/2;
    if(rage&&!king.enraged)fights.rise(this,king);
    king.callIn-=dt;
    const alive=this.helpers.filter(h=>h.hp||h.sprout);
    if(king.callIn>0||alive.length>=(rage?3:2))return;
    const p=this.p,h=this.helpers.find(a=>!a.hp&&!a.sprout);
    const side=(Math.sign(p.x-king.x)||-1)*(fights.roll(king)<.65?1:-1);
    // Try both flanks before looking farther down the arena.
    const x=[side*124,-side*142,side*198,-side*205,side*276,-side*276,side*352,-side*352].map(dx=>clamp(p.x+dx,king.f.x+36,king.gate.x-35))
      .find(x=>Math.abs(x-p.x)>=74&&Math.abs(x-king.x)>60&&alive.every(a=>Math.abs(a.x-x)>50));
    if(x===undefined)return;
    h.x=x;h.sprout=.96;
    king.callIn=(rage?2.35:3.2)+.64*fights.roll(king);
    this.emit('seed',x,h.y);
  }
  enemies(dt) {
    const p=this.p;
    for(const e of this.locals){
      if(e.sprout>0){
        e.sprout=Math.max(0,e.sprout-dt);
        if(e.sprout)continue;
        // A player standing on the warning gets a safe cancel, never a
        // surprise spring launch. The next wave can try a new position.
        if(Math.abs(e.x-p.x)<46&&Math.abs(e.y-p.y)<62){
          this.emit('dismiss',e.x,e.y-9);continue;
        }
        Object.assign(e,enemy({id:e.id,x:e.x,f:e.f,key:'C',summoned:true}),
          {prevX:e.x,cool:.46,dir:Math.sign(p.x-e.x)||1});
        this.emit('summon',e.x,e.y-9);
      }
      if(e.respawn>0){
        e.respawn=Math.max(0,e.respawn-dt);
        if(!e.respawn)Object.assign(e,enemy(this.map.spawns[e.id]));
      }
      if(!e.hp)continue;
      e.prevX=e.x;
      const pushed=e.shove!==0;
      // Knockback changes movement only. Keep the wind-up and shot timers live.
      if(e.relay||e.stationary){
        // Airborne enemies return to their patrol instead of snapping to a ledge.
        const path=e.relay?e.travel*Math.sin(this.t*2*Math.PI/e.period):0;
        e.offsetX=pushed?clamp(e.offsetX+e.shove*dt,-32,32):
          Math.sign(e.offsetX)*Math.max(0,Math.abs(e.offsetX)-105*dt);
        e.x=this.map.spawns[e.id].x+path+e.offsetX;
        e.vx=(e.x-e.prevX)/dt;
      }else if(pushed){
        const inset=e.boss?42:18,right=e.boss?e.gate.x-40:e.f.x+e.f.w-inset;
        e.x=clamp(e.x+e.shove*dt,e.f.x+inset,right);
      }
      if(pushed){
        e.shove=Math.sign(e.shove)*Math.max(0,Math.abs(e.shove)-1800*dt);
      }
      const dx=p.x-e.x,dist=Math.abs(dx),dy=Math.abs(p.y-e.y);
      e.recoil=Math.max(0,e.recoil-dt);
      e.squish=Math.max(0,e.squish-dt);
      e.flash=Math.max(0,e.flash-dt);
      e.active=e.summoned?p.x>=e.f.x-20&&p.x<this.squads[3].gate.x:
        e.pad?(p.x>=e.f.x-4&&p.x<e.f.x+e.f.w+25&&dy<240)||(dist<100&&dy<100):
        e.boss?p.x>=e.f.x-20&&(!this.assisted||p.x<=e.gate.x):dist<335&&dy<180;
      // Once aimed, finish the volley even if the spring launches the player out of range.
      if(!e.active&&e.wind<=0)continue;
      const rage=e.boss&&e.hp<=e.max*.5;
      const final=e.gate?.rank===3;
      if(final&&e.active)this.summon(e,dt);
      if(e.boss&&fights.update(this,e,dt))continue;
      // Firing and pursuit run independently. Keep the telegraphed aim
      // locked during a shot, but use the current target for movement.
      if(e.wind>0){
        e.wind=Math.max(0,e.wind-dt);
        if(!e.wind){
          this.fire(e);
          if(e.shot>0){e.shot--;this.aim(e,'single',final?(rage?.325:.31):.33);}
          else{
            e.cool=final?(rage?.35:.56):e.pad?1.4:e.boss?(rage?.43:.72):e.key==='C'?1.1:.89;
            e.mode++;
            if(e.boss)fights.after(this,e,rage);
          }
        }
      }else{
        e.cool-=dt;
        e.dir=Math.sign(dx)||e.dir;
        if(e.cool<=0){
          const rank=e.gate?.rank;
          if(e.boss)fights.prepare(this,e,rage);
          const fan=e.key==='F'||rank===1||(rank===3&&e.mode%2===0);
          e.shot=fan?0:final?(rage?4:3):e.boss?[1,0,3][rank]:e.key==='M'?1:0;
          this.aim(e,fan?'fan':'single',(rage?.41:.54)+(e.boss?fights.roll(e)*.18:0));
        }
      }
      if(!e.skill&&!e.enraged&&!e.caught&&!pushed&&!e.onBlade&&e.active&&!e.stationary&&!e.relay&&!e.flash&&!e.squish){
        // Marked peaches pursue on the runway. Other peaches follow more slowly.
        let speed=e.summoned?60:e.boss?(rage?72:48):34;
        if(e.pad){
          speed=dy>26?24:e.pad.speed;
          // On the marked strip the pursuing peach brakes under a jumping knight.
          if(!p.floor&&p.x>=e.pad.start-8&&dx>0&&dx<80)speed=dx>11?70:6;
        }
        const right=e.boss?e.gate.x-40:e.f.x+e.f.w-18;
        const approach=e.boss?Math.max(0,dist-78):dist;
        e.x=clamp(e.x+Math.sign(dx)*Math.min(speed*dt,approach),e.f.x+(e.boss?42:18),right);
      }
    }
  }
  tick(k={}){
    const dt=stepTime,p=this.p;
    if(this.finished)return;
    if(this.dead>0){this.total+=dt;this.dead-=dt;if(this.dead<=0)this.retry();return;}
    // Free flight freezes combat, hazards and the run clock.
    if(this.flying)return this.fly(k);
    if(!this.moving&&!k.x&&!k.hit&&!k.jump&&!k.dash)return;
    this.moving=true;this.total+=dt;this.t+=dt;this.nearby();
    const oldFeet=p.y,oldX=p.x;
    for(const s of this.saws)s.y=s.home+s.amp*Math.sin(this.t*2*Math.PI/s.period);
    for(const f of this.floors) {
      f.prev=f.y;
      if(f.type==='lift')f.y=f.home+f.amp*Math.sin(this.t*2*Math.PI/f.period);
      if(f.crack>0)f.crack=Math.max(0,f.crack-dt);
      if(p.floor===f) {p.y=f.y;if(f.crack>0&&f.crack<1.65)p.floor=null;}
    }
    for(const key of ['cool','dash','dashBuffer','attack','buffer','queue','coyote','squash'])p[key]=Math.max(0,p[key]-dt);
    if(p.stun>0){
      p.stun=Math.max(0,p.stun-dt);k={};
    }
    // Keep a fresh air jump through the end of an active dash.
    if(k.jump)p.buffer=this.invincible?Math.max(.105,p.dash+dt):.105;
    if(k.hit)p.queue=.12;
    if(p.floor&&!p.spring){p.coyote=.085;p.ready=true;}
    if(p.dash<=0&&k.x)p.face=k.x;
    if(p.buffer>0&&(p.coyote>0||this.invincible)&&p.dash<=0) {
      if(p.coyote>0){
        // The sword follows the takeoff surface, never the other way around.
        const f=p.floor,behind=p.x-p.face*14;
        p.vault={floor:f,x:f?clamp(behind,f.x+1,f.x+f.w-1):behind,y:p.y,face:p.face,age:0};
      }else{
        // Take control back from a bounce without recharging the dash.
        p.vault=null;p.spring=false;p.slide=p.launchX=0;
        this.anchor=p.y;
      }
      p.buffer=0;p.coyote=0;p.vy=-412;p.floor=null;p.cut=false;
      this.emit('jump',p.vault?.x??p.x,p.y);
    }
    if(!k.hold&&!p.cut&&p.vy<0) {p.vy*=.48;p.cut=true;}
    // Pressing just before touching a roof or a peach spends the new
    // charge on the next tick. Never extend an active dash by holding it.
    if(k.dash&&p.dash<=0)p.dashBuffer=.075;
    if(p.dashBuffer>0&&p.ready&&p.dash<=0) {
      p.dashBuffer=0;
      // A dash takes over immediately. Never resume the old launch after it ends.
      if(p.spring){
        p.face=k.x||p.face;
        p.spring=false;p.slide=p.launchX=0;
      }
      p.ready=false;p.dash=.127;p.vy=0;p.floor=null;p.coyote=0;
      this.emit('dash',p.x,p.y);
    }
    if(p.queue>0&&p.cool<=0) {
      p.attack=.175;p.cool=.285;p.queue=0;
      this.emit('swing',p.x,p.y);
    }
    if(p.vault){
      p.vault.age+=dt;
      if(p.vault.age>.36||p.dash>0||p.attack>0||p.face!==p.vault.face)p.vault=null;
    }
    if(p.stun>0){
      p.vx*=.987;p.vy=Math.min(540,p.vy+1120*dt);
    }else if(p.dash>0) {p.vx=p.face*575;p.vy=0;}
    else if(p.spring){
      p.slide=Math.max(0,p.slide-dt);
      steerBounce(p,k.x||0,dt);
      p.vy=Math.min(540,p.vy+SPRING.gravity*dt);
    }else {
      const target=(k.x||0)*RUN_SPEED;
      p.vx=clamp(target,p.vx-ACCEL*dt,p.vx+ACCEL*dt);
      p.vx=clamp(p.vx,-RUN_SPEED,RUN_SPEED);
      p.vy=Math.min(540,p.vy+1120*dt);
    }
    const wall=this.barriers.find(e=>e.hp>0&&(!this.assisted||(e.lockX??e.gate.x)>=p.x));
    const limit=wall?(wall.lockX??wall.gate.x)-11:this.map.width-9;
    p.x=clamp(p.x+p.vx*dt,9,limit); p.y+=p.vy*dt;
    // Sweep the feet relative to each moving top face. Only a crossing
    // from above can land. Pick the first surface, regardless of array order.
    const last=p.floor;
    p.floor=null;
    let first=Infinity;
    if(p.vy>=0)for(const f of this.floors){
      if((f.crack>0&&f.crack<1.65)||p.x<=f.x-FOOT_HALF||p.x>=f.x+f.w+FOOT_HALF)continue;
      const before=oldFeet-f.prev,after=p.y-f.y;
      if(before>.001||after<0||after<before)continue;
      const fraction=after===before?0:-before/(after-before);
      if(fraction<first){first=fraction;p.floor=f;}
    }
    if(!last&&!p.floor&&!p.slide&&(p.vy>0||p.dash>0)){
      correctLedge(p,this.floors,oldX,oldFeet,limit);
    }
    this.high=Math.max(this.high,p.x);
    if(p.floor){
      const f=p.floor;
      p.vault=null;
      if(!last&&p.vy>175){p.squash=.09;this.emit('land',p.x,f.y);}
      p.y=f.y;p.vy=0;this.anchor=f.y;
      if(!p.slide){p.spring=false;p.ready=true;}
      if(f.type==='break'&&!f.crack)f.crack=2.15;
    }
    if(p.y>this.bottom)return this.die('fall');
    if(!this.invincible){
      for(const s of this.saws)if(Math.hypot(s.x-p.x,s.y-clamp(s.y,p.y-20,p.y-6))<19)return this.die('saw',s);
      for(const [x,y,w] of this.traps)if(p.x>x-3&&p.x<x+w+3&&p.y>y-12&&p.y<y+19)return this.die('spike');
    }
    const next=this.map.flags[this.flag+1];
    if(next&&p.x>=next.x-12&&p.y<=next.y+9){
      this.practiceHalf=false;this.flag++;this.savedKills=this.kills;this.split();
      this.emit('marker',next.x,next.y);
    }
    this.enemies(dt);
    if(this.waves.length)fights.waves(this,dt);
    if(this.dead)return;
    const pad=this.map.springs[p.floor?.launch];
    // Lift the sword on the lure strip, so waiting for a launch still works.
    p.luring=!!pad&&p.x>=pad.start&&p.x<=pad.end+6&&Math.abs(p.vx)<25;
    p.bladeBob=Math.round(Math.abs(p.vx)>25?-Math.abs(Math.sin(this.t*24))*2:Math.sin(this.t*4));
    const steel=!p.stun&&p.floor&&!p.spring&&!p.dash&&!p.cool&&!p.attack&&!p.vault&&groundSword(p,p.bladeBob);
    const swat=(x,y,w,h)=>p.attack>0&&(x-p.x)*p.face>-w-3&&(x-p.x)*p.face<w+41&&y>p.y-39&&y-h<p.y+3;
    for(const e of this.locals) {
      if(e.hp<=0)continue;
      if(e.skill==='lunge'||p.stun>0)continue;
      const impact=contact(p,e,oldX,oldFeet);
      const blocked=!impact&&!e.skill&&!e.enraged&&steel&&touchesBlade(p,e,steel);
      if(blocked&&!e.onBlade){
        // A shorter skid on runways leaves time to react to the gold arrows.
        e.shove=-p.face*(e.boss?190:e.pad?225:330);
        this.emit('clank',e.x+p.face*e.w,e.y-7);
      }
      e.onBlade=!!blocked;
      if(impact){
        if(!e.touching)this.bounce(e,impact);
      }else if(swat(e.x,e.y,e.w,e.h))this.hit(e);
      e.touching=!!impact;
    }
    for(const b of this.bullets) {
      if(b.gone)continue;
      b.life-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
      if(!b.back&&swat(b.x,b.y+4,5,8)) {
        // A deliberate aerial parry can chain into one more dash. Require
        // the old dash to finish first, and never bank multiple charges.
        if(!p.floor&&!p.ready&&!p.dash){
          p.ready=true;
          this.emit('refill',p.x,p.y-20);
        }
        reflectPit(p,b);
        this.emit('parry',b.x,b.y);
      }
      if(b.back) {
        for(const e of this.locals)if(e.hp>0&&Math.abs(e.x-b.x)<e.w+5&&b.y>e.y-e.h-4&&b.y<e.y+4) {
          if(e.gate?.rank!==2||!fights.mirror(this,e,b))this.hit(e,1,'return');
          b.gone=true;break;
        }
      } else if(Math.abs(b.x-p.x)<12&&b.y>p.y-26&&b.y<p.y+3){
        if(!p.dash&&!this.invincible)return this.die(b.riposte?'counter':b.source?.summoned?'helper':b.royal?'crown':'pit',b);
        b.gone=true;
      }
    }
    this.bullets=this.bullets.filter(b=>!b.gone&&b.life>0&&Math.abs(b.x-p.x)<670);
    if(p.floor===this.map.exit&&p.x>=this.map.width-58&&!this.dead){
      this.finished=true;this.split();this.emit('win',this.map.width-42,p.y-22);
    }
  }
}
if(typeof module!=='undefined')module.exports={Game,stepTime,SPRING,launchVector,BLADE,groundSword,touchesBlade,reflectPit};
