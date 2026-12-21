'use strict';
// Private split ghosts. Each 20 Hz sample is a position and a facing bit.
// No controls, accounts or recording data are sent to the leaderboard.
const Ghost=(()=>{
  const prefix='peach.ghost.v1.', stride=6,limit=120*60*5;
  let enabled=false,track=null,points='',next=0,stage=0,hard=0,overflow=false;
  try{enabled=localStorage.getItem(prefix+'visible')==='yes';}catch{}
  function reset(){
    track=null;points='';next=stage=0;overflow=false;
  }
  function point(p){
    const x=Math.round(p.x),y=Math.round(p.y);
    return String.fromCharCode(x&255,x>>8,y&255,(y>>8)&255,p.face<0?0:1);
  }
  function key(hard,stage){return prefix+(+hard)+'.'+stage;}
  function load(g){
    const id=g.flag+1;
    if(stage===id&&hard===+g.hardcore)return;
    reset();stage=id;hard=+g.hardcore;
    try{
      const saved=JSON.parse(localStorage.getItem(key(hard,stage)));
      if(!saved||saved.ticks!==Ranks.best(hard,stage)||saved.ticks>limit)return;
      const raw=atob(saved.path);
      if(raw.length!==5*(1+Math.ceil(saved.ticks/stride)))return;
      track={raw,ticks:saved.ticks};
    }catch{}
  }
  function record(g){
    if(g.finished||g.dead||g.flying)return;
    load(g);
    if(g.assisted||overflow)return;
    const at=Math.round(g.total*120)-g.segmentStart;
    if(at<next)return;
    if(at!==next||at>=limit){points='';overflow=true;return;}
    points+=point(g.p);next+=stride;
  }
  // Called inside the marker event, before the score is updated.
  function finish(g){
    const ticks=g.lastSegment;
    if(g.assisted||overflow||!stage||!ticks||stage!==g.splits.length||
        points.length!==5*Math.ceil(ticks/stride))return;
    const best=Ranks.best(hard,stage);
    if(best!==null&&ticks>best)return;
    try{
      localStorage.setItem(key(hard,stage),JSON.stringify({ticks,path:btoa(points+point(g.p))}));
    }catch{} // A full or private store must never block a checkpoint.
  }
  function sample(index){
    const offset=index*5,r=track.raw;
    return {x:r.charCodeAt(offset)+256*r.charCodeAt(offset+1),
      y:(r.charCodeAt(offset+2)+256*r.charCodeAt(offset+3))<<16>>16,
      side:r.charCodeAt(offset+4)?1:-1};
  }
  function pose(t){
    if(!track||t<0||t>track.ticks)return null;
    const i=Math.min(Math.floor(t/stride),track.raw.length/5-2);
    const a=sample(i),b=sample(i+1),u=(t-i*stride)/Math.min(stride,track.ticks-i*stride);
    return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,side:a.side};
  }
  function draw(g,left){
    if(!enabled||g.flying||g.finished||g.dead||g.practiceHalf)return;
    load(g);
    const at=Math.round(g.total*120)-g.segmentStart;
    const p=pose(at);
    if(!p||p.x<left-25||p.x>left+665)return;
    const distance=Math.hypot(p.x-g.p.x,p.y-g.p.y);
    if(distance<18)return;
    c.save();
    c.globalAlpha=Math.min(.65,(distance-18)/72);
    // Draw a small cyan echo behind hazards. Leave the real sword and
    // silhouette unobstructed when the routes meet.
    for(let i=1;i<=6;i++){
      const q=pose(at-4*i);
      if(q)R(q.x-1,q.y-14,3,2,i<3?'#8bffea':'#4ad3cf');
    }
    c.translate(Math.round(p.x),Math.round(p.y));c.scale(p.side,1);
    const step=Math.round(2*Math.sin(at*.16));
    R(-6,-22,13,16,ink);R(-5,-19,11,13,'#19a6ac');
    R(-5+step,-7,4,7,'#86fff1');R(2-step,-7,4,7,'#86fff1');
    sprite(['xx                xx','xcx    xxxxxx    xcx','xccxxxxccccccxxxxccx',' xxccxccwwccccxccxx','   xxxccccccccxxx','    xccccccccccx','    xcxxxxxxxxxx','    xcxwwwxxwwwx','    xccccccccccx','     xxxxxxxxxx'],-10,-30);
    R(-8,-20,15,3,'#affff9');R(-14,-19+step,7,3,'#62edda');
    R(-8,-42,17,9,ink);
    sprite(['cccc ccc ','c  c c  c','cccc ccc ','c    c  c','c    ccc '],-4,-40);
    c.restore();
  }
  function toggle(){
    enabled=!enabled;
    try{localStorage.setItem(prefix+'visible',enabled?'yes':'no');}catch{}
  }
  function title(g){
    load(g);
    return !enabled?'PB ghost · Off':g.practiceHalf?'PB ghost · Paused':track?'PB ghost · On':'PB ghost · On, no run yet';
  }
  return {reset,record,finish,pose,draw,toggle,title};
})();