'use strict';
const screen=document.querySelector('#scene'),ctx=screen.getContext('2d');
let c=ctx;
const ink='#181630',ivory='#fff6de',gold='#ffcf43',red='#fa4748';
const R=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
function line(x,y,u,v,col,n=1){
  const count=Math.max(Math.abs(u-x),Math.abs(v-y),1);
  for(let i=0;i<=count;i++)R(x+(u-x)*i/count,y+(v-y)*i/count,n,n,col);
}
function disk(x,y,r,col){
  for(let j=-r;j<=r;j++){let a=Math.round(Math.sqrt(r*r-j*j));R(x-a,y+j,2*a+1,1,col);}
}
function poly(points,color) {
  c.fillStyle=color;c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.closePath();c.fill();
}
function seeded(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
function cache(draw) {
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;
  c=canvas.getContext('2d');draw();c=ctx;return canvas;
}
const palettes=[
  ['#68518e','#dd758d','#ffa570','#ffdb83','#fff4af','#c07289','#925781','#624877','#37315c'],
  ['#3e5489','#9b81bc','#f2a0af','#ffd999','#fffbca','#aa789e','#795f97','#514477','#302c55'],
  ['#473b7a','#b24e82','#fb7571','#ffaf71','#ffe597','#b05776','#83416d','#563967','#2c254e'],
  ['#19316a','#515ba9','#b78bc9','#f8aeab','#fff3cc','#9468a4','#5d508c','#3e3872','#26274d'],
  ['#112754','#3a548b','#7e7cb3','#f1aaca','#fff6ec','#7768a0','#505288','#343361','#24234d'],
  ['#141b45','#343775','#82528f','#eb8798','#fff1e6','#774682','#4c346b','#322854','#201e40'],
  ['#102242','#28407a','#4f6e9b','#f49b90','#feecbd','#765683','#4a4376','#2d3059','#1d1c41']
];
function buildCity(level){
  const rng=seeded(405+level*5),rand=n=>Math.floor(rng()*n);
  const [a,b,d,e,sun,far,mid,near]=palettes[level];
  const sx=[393,336,275,384,313,202,318][level],sy=[118,124,125,112,103,102,109][level];
  return cache(()=>{
    const sky=c.createLinearGradient(0,0,0,228);
    [a,b,d,e].forEach((color,i)=>sky.addColorStop([0,.45,.8,1][i],color));
    R(0,0,640,360,sky);
    if(level>=3)for(let i=0;i<26;i++)R(rand(640),rand(100),1,1,'#fff5e58a');
    const halo=c.createRadialGradient(sx,sy,27,sx,sy,92);
    halo.addColorStop(0,sun+'56');halo.addColorStop(1,sun+'00');
    R(sx-92,sy-92,184,184,halo);disk(sx,sy,28,sun);
    // A few flat cloud shapes keep the space above the landing line open.
    for(const [x,y,w] of [[-15,87,123],[160,115,66],[485,72,118],[567,126,88]]){
      R(x,y,w,3,sun+'32');R(x+w*.23,y-4,w*.62,4,sun+'32');
      R(x+w*.38,y-8,w*.25,4,sun+'32');R(x+w*.7,y+7,w*.45,1,sun+'44');
    }
    for(let i=0;i<640;i+=4){
      const y=186+Math.sin(i*.022+level)*8+Math.sin(i*.049)*3;
      R(i,y,4,49,far+'59');
    }
    const water=c.createLinearGradient(0,214,0,335);
    water.addColorStop(0,e);water.addColorStop(1,mid);
    R(0,214,640,146,water);
    for(let j=0;j<16;j++){
      const width=rand(31)+10;
      R(sx-width/2+rand(26)-13,218+j*4,width,j<7?2:1,sun+'7b');
    }
    // Broad silhouettes on either bank. Keep the far shore low contrast.
    for(let depth=0;depth<2;depth++){
      const end=depth?360:215;
      for(let x=-18;x<640;){
        const w=depth?25+rand(33):12+rand(26),dist=Math.abs(x+w/2-sx);
        const y=depth?Math.round(314-Math.min(83,dist*.42)-rand(37)):
          Math.round(210-Math.min(36,dist*.28)-rand(32));
        const tone=depth?mid:far;
        R(x,y,w,end-y,tone);
        if(rand(3)!==0)R(x+6,y-5,w*.58,5,tone);
        if(rand(5)===0)R(x+9,y-18,2,18,tone);
        if(depth){
          R(x+(x<sx?w-5:0),y,5,end-y,far+'40');
          if(rand(3))for(let j=0;j<3;j++)R(x+6,y+9+j*9,w*.45,2,far+'69');
          else for(let j=0;j<3;j++)R(x+7+j*6,y+9,3,4,e+'64');
        }
        x+=w+rand(5);
      }
      const haze=c.createLinearGradient(0,125,0,215);
      haze.addColorStop(0,'#00000000');haze.addColorStop(1,depth?b+'20':e+'42');
      R(0,125,640,235,haze);
    }
    for(let x=-10;x<640;){
      const w=39+rand(45),y=292+rand(43);
      R(x,y,w,360-y,near+'af');x+=w+3;
    }
  });
}
function rooftop(f,level,top){
  const {x,w,type,crack}=f,y=Math.round(f.y);
  if(crack>0&&crack<1.65){
    if(crack<.32)for(let i=0;i<w;i+=8)R(x+i,y,4,2,'#ffe5a4');
    return;
  }
  const lift=type==='lift',fragile=type==='break';
  const lip=fragile?(crack?'#ff7861':gold):lift?'#67e7fa':'#ffe7b8';
  if(lift){
    const cx=x+w/2;
    R(cx-2,f.home-f.amp,4,2*f.amp+2,ink+'88');
    for(const dir of [-1,1])R(cx-4,f.home+dir*f.amp,8,2,'#9ceaf8');
  }
  if(!type){
    const height=Math.max(0,top+365-y);
    R(x,y,w,height,ink);
    R(x+3,y+10,w-6,height,palettes[level][8]);
    R(x+3,y+10,w-6,5,'#18163075');
    for(let j=14;j<w-23;j+=72){
      R(x+j,y+25,21,4,'#15152d70');
      R(x+j,y+31,21,2,'#15152d52');
    }
  }
  R(x,y,w,11,ink);
  R(x+1,y+1,w-2,3,lip);
  R(x+2,y+4,w-4,5,lift?'#30608a':'#654e66');
  if(fragile){
    R(x+1,y+4,w-2,6,ink);
    for(let j=5;j<w-4;j+=12)for(let k=0;k<5;k++)R(x+j-k,y+5+k,5,1,lip);
    if(crack){
      for(let j=10;j<w;j+=18)line(x+j,y,x+j-3,y+7,ink,2);
      const half=(w-2)*clamp((crack-1.65)/.5,0,1)/2;
      R(x+1,y+1,w-2,2,'#773b52');
      R(x+w/2-half,y+1,half*2,2,half<w*.17?'#ff5654':ivory);
    }
  }else if(lift){
    for(const i of [6,w-13])R(x+i,y+6,7,2,lip);
  }
}

function spikes(x,y,w){
  const n=Math.round(w/12);
  for(let i=0;i<n;i++){
    const u=x+i*w/n;
    for(let j=0;j<15;j++){
      const a=Math.floor(j*.4);
      R(u+6-a,y-15+j,2*a+2,1,ink);
      if(j>3)R(u+7-a,y-15+j,2*a,1,j<8?'#fffadb':'#ff5048');
    }
  }
}
