'use strict';
const spriteColors={
  x:'#121127',d:'#24213f',m:'#484362',a:'#79779b',s:'#bfbddd',w:'#fff9eb',
  y:'#ffd471',o:'#e78937',r:'#fc3856',b:'#a91748',c:'#69fbff',
  k:'#491f42',p:'#ff829b',l:'#ffb5ae',f:'#ffdac1',h:'#fff3d4',u:'#ed527d',v:'#bc3865',
  g:'#39855b',j:'#72d963',n:'#dafa88'
};
function sprite(rows,x,y){
  for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;){
    let start=i,ch=rows[j][i++];
    while(rows[j][i]===ch)i++;
    if(spriteColors[ch])R(x+start,y+j,i-start,1,spriteColors[ch]);
  }
}
const helmet=[
'        xxxxxxxx',
'     xxxaaasssaaxx',
'    xmaasammmaasmax',
'   xmasammdxddmamsmx',
'  xdmamdddmxdxdmmmaxx',
'  xmamddddmxdxddddmmx',
' xdmamdddmxxmxxdddmmax',
' xammaaamxooyyoxmaaaax',
' xmxddmmxxxywyxxxmmxxx',
' xdxxxxxxxxxyxxxxxxxxx',
' xdmxxxxccccxxccccxxxx',
' xdmmaxxxwwcxdcwwxxxx',
'  xmmaaxxxxxxdxxxxxx',
'  xddmaamdxmxdxmdmx',
'   xdddmmdxmxdxmdmx',
'    xxxddmxmxmxmxx',
'       xxxdmmxxx',
'          xxx'
];
function drawHelmet(x,y){
  c.save();c.translate(x,y);
  sprite(helmet,-11,-9);
  for(const d of [-1,1]){
    c.save();c.scale(d,1);
    sprite(['       xx','      xwx','      xyx','     xwyx','    xwyox','  xxwyox',' xxwyyox','xoyyoox',' xooox','  xxx'],7,-13);
    c.restore();
  }
  c.restore();
}
const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u);};
function swordPose(p,bob){
  if(p.attack>0){
    // The grip stays back so the longer blade ends at the original parry range.
    const phase=1-p.attack/.175;
    return {x:-6,y:-14,angle:-1.13+1.23*ease(phase*1.3),swing:true};
  }
  if(p.dash>0)return {x:-8,y:-11,angle:Math.PI-.07};
  if(p.vault){
    const v=p.vault,age=v.age;
    // The trailing point slides underneath the hilt, then bites into the
    // launch surface. Solve the grip height for a fixed-length blade.
    const x=-9,back=clamp((p.x-v.x)*p.face+x,0,BLADE-1);
    const rise=(v.floor?v.floor.y:v.y)-p.y;
    const reach=Math.sqrt(BLADE*BLADE-back*back);
    const height=clamp(reach-rise,5,13+(p.cut?19:14)*ease(age/.065));
    const lift=clamp(rise+height,0,reach);
    const angle=Math.PI-Math.asin(lift/BLADE);
    const release=ease((age-.145)/.20);
    // During a short hop the grip can drop before the blade swings clear.
    const y=-height+(height-12)*release;
    const groundAngle=Math.PI-Math.asin(clamp((rise-y)/BLADE,0,1));
    return {x,y,angle:Math.max(groundAngle,angle+(2.91-angle)*release),
      planted:Math.abs(lift-reach)<.01&&rise<=reach-5&&age<.145,brace:1-release};
  }
  const y=-12+bob;
  if(p.cool>0&&!p.spring){
    const u=ease(1-p.cool/.11);
    return {x:-6-2*u,y:-14+(y+14)*u,angle:.1-u*(Math.PI+.1+Math.asin(-y/BLADE))};
  }
  if(p.floor)return groundSword(p,p.bladeBob??bob);
  return {x:-8,y,angle:2.91-Math.max(0,-p.vy/722)*.54};
}
function greatsword(p,pose,t){
  const {x,y,angle,swing,drag,planted}=pose;
  const tip=x+BLADE*Math.cos(angle),base=y+BLADE*Math.sin(angle);
  if(swing){
    for(let i=0;i<32;i++){
      const a=angle-i*.028;
      R(x+Math.cos(a)*47,y+Math.sin(a)*42,3,3,i<17?ivory:'#89e9ed94');
      R(x+Math.cos(a)*51,y+Math.sin(a)*45,2,2,'#8efbff');
    }
  }
  c.save();c.translate(x,y);c.rotate(angle);
  // The slanted lower edge leaves only the far corner touching the floor.
  R(-8,-2,19,5,ink);R(-6,-1,14,2,'#a64f48');
  R(-8,-3,4,7,ink);R(-7,-2,2,5,gold);
  poly(bladeOutline,'#100f23');
  poly([[8,-5],[14,-6],[45,1],[41,7],[14,7],[8,4]],'#acbdd6');
  poly([[9,-4],[14,-5],[42,1],[39,4],[13,4],[9,2]],'#4a506e');
  poly([[13,4],[39,4],[45,1],[41,7],[14,7]],'#eefaff');
  poly([[20,4],[25,4],[28,7],[23,7]],'#9fb5d4');
  R(11,-2,17,4,'#24233f');
  R(12,-1,13,1,p.cool>0&&!swing?'#644166':'#86eeff');
  if(p.cool>0&&!swing)R(12,-1,13*(1-p.cool/.11),1,gold);
  R(29,0,4,1,'#29304b');R(16,-5,5,1,ivory);
  R(4,-10,5,21,ink);R(5,-9,3,19,'#cb752b');R(5,-9,2,18,gold);
  R(7,-10,5,3,ink);R(7,8,5,3,ink);R(7,-9,4,1,gold);R(7,9,4,1,gold);
  disk(7,0,4,ink);disk(7,0,3,gold);disk(7,0,2,'#ae2947');R(6,-1,2,1,ivory);
  c.restore();
  if(drag&&p.vx*p.face>35&&p.x+tip*p.face>=p.floor.x&&p.x+tip*p.face<p.floor.x+p.floor.w){
    for(let j=0;j<3;j++){
      const u=(t*6+j/3)%1;
      R(tip-u*11,base-2-Math.sin(u*Math.PI)*(2+j*1.7),u<.5?3:1,1,j===1?ivory:gold);
    }
  }
  if(planted){
    for(const d of [-1,1])line(tip+d*3,base-2,tip+d*7,base-6,ivory,2);
    R(tip-3,base-1,7,2,gold);
  }
}
function knight(p,t,alpha=1){
  c.save();c.globalAlpha=alpha;
  c.translate(Math.round(p.x),Math.round(p.y));c.scale(p.face,1);
  const run=Math.abs(p.vx)>25,step=run?Math.sin(t*24):0;
  const bob=p.floor?Math.round(run?-Math.abs(step)*2:Math.sin(t*4)):0;
  const pose=p.finalePose||swordPose(p,bob),brace=pose.brace||0;
  const lean=p.dash>0?6:brace?Math.round(4*brace):run?3:1;
  // Draw the blade separately so landing compression cannot bend it.
  if(!pose.swing)greatsword(p,pose,t);
  c.save();
  if(p.squash>0)c.scale(1.09,.87);
  if(p.dash>0)c.scale(1.17,.78);
  for(let i=0;i<23;i++){
    const y=-19+bob+Math.sin(t*12-i*.31)*i*.135+i*(run?-.22:.15);
    const h=12-i*.26-(i>16?(i%5)*.95:0);
    R(-5-i,y,1,h,ink);R(-5-i,y+1,1,h-2,'#99133f');
    R(-5-i,y+1,1,h*.38,'#f9364c');R(-5-i,y+1,1,1,'#ff8762');
  }
  for(const d of [-1,1]){
    const x=Math.round(d*(4+step*3)+brace*(d>0?5:2)),y=p.floor?Math.round(Math.min(0,d*step*5)):d<0?-5:-2-4*brace;
    R(x-4,y-9,7,9,ink);R(x-3,y-8,5,6,'#444160');
    R(x-4,y-5,10,5,ink);R(x-3,y-4,7,2,'#676686');R(x+2,y-4,2,1,'#d3c5c7');
  }
  c.translate(0,bob);
  if(p.bow){
    // Hinge at the waist so both boots and the sword tip stay planted.
    c.translate(0,-7);c.rotate(.58*p.bow);c.translate(0,7);
  }
  sprite(['   xxxxxxxxxxx',' xxamsmmmmmmmax','xamsmxddmaammdx','xmmmdxdxdddmmmx',' xddxdmmammaadx','  xxdddmmaamddx','   xdxdmmamddx','   xxxxxoooxxx','   xbbbdoyodxx','  xdddmxxxdmmx','  xdmmdxdxdmdx','  xxxxxxxx xxx'],-8+Math.round(lean/2),-17);
  drawHelmet(lean,-25);
  if(p.ready===false&&!p.dash&&!p.floor&&!p.finalePose){
    // Dark visor when the air dash has been spent.
    R(lean-3,-24,4,2,'#76557e');R(lean+3,-24,4,2,'#76557e');
  }
  sprite(['xxxxxxxxxxxxxxxxxxx','xbrrrrrrrpppprrrrbx',' xbbrrrrrrrrrrrrbx','   xbbbbbbbbbooyx','      xxxxxxxxox'],-10+Math.round(lean/2),-19);
  c.restore();
  if(pose.swing)greatsword(p,pose,t);
  line(-3,-16+bob,pose.x-2,pose.y-2,ink,5);
  line(-2,-15+bob,pose.x-1,pose.y-1,'#616484',3);
  sprite([' xxxxxxx','xasaaaamx','xmmmmmmdx','xammmmddx',' xdddddx','  xxxxx'],pose.x-4,pose.y-3);
  c.restore();
}

