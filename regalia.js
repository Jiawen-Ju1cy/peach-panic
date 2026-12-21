'use strict';
// Local coordinates inside the doubled peach sprite.
function regalia(e,t){
  switch(e.gate.rank){
    case 0:
      for(const d of [-1,1]){
        const y=-17+Math.sin(t*12)*2*d;
        line(-11,-17,-20,y+d*4,ink,4);line(-11,-17,-20,y+d*4,'#e82c50',2);
      }
      sprite([' xxxxxxxxxxxxxxxxxxxxx','xwwwwwwwwwwwrrrwwwwwwx','xssssssssssrrrrrsssssx',' xwwwwwwwwwwrrrwwwwwx','  xxxxxxxxxxxxxxxxxx'],-10,-20);
      for(const d of [-1,1]){
        const lift=e.skill==='beat'?10*e.timer/e.span:Math.sin(t*11)*d;
        const x=d*(18-lift*.43),y=-15-lift;
        line(13*d,-5,x,y,ink,3);line(13*d,-6,x,y,'#cd7936',1);
        disk(x,y,3,ink);disk(x,y,2,gold);R(x-1,y-1,2,1,ivory);
        disk(12*d,-5,3,ink);disk(12*d,-5,2,'#ef6f82');
      }
      break;
    case 1:
      sprite(['            xxxxxxx','           xcccccccx','          xcdxxxxxdcx','        xxcddxwwwxddcxx','xx    xxccdddxwxwxdddccxx    xx','xcxxxxccdddddxwwwxdddddccxxxxcx',' xccccddddddddxwxddddddddccccx','  xdddddddddddddddddddddddddx','   xxxxxxxxxxxxxxxxxxxxxxxxx','    xcccccccccccccccccccccx','     xxxxxxxxxxxxxxxxxxxxx'],-15,-27);
      line(-6,-16,-1,-12,ink,2);R(-5,-14,6,4,ink);R(-4,-13,2,1,'#6b6286');
      sprite(['x                                   x','xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',' xccccccccccwwccccccccccccwwcccccccx','  xxxxdddddddddddddddddddddddddxxxx','      xxxxxxxxxxxxxxxxxxxxxxxxx'],-18,-3);
      break;
    case 2:
      sprite(['               xxx','         xxxxxxvvx','      xxxvvpplvvx','    xxvpphplvvxx','   xvphppvxxxx','  xhvvvxxx',' xvvxxx',' xxx'],-3,-29);
      sprite(['       xxxxxxx','    xxxssaasssxxx','  xxssaaawwaaasssxx',' xssaaamawwammmmaasx','xsaaammmmaammmmmmmasx','xxxxxxxxxxxxxxxxxxxxx','xmaaxxccccxxxccccxxax',' xamxxxxxxxxxxxxxxmx','  xammxx        xmx','   xxx           x'],-9,-19);
      c.save();c.translate(12,-6);c.rotate(e.skill==='lane'?-.18:e.skill==='lunge'?0:e.mirror?-1.28:-.72+.1*Math.sin(t*5));
      line(-4,-1,19,-1,ink,3);line(2,0,20,0,ivory);
      disk(0,0,4,ink);disk(0,0,3,'#ba83ff');R(-2,-2,2,1,ivory);
      c.restore();
      break;
    case 3:
      sprite(['         x','        xyx','x      xywyx      x','xyx   xywwwyx   xyx','xyyxxxywwwwwyxxxyyx','xyyyyyyyyyyyyyyyyyx',' xoooooyycyyooooox',' xyyyyyycccyyyyyyx','  xooooyycyyoooox','  xxxxxxxxxxxxxxx'],-9,-30);
      for(const d of [-1,1]){
        line(10*d,-8,13*d,-4,ink,3);line(10*d,-8,13*d,-4,gold,1);
        disk(11*d,-7,2,ink);disk(11*d,-7,1,gold);
      }
  }
}
function royalFlight(e,t){
  const flap=Math.sin(t*(e.skill==='soar'?18:10));
  for(const d of [-1,1]){
    c.save();c.scale(d,1);c.translate(10,-9);
    c.rotate(-.3+.36*flap);
    // Layered pinions fan out from a single shoulder.
    for(let j=4;j>=0;j--){
      c.save();c.rotate(j*(.23-flap*.024));c.scale(1-j*.095,1);
      sprite(['                   xx','                xxxwx','            xxxxwwwwx','        xxxxwwwwwwwx','    xxxxwwwwwwwwwwx','  xxwwwwwwwwwwssxx',' xwwwwwwwwssssxx','xwwwwwwssxxxxx','xwwssxxxx','xxxxx'],0,-13);
      c.restore();
    }
    disk(1,0,4,ink);disk(1,0,3,gold);disk(1,0,2,'#fc7441');R(0,-1,1,1,ivory);
    c.restore();
    for(let i=0;i<4;i++){
      const u=(t*.9+.29*i)%1;
      R(d*(19+Math.sin(i*77+u*5)*6),-3+u*17,1,2,i%2?ivory:gold);
    }
  }
}
// Render the same snapshot coordinates used by the hits and KO review.
function dangerArt(g,e,t){
  const y=e.f.y,x=e.markX,r=e.timer/e.span;
  const hot=r<.27,edge=hot?ivory:gold;
  if(e.skill==='echo'){
    for(const f of [e.f,...(g.floors?fights.highLedges(g,e):[])]){
      const v=f.y,lo=Math.max(x-68,f.x-6),hi=Math.min(x+68,f.x+(f.w||245)+6);
      if(hi<=lo)continue;
      c.save();c.beginPath();c.rect(lo,v-23,hi-lo,27);c.clip();
      R(x-68,v-3,136,5,ink);
      R(x-67,v-2,134,2,red);
      R(x-67*r,v-2,134*r,2,edge);
      for(let i=-3;i<=3;i++)for(const s of [-1,1]){
        const yy=v-10-6*r;
        line(x+i*19,yy,x+i*19+4*s,yy+4,edge,2);
      }
      c.restore();
    }
  }
  if(e.skill==='cross'||e.skill==='cut'){
    const hit=e.skill==='cut',z=e.markY;
    for(const d of [-1,1]){
      const at=h=>x+h*d*.72;
      const a=-202,b=202;
      poly([[at(a)-18,z+a],[at(a)+18,z+a],[at(b)+18,z+b],[at(b)-18,z+b]],hit?'#ffdaefba':'#ed44943d');
      for(const side of [-1,1])line(at(a)+side*17,z+a,at(b)+side*17,z+b,hit?ivory:'#ff5388',1);
      if(hit)line(at(a)-3,z+a,at(b)-3,z+b,ivory,6);
      else for(let h=-192;h<193;h+=16)R(at(h)-1,z+h,3,3,hot?ivory:'#ffa9ce');
      for(const side of [-1,1]){
        const m=side*(r*107+5),u=at(m),v=z+m;
        line(u,v,u+side*d*12,v+side*17,ivory,3);
        line(u+side*d*7,v+side*22,u+side*d*19,v+side*13,gold,3);
      }
    }
  }
  if(e.skill==='sun'||e.skill==='blaze'){
    const hit=e.skill==='blaze';
    for(const u of e.second?[x,x+e.second]:[x]){
      R(u-28,y-500,56,504,hit?'#ffad35dd':'#ffae342d');
      for(const d of [-1,1]){
        R(u+d*27-1,y-500,2,503,edge);
        for(let k=0;k<9;k++){
          const yy=y-10-((k*34-t*115+12000)%299+299)%299;
          line(u,yy,u+d*6,yy-6,edge,2);
        }
      }
      R(u-28,y-2,56,4,ink);R(u-28*r,y-2,56*r,3,edge);
      if(hit)R(u-18,y-500,36,505,'#fff4d4');
      else{
        const cy=y-104-70*r;
        disk(u,cy,13,ink);disk(u,cy,10,gold);disk(u,cy,6,ivory);
        for(let j=0;j<8;j++){
          const a=j*Math.PI/4+t*2;
          line(u+14*Math.cos(a),cy+14*Math.sin(a),u+20*Math.cos(a),cy+20*Math.sin(a),gold,2);
        }
      }
    }
  }
}
function arenaFx(g,t){
  const e=g.guard;
  if(!e)return;
  const floor=e.f.y,ratio=e.timer?e.timer/e.span:0;
  dangerArt(g,e,t);
  if(e.skill==='tide'&&e.current){
    for(const f of fights.highLedges(g,e)){
      const dir=fights.flow(e,f),x=dir>0?f.x:f.x+f.w;
      R(f.x,f.y-3,f.w,4,ink);
      R(x,f.y-2,dir*f.w*(1-ratio),2,'#78faff');
      for(let i=0;i<4;i++){
        const u=x+dir*(8+i*18+(1-ratio)*14);
        for(const s of [-1,1])line(u,f.y-13,u-dir*5,f.y-13+s*5,ratio<.25?ivory:'#62f8ff',2);
      }
    }
  }
  if(e.skill==='beat'){
    const col=ratio<.27?'#ff5e52':gold;
    if(g.floors)for(const f of fights.highLedges(g,e)){
      R(f.x,f.y-2,f.w,3,ink);
      for(let j=7;j<f.w;j+=15){
        R(f.x+j-5,f.y-1,11,2,col);
        for(const s of [-1,1])line(f.x+j,f.y-7-ratio*13,f.x+j+s*3,f.y-10-ratio*13,col,2);
      }
    }
    R(e.f.x,floor-2,e.gate.x-e.f.x,3,ink);
    for(let x=e.f.x+8;x<e.gate.x-4;x+=18){
      R(x-6,floor-1,13,2,col);
      const y=floor-6-ratio*17;
      for(const d of [-1,1])line(x,y,x+d*3,y-3,col,2);
    }
    R(e.x-32*ratio,floor-4,64*ratio,3,ivory);
  }
  if(e.skill==='lane'||e.skill==='lunge'){
    const dir=Math.sign(e.to-e.from),x=Math.min(e.from,e.to)-34,w=Math.abs(e.from-e.to)+68;
    R(x,floor-34,w,34,'#ff34593d');R(x,floor-34,w,2,red);R(x,floor-1,w,1,red);
    const tint=ratio<.29?ivory:'#ff7788';
    for(let i=10;i<w-12;i+=24){
      const u=x+i+dir*((t*95)%12);
      for(const d of [-1,1])line(u,floor-18,u-6*dir,floor-18+d*5,tint,2);
    }
    if(e.skill==='lunge')for(let i=0;i<6;i++)R(e.x-(dir>0?88:0),e.y-7-i*5,88,2,i%2?ivory:'#ff849f');
  }
  if(e.skill==='tide'||e.skill==='surf'){
    const w=e.skill==='surf'?42:30+ratio*60;
    for(const d of [-1,1])for(let j=0;j<6;j++){
      const x=e.x+d*(w+j*3),height=3+Math.sin(t*13+j*.8)*3+(1-ratio)*9;
      R(x,floor-height,4,height,'#188bca');R(x,floor-height-2,4,3,'#9bfffb');
    }
  }
  if(e.enraged){
    for(let j=0;j<18;j++){
      const a=t*.7+Math.PI*j/9;
      line(e.x+Math.cos(a)*43,e.y-25+Math.sin(a)*43,e.x+Math.cos(a)*49,e.y-25+Math.sin(a)*49,j%2?'#fe914a':gold,2);
    }
  }
  if(e.mirror){
    const x=e.x,y=e.y-23;
    for(let i=0;i<8;i++){
      const a=t*1.7+Math.PI*i/4,b=a+.72;
      line(x+41*Math.cos(a),y+41*Math.sin(a),x+41*Math.cos(b),y+41*Math.sin(b),i%2?'#d69aff':'#f4d9ff',2);
      disk(x+41*Math.cos(a),y+41*Math.sin(a),2,'#ac69f4');
    }
  }
  if(g.p.stun)stars(g.p.x,g.p.y-41,t);
  if(e.skill==='dizzy')stars(e.x,e.y-66,t);
}
// Render the held counter above the foil, where its release is visible.
function counterCue(e){
  const x=e.x+e.hand*32,y=e.y-25;
  for(let k=0;k<1;k+=.08)R(x+(e.aimX-x)*k,y+(e.aimY-y)*k,3,2,'#eba4ff');
  disk(x,y,9,ink);disk(x,y,7,'#af4aff');
  disk(x,y,Math.round(6*(1-e.caught/.44)),ivory);
  const d=9+e.caught*28;
  for(const side of [-1,1])R(x-2,y+side*d-1,5,2,ivory);
}
// Only mark a shot that is closing from behind and actually crosses
// shoulder height. Never mark a return or a shot that already passed.
function rearWarning(g){
  const p=g.p,dir=-p.face;
  if(g.dead||p.dash||!g.guard)return;
  for(const b of g.bullets){
    const dx=b.x-p.x;
    if(b.gone||b.back||dx*dir<12||b.vx*dir>=0)continue;
    const time=-dx/b.vx;
    if(time>.41||time>b.life||Math.abs(b.y+b.vy*time-p.y+12)>17)continue;
    const x=p.x+dir*21,y=p.y-32;
    for(const side of [-1,1]){
      line(x-1,y-1,x-1-dir*5,y-1+side*5,ink,4);
      line(x,y,x-dir*5,y+side*5,time<.2?'#ff7555':gold,2);
    }
    return;
  }
}
function stars(x,y,t){
  for(let j=0;j<3;j++){
    const a=t*10+2.094*j,u=x+Math.cos(a)*16,v=y+Math.sin(a)*4;
    R(u-3,v-1,7,3,gold);R(u-1,v-3,3,7,ivory);
  }
}
function waveArt(w,t){
  c.save();
  if(w.left!==undefined){
    // Clip the foam trail too, including the last frame at the edge.
    c.beginPath();c.rect(w.left,w.y-36,w.right-w.left,36);c.clip();
  }
  c.translate(Math.round(w.x),w.y);c.scale(Math.sign(w.vx)*2,2);
  if(w.pause>0){
    // A flat ripple has no hitbox. Count down toward the outgoing side.
    R(0,-2,12,2,ink);R(1,-2,Math.round(10*(1-w.pause/fights.turnTime)),1,gold);
    sprite([' xx',' xyxx',' xyyxx',' xyyyxx',' xyyxx',' xyxx',' xx'],3,-11);
    c.restore();return;
  }
  sprite(['      xxxxx','     xwwwwwxx','    xwccccwwwx','    xcccccxxx','   xwccccx','   xccccwx','  xwccccccx',' xwcccccccx','xwcccccccccxx','xcccccccccccwx','xxxxxxxxxxxxxx'],-7,-11);
  if(w.returning)sprite(['     yyy','    yyy','   yyy','  yyy',' yyy','yyy','yy'],-5,-9);
  for(let j=0;j<8;j++){
    const u=(t*3+j*.37)%1;
    R(-3-12*u,-2-Math.sin(u*Math.PI)*(4+j%4),2,1,ivory);
  }
  if(w.echo)sprite(['   xx','  xyyx',' xyyyyxxx','xyyyyyyyx',' xyyyyxxx','  xyyx','   xx'],-4,-18);
  c.restore();
}
