'use strict';
// Keep the last 2.4 seconds of a life, sampled at 30 Hz. Only moving
// geometry and actors are copied. No second simulation or save writes.
const Review=(()=>{
  let recent=[],last=[],cursor=0,playing=false,paused=false,reason='',frameTime=0;
  const causes={
    pit:['Peach pit','Face the shot and tap J.'],
    helper:['Minion pit','Cover a sprout before it opens.'],
    counter:['Counter shot','Parry the violet pit again.'],
    crown:['Royal volley','Face the king and parry high.'],
    fall:['Fell past the city','Save a dash for the landing.'],
    saw:['Saw blade','Wait for the blade to drop.'],
    spike:['Spikes','Jump over the teeth.'],
    echo:['Aftershock','Jump the second pulse after the stun.'],
    sun:['Sunfall','Run out of gold. Jumping stays in the beam.'],
    cross:['Crosscut','Move sideways out of both pink lines.'],
    wave:['Tidal wave','Jump or dash through the crest.'],
    lunge:['Lunge','Clear the red lane or dash through.']
  };
  const label=k=>(causes[k]||['KO'])[0];
  function snapshot(g,x,y,t,k){
    const floors=g.floors.map(f=>f.type==='break'||f.type==='lift'?{...f}:f);
    const floor=f=>f&&floors.find(v=>v.id===f.id);
    const p={...g.p,floor:floor(g.p.floor)};
    if(p.vault)p.vault={...p.vault,floor:floor(p.vault.floor)};
    const locals=g.locals.map(e=>({...e}));
    const foes=[];for(const e of locals)foes[e.id]=e;
    const map={...g.map,springs:g.map.springs.filter(s=>foes[s.peach]&&(!s.relay||foes[s.relay]))
      .map(s=>({...s,f:floor(s.f)||s.f,dest:floor(s.dest)||s.dest}))};
    return {x:Math.round(x),y:Math.round(Math.max(y,p.y-283)),t,k:{...k},g:{
      p,map,flag:g.flag,zone:g.zone,locals,foes,floors,traps:g.traps,
      squads:locals.filter(e=>e.boss),helpers:locals.filter(e=>e.summoned),
      guard:g.guard?foes[g.guard.id]:undefined,
      waves:g.waves.map(w=>({...w})),saws:g.saws.map(s=>({...s})),
      bullets:g.bullets.filter(b=>!b.gone).map(b=>({...b})),impact:g.impact
    }};
  }
  function record(g,x,y,t,k){
    if(g.flying||!g.moving||g.finished)return;
    if(!g.dead&&Math.round(g.t*120)%4!==0)return;
    recent.push(snapshot(g,x,y,t,k));
    if(recent.length>73)recent.shift();
    if(g.dead){
      last=recent;recent=[];reason=g.cause;
    }
  }
  function reset(all=false){recent=[];if(all)last=[];}
  function show(){
    if(!last.length||world.finished||world.flying||won||mode&&mode!=='pause')return;
    paused=mode==='pause';closeMenu();mode='review';cursor=frameTime=0;playing=true;
    $('frame').classList.add('reviewing');$('review').hidden=false;
    document.querySelector('header').inert=true;
    $('touch').inert=true;
    $('reviewTitle').textContent=label(reason);
    $('reviewHelp').textContent=causes[reason]?.[1]||'';
    $('scrub').max=last.length-1;
    syncMusic();render();
  }
  function leave(){
    if(mode!=='review')return;
    $('frame').classList.remove('reviewing');$('review').hidden=true;
    document.querySelector('header').inert=false;$('touch').inert=false;
    closeMenu();draw();
    if(paused)dialog('pause');
  }
  function seek(n){
    playing=false;cursor=clamp(n,0,last.length-1);frameTime=0;render();
  }
  function toggle(){
    if(!playing&&cursor===last.length-1)cursor=0;
    playing=!playing;render();
  }
  function step(){
    if(!playing)return;
    if(++frameTime<8)return;
    frameTime=0;
    if(cursor<last.length-1)cursor++;
    if(cursor===last.length-1)playing=false;
    render();
  }
  function render(){
    const {g,x,y,t,k}=last[cursor];
    paint(g,x,y,t);
    const end=cursor===last.length-1;
    if(end){
      const shot=g.bullets.find(b=>b.x===g.impact?.x&&b.y===g.impact?.y);
      if(shot){
        c.save();c.translate(-x,-y);projectile(shot,t);c.restore();
      }
      const u=clamp(Math.round((g.impact?.x??g.p.x)-x),15,625);
      const v=clamp(Math.round((g.impact?.y??g.p.y-13)-y),58,294);
      for(const d of [-1,1])for(const h of [-1,1]){
        const a=u+16*d,b=v+16*h;
        for(const [w,tint] of [[4,ink],[2,gold]]){
          line(a-w/2,b-w/2,a-w/2-7*d,b-w/2,tint,w);
          line(a-w/2,b-w/2,a-w/2,b-w/2-7*h,tint,w);
        }
      }
    }
    $('reviewTime').textContent=end?'IMPACT':'−'+(last.at(-1).t-t).toFixed(2)+' s';
    $('reviewPlay').textContent=playing?'Pause':end?'Replay':'Play';
    $('scrub').value=cursor;
    const keys=[k.x<0,k.x>0,k.hold||k.jump,k.hit||g.p.attack>0,k.dash||g.p.dash>0];
    Array.from($('reviewKeys').children).forEach((el,i)=>el.classList.toggle('lit',!!keys[i]));
  }
  function key(code){
    if(['Escape','KeyV','Enter'].includes(code))leave();
    else if(code==='Space')toggle();
    else if(code==='ArrowLeft'||code==='KeyA')seek(cursor-1);
    else if(code==='ArrowRight'||code==='KeyD')seek(cursor+1);
  }
  function init(){
    $('reviewPlay').onclick=toggle;$('reviewExit').onclick=leave;
    $('scrub').oninput=ev=>seek(Number(ev.target.value));
    $('scrub').onpointerdown=()=>seek(cursor);
  }
  return {record,reset,show,step,key,init,label,available:()=>last.length>0};
})();