// Use the existing KO interval. The helmet carries on without its owner.
function looseHelmet(g){
  const p=g.p,u=clamp((.49-g.dead)/.49,0,1);
  const side=Math.sign(p.x-g.impact?.x)||-p.face;
  const height=g.cause==='fall'?110:64;
  const y=p.y-25-height*4*u*(1-u);
  c.save();c.translate(Math.round(p.x+side*72*u),Math.round(y));
  c.scale(side,1);c.rotate(2*Math.PI*ease(u*1.32));
  drawHelmet(0,0);
  // Two startled eyes pop out of the visor near the apex.
  if(u>.14){
    for(const dx of [-2,4]){
      const r=u<.78?3:2;
      disk(dx,1,r+1,ink);disk(dx,1,r,ivory);
      R(dx,1,2,2,ink);
    }
  }
  c.restore();
  if(u>.45&&u<.94){
    const x=p.x+side*72*u;
    const v=y-26-4*Math.sin(u*Math.PI);
    R(x-2,v-1,6,13,ink);R(x,v,2,6,gold);R(x,v+8,2,2,ivory);
  }
}
const fruit=[
'              xx',
'             xhpx',
'           xxhflpx',
'         xxhhffllpxx',
'       xxhhffffllplpxx',
'     xxhhffffffllplllpxx',
'    xhhffffffflllpllllppx',
'   xhffffffffllllplllllppx',
'  xhfffhhfffllllplllllllppx',
' xhfffhhffflllllplllllllpppx',
' xfffhhfffllllllllllllllppux',
'xfffhffffllllllllllllllppppux',
'xfffhhffllllllllllllllpppppux',
'xffflllllllllllllllllppppppux',
'xlllllllllllllllllllpppppppux',
'xlplllllllllllllllpppppppppux',
' xppplllllllllupppppppppppux',
' xppppplllllpuuppppppppppuvx',
'  xuppppppppuvuuupppppppuvx',
'   xuuuuuuvvx xxvuuuuuuvvx',
'    xxvvvvxx    xxvvvvxxx',
'      xxxx        xxxx'
];
const leaf=['xxxxxxxx','xnnnnjjjxx',' xnjjjjjjjx',' xjjgggjjjjx','  xjjjgggjjx','   xxjjjgggx','     xxxxxxx'];
function leaves(t,tilt,move){
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(-1,0);
    const step=move?Math.max(0,Math.sin(t*21)*side)*.15:0;
    c.rotate(-.08+tilt+step+.04*Math.sin(t*6+side));
    c.scale(1.42,.86);
    sprite(leaf,-13,-7);
    c.restore();
  }
}
// Compression, upward rebound, a smaller dip and the final settle.
function squashPose(remaining){
  const u=clamp(1-remaining/.26,0,1);
  if(u<.17)return Math.sin(u/.17*Math.PI/2);
  if(u<.54)return .26+.74*Math.cos((u-.17)/.37*Math.PI);
  return -.48*Math.cos((u-.54)/.46*2*Math.PI)*(1-u)/.46;
}
function sproutingPeach(e,t){
  const u=1-e.sprout/.85,spread=11+14*(1-u);
  const color=e.sprout<.26?'#ff6c7c':gold;
  c.save();c.translate(Math.round(e.x),Math.round(e.y));
  R(-18,-2,36,3,ink);R(-16,-1,32,1,color);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    line(spread+6,-9,spread,-5,ink,4);line(spread,-5,spread+6,-1,ink,4);
    line(spread+7,-9,spread+1,-5,color,2);line(spread+1,-5,spread+7,-1,color,2);
    for(let i=0;i<3;i++){
      const a=(t*2+i/3)%1;
      R(6+i*3,-3-a*19,2,2,i===1?ivory:color);
    }
    c.restore();
  }
  c.save();c.translate(0,-1);c.scale(.3+.45*u,.2+.65*u);leaves(t,0,false);c.restore();
  disk(0,-3-u*7,5,ink);disk(0,-3-u*7,4,'#ff7d93');R(-2,-5-u*7,2,2,ivory);
  const y=-25-u*10+Math.sin(16*t)*2;
  R(-3,y,6,12,ink);R(-1,y+2,2,5,color);R(-1,y+8,2,2,ivory);
  c.restore();
}
function peach(e,t){
  const recoil=e.recoil/.18,dir=recoil>.56?e.spitDir:e.dir;
  const charge=e.wind>0?clamp(1-e.wind/e.windLength,0,1):0;
  const squash=squashPose(e.squish),kick=Math.sin(Math.PI*Math.sqrt(1-recoil))*recoil;
  const move=Math.abs(e.x-e.prevX)>.01;
  c.save();c.translate(Math.round(e.x),Math.round(e.y));c.scale(dir,1);
  if(e.boss)c.scale(2,2);
  if(e.enraged){
    royalFlight(e,t);
    for(let j=0;j<10;j++){
      const u=(t*1.7+j*.37)%1,x=(j%2?1:-1)*(11+Math.sin(j*7+u*3)*4);
      R(x,-4-u*22,2,3,j%3?'#ff634b':gold);
    }
  }
  if((e.relay||e.stationary)&&!e.lockX){
    for(const d of [-1,1]){
      c.save();c.scale(d,1);c.translate(11,-7);
      c.rotate(-.4+Math.sin(t*39)*.7);
      sprite(['      xxx','    xxwwx','  xxwwwsx','xxwwwwsx','xwwssxx','xssxx','xxx'],0,-6);
      c.restore();
    }
    if(e.relay){
      c.save();c.scale(dir,1);
      const d=Math.sign(e.vx);
      if(d)for(let j=0;j<3;j++)R(-d*(22+j*5),-15+5*j,4,2,'#76ffe3');
      for(const [width,col] of [[5,ink],[2,'#79ffec']]){
        line(12,-30,22,-40,col,width);line(14,-40,22,-40,col,width);line(22,-40,22,-32,col,width);
      }
      c.restore();
    }
  }
  c.save();
  if(e.flash>0&&Math.floor(e.flash*16)%2)c.globalAlpha=.48;
  const breath=.02*Math.sin(t*5+e.id);
  c.translate(-Math.round(kick*4),0);
  c.scale(1+squash*.45+charge*.13-kick*.13-breath,1-squash*.53+charge*.09+kick*.22+breath);
  leaves(t,-.13*squash+.11*charge+.29*kick,move);
  sprite(fruit,-14,-22);
  const blink=(t+e.id*.37)%3.1<.09;
  for(const d of [-1,1]){
    const x=3+5*d-Math.round(charge*3);
    R(x-3,-10,5,2,'#fb5479');R(x-2,-10,1,1,'#ffacac');R(x,-10,1,1,'#ffacac');
    if(squash>.4||recoil>.63){
      line(x-d*2,-14,x+d,-12,ink,2);line(x+d,-12,x-d*2,-10,ink,2);
    }else if(blink&&!charge)R(x-1,-12,4,2,ink);
    else{
      R(x-1,-14,3,5,ink);R(x,-14,1,2,ivory);
      if(charge>.15||e.boss)line(x+d*2,-17,x-d*2,-15,ink,2);
    }
  }
  if(charge>.05||recoil>.52){
    const blow=recoil>.52?1:charge;
    const mx=5+Math.round(blow*5),my=-9;
    disk(mx,my,2+Math.round(blow*2),'#a62c56');disk(mx,my,1+Math.round(blow*2),ink);
    R(mx-1,my+1,3,1,'#ff6c7c');
    if(charge>.52)for(const d of [-1,1]){
      const len=6+Math.round((1-charge)*18);
      line(10+len,-12+d*len*.65,14+len,-12+d*(len+4)*.65,ivory,1);
    }
  }else if(squash>.2)R(2,-9,4,2,ink);
  else{R(1,-10,2,2,ink);R(5,-10,2,2,ink);R(2,-9,4,2,ink);}
  if(e.boss){
    regalia(e,t);
  }else if(e.summoned){
    sprite(['xx  xx  xx','xyxxyyxxyx',' xoyyyyox ',' xxxxxxxx '],-5,-24);
  }else if(e.key!=='C'){
    const color={F:gold,T:'#73eaff',M:'#c594ff'}[e.key];
    R(-9,-18,19,3,ink);R(-8,-17,17,1,color);
    const dots={F:3,T:1,M:2}[e.key];
    for(let i=0;i<dots;i++)R(1-dots*2+4*i,-17,2,1,ink);
  }
  c.restore();
  if(e.squish>0){
    const u=1-e.squish/.26;
    for(const d of [-1,1])for(let j=0;j<3;j++){
      const x=d*(9+u*(13+j*6)),y=-8-4*j-(12+3*j)*Math.sin(Math.PI*u);
      const size=Math.ceil(3*(1-u));
      R(x,y,size,size,j===1?ivory:'#ff86ab');
    }
  }
  if(e.shove){
    const side=-Math.sign(e.shove)*dir;
    for(let j=0;j<3;j++)R(side*(15+j*3)-(side<0?7:0),-15+j*5,7,1,j===1?gold:ivory);
  }
  if(!e.boss){
    const len=e.max*7;
    R(-len/2-1,-38,len+2,5,ink);
    for(let i=0;i<e.max;i++)R(-len/2+i*7,-37,6,3,i<e.hp?red:'#55435d');
    if(e.pad||e.relay){
      for(const d of [-1,1])line(d*4,-40,0,-44,ink,4);
      for(const d of [-1,1])line(1+d*4,-39,1,-43,'#66ffdb',2);
    }
  }
  if(e.wind>0){
    const top=e.boss?-47:e.pad||e.relay?-61:-54;
    R(-3,top,7,14,ink);R(-1,top+1,3,7,gold);R(-1,top+10,3,3,gold);
  }
  c.restore();
  if(recoil>.25){
    c.save();c.translate(e.x+e.spitDir*e.w,e.y-e.h*.6);c.rotate(e.spitAngle);
    const radius=4+(1-recoil)*23;
    for(const d of [-1,1])for(let i=1;i<=2;i++){
      line(radius*.72,d*i*radius*.46,radius,d*i*radius*.66,i===1?ivory:'#ffc06a',2);
    }
    c.restore();
  }
}

