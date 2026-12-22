'use strict';
// Arena-specific actions. Shooting, spring contact and normal sword damage
// still run through Game so that the same timing applies throughout the city.
const Duels=(()=>{
  const roster=[
    {hp:18,title:'Drumroll',tip:'Jump the slam, even on ledges. If stunned, jump the follow-up. Watch for a second beat at half health.'},
    {hp:28,title:'Undertow',tip:'Jump or dash through the waves. At half health only the gold-marked floor wave returns. Wait it out on a ledge.'},
    {hp:36,title:'Riposte',tip:'The mirror blocks steel and catches your first return. Parry the violet pit again to break the mirror. Dodge the red lane and step clear of the X.'},
    {hp:48,title:'Sun King',tip:'Bait sunbeams onto the small peaches. Step out of the gold lanes. After takeoff, return pits with J.'}
  ];
  function roll(e){
    e.rng=(e.rng*16807)%2147483647;
    return e.rng/2147483647;
  }
  const lerp=(a,b,u)=>a+(b-a)*u*u*(3-2*u);
  const clampX=(e,x)=>Math.min(e.gate.x-48,Math.max(e.f.x+48,x));
  function start(e,skill,duration,to=e.x){
    e.skill=skill;e.timer=e.span=duration;e.from=e.x;e.to=to;e.shove=0;
  }
  // The crest is 14 sprite pixels wide, drawn at 2x. Keep the entire
  // silhouette, including the first and last playable frame, on its ledge.
  const crestRadius=14,surfGap=128,turnTime=.35,returnSpeed=.58;
  function ledgeWave(f,dir,speed,source){
    const left=f.x,right=left+f.w;
    return {x:dir>0?left+crestRadius:right-crestRadius,y:f.y,vx:dir*speed,
      left,right,source,echo:false,fresh:true};
  }
  function startSurf(e,p,rage){
    const side=Math.sign(e.x-p.x)||(e.x-e.f.x<283?1:-1);
    const away=clampX(e,e.x+side*154);
    const room=Math.max(0,Math.abs(e.x-p.x)-surfGap);
    // At the wall, come back only as far as the open water allows.
    const back=clampX(e,e.x-side*Math.min(242,room));
    const to=(away-e.x)*side>=48?away:room>=48?back:away;
    if(Math.abs(to-e.x)<20){
      start(e,'rest',.42);
    }else{
      start(e,'surf',.59,to);
    }
    e.cool=rage?.08:.17;
  }
  function rise(g,e){
    if(e.enraged)return;
    e.enraged=true;e.callIn=Math.min(e.callIn,.15);
    e.wind=e.shot=e.mode=0;e.cool=.18;
    start(e,'rise',.96,e.f.x+(g.p.x<e.f.x+280?424:142));
    g.emit('rage',e.x,e.y-35);
  }
  function muzzle(e){
    if(!e.enraged)return {x:e.x+e.dir*e.w,y:e.y-e.h*.6};
    // The central pit travels through both centers, even from directly above.
    return {x:e.x+Math.cos(e.angle)*27,y:e.y-24+Math.sin(e.angle)*23};
  }
  function mirror(g,e,b){
    // A long-range counter can outlive the visible shield. Reward the
    // player's second parry even if the stance timed out during the rally.
    if(b.riposte&&b.source===e){
      e.mirror=e.caught=e.wind=e.shot=0;e.cool=.35;
      start(e,'dizzy',1.35);
      g.emit('shatter',e.x,e.y-22);
      return false;
    }
    if(!e.mirror||e.caught)return false;
    e.caught=.44;e.mirror=Math.max(.66,e.mirror);
    e.aimX=g.p.x;e.aimY=g.p.y-13;
    e.hand=Math.sign(e.aimX-e.x)||e.dir;
    if(e.wind)e.mode++;
    e.wind=e.shot=0;e.cool=.86;
    g.emit('catch',e.x,e.y-28);
    return true;
  }
  function counter(g,e){
    const x=e.x+e.hand*32,y=e.y-25;
    const a=Math.atan2(e.aimY-y,e.aimX-x);
    const speed=e.hp<=e.max/2?312:274;
    g.bullets.push({x,y,vx:speed*Math.cos(a),vy:speed*Math.sin(a),riposte:true,source:e,life:2.4});
    g.emit('riposte',x,y);
  }
  function prepare(g,e,rage){
    const rank=e.gate.rank;
    if(rank===2&&e.mode%2===0){
      e.mirror=rage?2.5:2.18;
      g.emit('mirror',e.x,e.y-24);
    }
  }
  // A cross is anchored once at the knight's chest. No tracking during the tell.
  function mark(g,e,skill,delay){
    e.markX=g.p.x;e.markY=g.p.y-13;
    e.second=0;
    if(skill==='sun'&&e.enraged){
      const offset=107+Math.floor(roll(e)*52);
      const side=e.markX-e.f.x<offset?1:e.gate.x-e.markX<offset?-1:roll(e)<.5?1:-1;
      e.second=side*offset;
    }
    start(e,skill,delay);
    g.emit(skill,e.markX,e.markY);
  }
  function lane(g,e,rage){
    e.mirror=0;
    const side=Math.sign(g.p.x-e.x)||e.dir;
    const dest=clampX(e,g.p.x+side*(115+roll(e)*85));
    start(e,'lane',(rage?.59:.74)+roll(e)*.17,Math.abs(dest-e.x)>96?dest:clampX(e,e.x-side*288));
    e.dir=Math.sign(e.to-e.x);
    g.emit('lane',e.x,e.y-20);
  }
  function recoverBeat(g,e){
    if(e.encore){e.encore=false;start(e,'beat',.76+roll(e)*.2);g.emit('beat',e.x,e.y);}
    else e.cool=.08;
  }
  function after(g,e,rage){
    switch(e.gate.rank){
      case 0:
        if(e.mode%2===1||roll(e)<(rage?.66:.34)){
          e.encore=rage&&(!e.lastDouble||roll(e)<.36);
          e.lastDouble=e.encore;
          start(e,'beat',.81+roll(e)*.31);
          g.emit('beat',e.x,e.y);
        }
        break;
      case 1:{
        // The fan can still pressure a cleared ledge, but never telegraph
        // another riptide until the last crest has left the arena.
        if(rage&&g.waves.some(w=>w.source===e)){
          e.cool=1.24;
          break;
        }
        e.current=roll(e)<.5?-1:1;
        e.swell=(rage?255:208)+Math.floor(roll(e)*42);
        let warning=(rage?.79:.94)+roll(e)*.24;
        // A slow first-phase crest can still be crossing when the boss
        // reaches half HP. Leave room to land even on this transition.
        for(const w of g.waves)if(w.source===e&&w.left===undefined){
          const wall=w.vx>0?e.gate.x:e.f.x;
          warning=Math.max(warning,(wall-w.x)/w.vx+.5);
        }
        start(e,'tide',warning);
        g.emit('tide',e.x,e.y);
        break;
      }
      case 2:
        if(e.mode%2===0){
          e.mirror=0;
          // Alternate which cut leads. The second tell only locks after the first.
          e.combo=roll(e)<(rage?.72:.36);
          if(roll(e)<.5)mark(g,e,'cross',rage?.91:1.09);
          else lane(g,e,rage);
        }
        break;
      case 3:
        if(e.mode%2===1){
          mark(g,e,'sun',(rage?1.08:1.25)+.19*roll(e));
        }else if(e.enraged){
          // Hold still for the last parry to make the return trip.
          start(e,'hover',.92,e.f.x+(e.x-e.f.x<280?424:142));
        }
    }
  }
  const vulnerable=g=>!g.invincible&&!g.p.dash;
  function update(g,e,dt){
    const p=g.p;
    if(e.caught){
      e.caught=Math.max(0,e.caught-dt);
      if(!e.caught)counter(g,e);
    }
    if(e.mirror)e.mirror=Math.max(0,e.mirror-dt);
    if(!e.skill)return false;
    const rage=e.hp<=e.max/2;
    e.timer=Math.max(0,e.timer-dt);
    const u=1-e.timer/e.span;
    switch(e.skill){
      case 'beat':
        // A low windup, a hang at the apex and a quick landing.
        e.y=e.f.y-78*Math.sin(Math.max(0,(u-.24)/.76)*Math.PI);
        if(!e.timer){
          e.y=e.f.y;e.squish=.26;
          g.emit('slam',e.x,e.y);
          if(p.floor&&vulnerable(g)&&p.x>=e.f.x-20&&p.x<e.gate.x){
            // Always launch inward so the edge cannot turn a stun into a forced fall.
            const dir=p.x<e.f.x+283?1:-1;
            p.stun=.66;p.vx=dir*162;p.vy=-305;p.floor=null;p.vault=null;
            p.attack=p.buffer=p.dashBuffer=p.queue=p.coyote=p.slide=0;
            p.spring=false;p.cut=true;
            e.markX=p.x+dir*66;
            start(e,'echo',1.23);
            g.emit('stun',p.x,p.y-28);
          }else recoverBeat(g,e);
        }
        break;
      case 'echo':
        if(!e.timer){
          g.emit('slam',e.markX,e.y);
          if(p.floor&&vulnerable(g)&&Math.abs(p.x-e.markX)<68){
            g.die('echo',{x:p.x,y:p.y});return true;
          }
          recoverBeat(g,e);
        }
        break;
      case 'tide':
        if(!e.timer){
          // Rebound from the nearer wall. The other crest stays ahead of
          // the slower return, so the knight cannot be pinched between them.
          const near=e.x-e.f.x<e.gate.x-e.x?-1:1;
          for(const side of [-1,1])g.waves.push({x:e.x,y:e.y,vx:side*e.swell,source:e,echo:rage&&side===near});
          for(const f of highLedges(g,e)){
            const dir=flow(e,f);
            // Preserve the time to cross each ledge despite the shorter path.
            const speed=e.swell*.86*(f.w-2*crestRadius)/(f.w+36);
            g.waves.push(ledgeWave(f,dir,speed,e));
          }
          g.emit('crest',e.x,e.y);
          startSurf(e,p,rage);
        }
        break;
      case 'surf':{
        const next=lerp(e.from,e.to,u);
        // If the knight closes in mid-surf, brake in place. Never steer
        // through the player or snap backward to force a separation.
        if((next-e.x)*(p.x-e.x)>0&&Math.abs(next-p.x)<surfGap){
          e.from=e.to=e.x;
        }else e.x=next;
        e.y=e.f.y-15*Math.sin(Math.PI*u);
        if(!e.timer){e.y=e.f.y;start(e,'rest',.27);}
        break;
      }
      case 'rest':break;
      case 'lane':
        if(!e.timer)start(e,'lunge',Math.abs(e.to-e.x)/(rage?670:536),e.to);
        break;
      case 'lunge':
        e.x=e.from+(e.to-e.from)*u;
        if(vulnerable(g)&&Math.abs(p.x-e.x)<35&&p.y>e.y-34&&p.y<e.y+21)g.die('lunge');
        if(!e.timer){
          if(e.combo){e.combo=false;mark(g,e,'cross',rage?.94:1.08);}
          else{start(e,'dizzy',.65);e.cool=.14;}
        }
        break;
      case 'cross':case 'sun':
        if(!e.timer){
          start(e,e.skill==='sun'?'blaze':'cut',.15);
          g.emit('strike',e.markX,e.markY);
        }
        break;
      case 'cut':{
        const dx=p.x-e.markX,dy=p.y-13-e.markY;
        if(vulnerable(g)&&Math.abs(dy)<202&&Math.abs(Math.abs(dx)-Math.abs(dy)*.72)<18){
          g.die('cross',{x:p.x,y:p.y-13});return true;
        }
        if(!e.timer){
          if(e.combo){e.combo=false;lane(g,e,rage);}
          else{start(e,'dizzy',.65);e.cool=.14;}
        }
        break;
      }
      case 'blaze':{
        const inside=x=>Math.min(Math.abs(x-e.markX),Math.abs(x-e.markX-e.second))<28;
        for(const h of g.helpers)if((h.hp||h.sprout)&&inside(h.x)){
          h.hp=h.sprout=h.wind=0;
          g.emit('dismiss',h.x,h.y-10);
        }
        if(vulnerable(g)&&inside(p.x)){g.die('sun',{x:p.x,y:p.y-13});return true;}
        if(!e.timer)e.cool=.19;
      }
        break;
      case 'hover':
        if(!e.timer)start(e,'soar',.94,e.to);
        break;
      case 'rise':case 'soar':
        e.x=lerp(e.from,e.to,u);
        e.y=e.f.y-(e.skill==='rise'?lerp(0,136,u):136+29*Math.sin(Math.PI*u));
        e.dir=Math.sign(p.x-e.x)||e.dir;
        break;
    }
    if(!e.timer)e.skill='';
    return true;
  }
  function highLedges(g,e){
    return g.floors.filter(f=>f.type==='steel'&&f.x>=e.f.x&&f.x<e.gate.x);
  }
  const flow=(e,f)=>f.x<e.f.x+283?e.current:-e.current;
  function waves(g,dt){
    const p=g.p;
    for(const w of g.waves){
      const ledge=w.left!==undefined;
      if(w.last){w.gone=true;continue;}
      if(w.pause>0){
        w.pause=Math.max(0,w.pause-dt);
        if(w.pause>0)continue;
        g.emit('rebound',w.x,w.y);
      }
      if(w.fresh)w.fresh=false;
      else w.x+=w.vx*dt;
      const left=ledge?w.left+crestRadius:w.source.f.x;
      const right=ledge?w.right-crestRadius:w.source.gate.x;
      if(w.vx<0?w.x<=left:w.x>=right){
        w.x=w.vx<0?left:right;
        if(w.echo){
          w.vx*=-returnSpeed;w.echo=false;w.returning=true;
          w.pause=turnTime;
          continue;
        }else if(ledge)w.last=true;
        else{w.gone=true;continue;}
      }
      if(ledge&&(p.x<w.left||p.x>=w.right))continue;
      if(vulnerable(g)&&Math.abs(w.x-p.x)<15&&p.y>w.y-22&&p.y<w.y+18)g.die('wave',{x:w.x,y:w.y-10});
    }
    g.waves=g.waves.filter(w=>!w.gone);
  }
  function cue(e){
    switch(e.skill){
      case 'beat':return e.encore?'DOUBLE BEAT   /   JUMP TWICE':'DOWNBEAT   /   JUMP';
      case 'echo':return 'AFTERSHOCK   /   JUMP AGAIN';
      case 'cross':case 'cut':return 'CROSSCUT   /   STEP OUT OF THE X';
      case 'sun':case 'blaze':return 'SUNFALL   /   LEAVE THE GOLD';
      case 'rest':return 'LANDED   /   STRIKE';
      case 'tide':return e.hp<=e.max/2?'GOLD RETURNS   /   USE THE LEDGES':'BOTH LEVELS   /   JUMP OR DASH';
      case 'lane':case 'lunge':return 'LUNGE   /   JUMP OR DASH';
      case 'dizzy':return 'OPEN   /   STRIKE';
    }
    if(e.caught)return 'RIPOSTE   /   PARRY AGAIN';
    if(e.mirror)return 'MIRROR   /   PARRY TWICE';
    if(e.enraged)return 'WINGED   /   RETURN PITS ONLY';
    return e.hp<=e.max/2?'RAGE':'';
  }
  return {roll,crestRadius,turnTime,returnSpeed,ledgeWave,highLedges,flow,roster,update,rise,prepare,after,mirror,muzzle,waves,cue};
})();
if(typeof module!=='undefined')module.exports=Duels;