function launchCue(p,peach,pad){
  const onMark=p.floor===pad.f&&p.x>=pad.start&&p.x<=pad.end+6&&p.x>peach.x;
  const gap=p.x-peach.x;
  const waiting=onMark&&peach.hp>0;
  const ready=waiting&&gap<=61;
  const soon=waiting&&!ready&&gap<=61+pad.speed*.23;
  return {onMark,ready,soon};
}
function launchCenter(pad){
  // On the pier, the second shot crosses the far edge of the strip early.
  return pad.id===0?pad.start+13:Math.round((pad.start+pad.end)/2);
}
function launchGuide(g,pad,t){
  const p=g.p,peach=g.foes[pad.peach],{start,end,f,dest}=pad;
  const center=launchCenter(pad);
  const {onMark,ready,soon}=launchCue(p,peach,pad);
  const tint=ready?'#ffdf4d':'#49ffda';
  R(start-2,f.y-2,end-start+4,11,ink);
  R(start,f.y,end-start,2,tint);
  for(let i=start+4;i<=end-7;i+=8){
    line(i,f.y+3,i+3,f.y+5,tint,2);line(i,f.y+7,i+3,f.y+5,tint,2);
  }
  R(dest.x,dest.y,Math.min(72,dest.w),3,'#61ffd8');
  if(pad.id===0){
    R(center-12,f.y-3,24,4,ink);
    R(center-10,f.y-2,20,2,ready?gold:ivory);
  }
  if(soon){
    const d=(p.x-peach.x-61)/pad.speed/.23;
    for(const side of [-1,1]){
      const x=p.x+side*(11+15*d),y=f.y-43;
      for(const sign of [-1,1])line(x,y,x+side*4,y+sign*4,gold,2);
    }
  }
  // Example arc from the upper-right side, with no steering.
  if(p.x<f.x-150||p.x>dest.x+12||p.spring)return;
  const target=pad.relay===undefined?dest:g.foes[pad.relay];
  const impact=launchVector(9.5,-19.36);
  const origin=onMark?p.x:center;
  for(let i=6;i<170;i+=5){
    const x=origin+i*impact.vx*stepTime;
    const y=f.y-19.36+i*impact.vy*stepTime+SPRING.gravity*stepTime**2*i*(i+1)/2;
    if(i*stepTime>-impact.vy/SPRING.gravity&&y>target.y)break;
    const n=(i-Math.floor(t*55)+1000)%31<6?2:1;
    R(x-n-1,y-n-1,n*2+3,n*2+3,'#19142eb3');R(x-n,y-n,n*2+1,n*2+1,tint);
  }
  if(ready){
    const x=Math.round(p.x),y=f.y-59+Math.sin(18*t)*2;
    for(const [size,col] of [[5,ink],[2,tint]]){
      line(x,y,x,y+13,col,size);
      line(x-6,y+6,x,y,col,size);line(x,y,x+6,y+6,col,size);
    }
  }else if(!onMark){
    const y=f.y-18+Math.sin(5*t)*2;
    for(const [size,color] of [[5,ink],[3,tint]]){
      const o=size===5?-2:-1;
      line(center-6+o,y-6+o,center+o,y+o,color,size);
      line(center+o,y+o,center+6+o,y-6+o,color,size);
    }
  }
}
function exitDoor(x,y,locked,t){
  const glow=locked?red:'#59ffab';

  R(x-21,y-56,42,56,ink);R(x-19,y-54,38,54,'#55425d');R(x-16,y-48,32,48,ink);
  R(x-14,y-46,28,46,locked?'#552640':'#153e48');R(x-13,y-45,26,45,'#212839');
  R(x-22,y-58,44,5,ink);R(x-20,y-57,40,2,'#ffbe8a');
  R(x-14,y-46,2,46,glow);R(x+12,y-46,2,46,glow);R(x-14,y-47,28,2,glow);
  R(x-13,y-2,27,2,glow);
  R(x-15,y-62,30,13,ink);R(x-13,y-60,26,9,glow);
  sprite(['xxx x x xxx xxx','x   x x  x   x ','xx   x   x   x ','x   x x  x   x ','xxx x x xxx  x '],x-7,y-58);
  if(!locked) {
    const a=x-7+Math.round(Math.sin(t*5)*2);
    R(a,y-25,14,5,glow);
    for(let j=0;j<8;j++)R(a+7+j,y-30+j,2,15-2*j,glow);
    for(let j=0;j<5;j++)R(x-11,y-5-j*8+(t*14)%8,22,1,'#9affda24');
  } else {
    R(x-7,y-25,14,11,glow);R(x-5,y-32,10,8,glow);R(x-3,y-30,6,5,ink);R(x-1,y-22,3,5,ink);
  }
}
function aimLine(e){
  if(e.wind<=0)return;
  const color=e.wind<.16?'#ff393d':'#ffdf80';
  const origin=fights.muzzle(e);
  for(const a of shotAngles(e)){
    for(let i=8;i<315;i+=10){
      const x=origin.x+Math.cos(e.angle+a)*i,y=origin.y+Math.sin(e.angle+a)*i;
      R(x-1,y-1,5,3,'#4e1c4266');R(x,y,3,1,color);
    }
  }
}
function marker(f,lit,t,flag){
  const x=f.mark===0?f.x+21:flag.x-12,y=f.y,col=lit?'#4cffbf':gold;
  R(x-5,y-4,13,4,ink);R(x,y-52,3,50,ink);R(x+1,y-51,1,45,ivory);
  for(let i=0;i<23;i++){
    const u=y-50+Math.sin(t*5-i*.2)*i*.09;
    R(x+3+i,u,1,16,ink);R(x+3+i,u+2,1,12,col);
  }
  line(x+10,y-41,x+13,y-38,ink,2);line(x+13,y-38,x+19,y-45,ink,2);
}
function scenery(g,t,left,top){
  for(const tower of g.map.towers){
    if(tower.x+210<left||tower.x-30>left+640)continue;
    c.save();c.globalAlpha=.35;
    for(const x of [tower.x-16,tower.x+178]){
      R(x,tower.top-14,4,tower.y-tower.top+14,'#302442');
    }
    c.restore();
    for(const f of tower.steps){
      const dest=tower.steps[f.step+1];
      const x=Math.round(f.x+f.w/2),y=f.y-25;
      c.save();c.translate(x,y);
      c.rotate(dest?Math.atan2(dest.x+dest.w/2-x,f.y-dest.y):Math.PI/2);
      for(const [w,color] of [[5,ink],[2,'#ffdf66']]){
        const off=w===5?-2:0;
        line(-6+off,off,off,-6+off,color,w);
        line(off,-6+off,6+off,off,color,w);
        line(off,-5+off,off,7+off,color,w);
      }
      c.restore();
    }
  }
  for(const f of g.floors){
    if(f.x+f.w<left-10||f.x>left+650)continue;
    rooftop(f,g.zone,top);
    if(f.mark!==undefined)marker(f,f.mark<=g.flag,t,g.map.flags[f.mark]);
  }
  for(const pad of g.map.springs){
    if(pad.dest.x+150>left&&pad.start<left+650)launchGuide(g,pad,t);
  }
  for(const e of g.locals)if(e.lockX){
    const x=e.lockX,y=e.f.y,lit=e.hp?'#ff6259':'#74ffdc';
    R(x-11,y-7,22,7,ink);R(x-9,y-5,18,3,lit);
    if(!e.hp)continue;
    for(let j=0;j<20;j++){
      R(x-4,y-11-j*10,9,7,'#ff5a5780');
      R(x-1,y-10-j*10,3,5,lit);
    }
    disk(x,y-68,14,ink);disk(x,y-68,12,lit);
    for(let i=0;i<2;i++){
      R(x-10+i*11,y-90,10,6,ink);
      R(x-9+i*11,y-89,8,4,i<e.hp?lit:'#544664');
    }
    line(x+7,y-72,x-6,y-72,ink,3);line(x+7,y-72,x+7,y-64,ink,3);
    line(x+7,y-64,x+2,y-64,ink,3);
    line(x-6,y-72,x-1,y-77,ink,3);line(x-6,y-72,x-1,y-67,ink,3);
    for(let j=0;j<3;j++){
      const u=x-52+j*14;
      line(u,y-40,u+6,y-34,gold,3);line(u,y-28,u+6,y-34,gold,3);
    }
  }
  for(const e of g.squads){
    const {x,y}=e.gate;
    if(x<left-45||x>left+665)continue;
    R(x-9,y-5,19,5,ink);
    if(e.hp>0){
      for(let i=0;i<22;i++){
        R(x-4,y-12-i*10,9,8,'#f52f53a6');R(x-1,y-12-i*10,3,8,'#ffd2af');
      }
      R(x-14,y-70,29,26,ink);R(x-8,y-59,17,12,red);R(x-5,y-67,11,10,red);R(x-3,y-64,7,5,ink);R(x-1,y-56,3,6,ink);
    }else R(x-8,y-5,17,3,'#6bffc1');
  }
  if(left+655>g.map.exit.x)exitDoor(g.map.width-42,g.map.exit.y,false,t);
  for(const args of g.traps)spikes(...args);
  for(const s of g.saws) {
    R(s.x-1,s.home-s.amp,2,s.amp*2,ink);
    c.save();c.translate(Math.round(s.x),Math.round(s.y));c.rotate(t*4);
    for(let i=0;i<10;i++){
      c.rotate(Math.PI/5);poly([[0,-16],[6,-10],[-3,-9]],ink);poly([[1,-14],[5,-9],[-1,-9]],ivory);
    }
    disk(0,0,11,ink);disk(0,0,10,ivory);disk(0,0,7,'#9089a7');disk(0,0,5,ink);disk(0,0,3,red);c.restore();
  }
}
function projectile(b,t){
  c.save();c.translate(Math.round(b.x),Math.round(b.y));
  const color=b.back?'#55ffec':b.riposte?'#ce74ff':'#ff4739';
  c.rotate(Math.atan2(b.vy,b.vx));
  disk(0,0,10,b.back?'#46ffcd44':b.riposte?'#bb48fe80':'#ff472b50');
  const trail=b.back?20:Math.min(20,Math.round((2.4-b.life)*Math.hypot(b.vx,b.vy)));
  if(trail>5){R(-trail,-1,trail-3,3,color);R(3-trail,0,trail-5,1,ivory);}
  if(trail>14){R(-15,-4,6,1,color);R(-12,4,5,1,color);}
  c.rotate(t*11);
  poly([[-7,0],[-4,-5],[1,-6],[9,0],[1,6],[-4,5]],ink);
  poly([[-5,0],[-3,-4],[1,-4],[7,0],[1,4],[-3,4]],color);
  line(-3,-1,0,-3,ivory,2);line(0,-3,4,-1,ivory);
  line(-3,1,3,0,b.back?'#117380':'#93233d',2);
  c.restore();
}
