'use strict';
// The feast and curtain call use the same clock, independent of the run timer.
const Feast=(()=>{
  const pink='#ff829c',cream='#fff2c5',plum='#622648',syrup='#e44369',jam='#a32d54';
  const feastEnd=7,thanksAt=11.5,duration=15.5;
  const roles=['Director','Game Designer','Art Director','Music Director'];
  const author='Ju1cy',thanks=['Jiaming Zhang','Peaches'];
  const labels=['The All-Peach Feast', 'Credits. '+roles.map(role=>role+', '+author).join('. '),
    'Special Thanks. '+thanks.join(' and ')+'.'];
  const part=t=>t<feastEnd?0:t<thanksAt?1:2;
  const pile=[];
  for(let j=0;j<4;j++)for(let i=0;i<=3-j;i++){
    pile.push({x:155+i*32+j*16,y:132-j*20,id:pile.length,cut:1.16+.58*(2-Math.min(2,j))+.036*i});
  }
  const cues=[[.5,111,74],[.77,111,74],[1.09,840,91],[1.16,166,49],[1.25,484,921],
    [1.68,880,90],[1.76,146,42],[1.85,560,1180],[2.24,1090,75],[2.34,140,35],
    [2.52,413,1250],[2.73,340,1100],[2.95,296,987],[3.5,523,523],[3.64,659,659],
    [3.78,784,784],[3.92,1047,1047],[4.61,288,80],[4.72,612,277],[5.39,323,77],
    [5.51,554,232],[6.02,146,65],[6.3,784,784],[6.47,1046,1046],
    [7.22,392,392],[7.4,494,494],[7.58,587,587],[7.76,784,784],
    [11.69,587,587],[11.93,784,784],[12.22,988,988],[13.06,1175,1175]];
  function soundAt(a,b){
    for(const [t,f,g] of cues)if(a<t&&b>=t)beep(f,g,f===g?.3:.16,f>800&&g<100?'sawtooth':'triangle',f>800&&g<100?.044:.115);
  }
  function glint(x,y,r){
    R(x-r,y,2*r+1,1,cream);R(x,y-r,1,2*r+1,cream);R(x-1,y-1,3,3,ivory);
  }
  function chop(t){
    R(0,132,320,48,'#262040');R(0,132,320,3,cream);R(0,135,320,4,'#a96069');
    for(let x=-10;x<320;x+=41)R(x,135,2,4,plum);
    const phase=clamp(Math.floor((t-1.04)/.58),0,2);
    const d=t-1.04-phase*.58,dir=phase===1?-1:1;
    const u=ease(d/.27),sweep=phase===1?1-u:u;
    const x=t<1.04?22+94*ease(t/.96):116+sweep*165;
    const y=t<1.04?132:132-[46,23,0][phase]*Math.sin(u*Math.PI)-24*Math.sin(u*Math.PI);
    const pose=t<.72?null:{x:-2,y:-15,angle:-3.42+1.98*ease((t-.72)/.32)+1.51*ease(d/.18),swing:d>.015&&d<.33};
    for(const p of pile){
      const age=t-p.cut;
      if(age<0){
        const h=Math.max(0,1+age*3);
        peach({x:p.x,y:p.y-Math.sin(h*Math.PI)*6,prevX:p.x,id:p.id,dir:-dir,squish:0,recoil:0,wind:h,windLength:1},t);
        if(age>-.3){R(p.x-1,p.y-30,2,5,gold);R(p.x-1,p.y-24,2,2,gold);}
        continue;
      }
      if(age>1.32)continue;
      const rng=seeded(344+p.id);
      for(const side of [-1,1]){
        c.save();c.translate(p.x+side*(8+age*(33+rng()*70)),p.y-9-(94+rng()*72)*age+204*age*age);
        c.rotate(side*age*7);c.scale(side,1);
        sprite(['      xx','   xxxlhx',' xxllffhx','xplffffhx','xplffffox','xplfffyox','xuplfffox',' xuppffhx','  xvvpphx','    xxxx'],-5,-5);
        c.restore();
      }
      for(let i=0;i<29;i++){
        const dx=(rng()-.5)*360,dy=-rng()*208;
        const px=p.x+dx*age,py=p.y-8+dy*age+218*age*age;
        const col=[pink,cream,syrup,'#ffb36b','#ffdac1'][i%5];
        const r=1+Math.floor(rng()*3);
        if(py>132)R(px,132+i%7,6,1,col);
        else {line(px,py,px-dx*.022,py-(dy+436*age)*.022,col,r);R(px,py,1,1,cream);}
      }
    }
    if(d>=.025&&d<.35){
      c.save();c.translate(dir===1?102:294,58+phase*29);c.scale(dir,1);
      for(let i=0;i<176;i++){
        const h=Math.sin(i*Math.PI/176);
        if(i>u*190||i<(d-.185)*980)continue;
        const yy=i*(phase===1?-.09:.09)+h*8;
        R(i,yy,2,2+h*7,'#65eceb');R(i,yy+1,2,1+h*4,ivory);
      }
      c.restore();
    }
    knight({x,y,vx:t<.85?92:0,face:dir,floor:{x:0,w:320},finalePose:pose},t);
  }
  function plate(x,y,w){
    R(x-w,y,2*w,4,ink);R(x-w+4,y+4,2*w-8,3,ink);
    R(x-w+1,y+1,2*w-2,2,ivory);R(x-w+5,y+3,2*w-10,2,'#97bad2');
    R(x-w+8,y+3,w,1,'#c6fcff');
  }
  function slice(x,y){
    sprite(['     nnj','    njg','   xxxxx','  xhffplx',' xhfffplpx',' xffllppux','  xuuuvvx','   xxxxx'],x-5,y-4);
  }
  function dinner(t){
    const q=t-3.24;
    const bite=clamp((t-4.06)/.79,0,2),bob=Math.sin(Math.PI*(bite%1))**4;
    const gulp=Math.sin(Math.PI*clamp((t-5.85)/.41,0,1));
    const b=Math.round(bob*6+gulp*4);
    for(const side of [-1,1]){
      c.save();c.translate(160,0);c.scale(side,1);
      line(38,0,148,28,ink,2);
      for(let j=0;j<5;j++){
        const x=55+j*21,y=6+j*5;R(x,y,1,6,ink);disk(x,y+7,3,'#ee8964');disk(x,y+7,2,cream);
      }
      c.restore();
    }
    // A high-backed chair, cape, pauldrons and a hinged helmet.
    R(112,69,96,60,plum);R(116,65,88,64,'#c67a47');R(119,68,82,61,'#81304d');
    R(114,89,92,41,ink);R(117,92,86,38,'#db3754');R(130,94,60,34,'#4b4a69');
    R(128,98,64,8,ink);R(132,100,56,3,red);disk(160,104,6,gold);disk(160,104,4,syrup);
    c.save();c.translate(159,71-b);c.scale(3,3);drawHelmet(0,0);c.restore();
    R(150,88-b,22,b+2,ink);R(155,89-b,13,b,'#fa6a7a');
    // The peach gingham tablecloth.
    R(0,119,320,61,ink);R(0,121,320,59,'#ef6b73');
    for(let i=0;i<320;i+=24)R(i,121,12,59,'#ffab88');
    for(let y=121;y<180;y+=24)R(0,y,320,12,'#fff1c052');
    R(0,144,320,4,'#77254f');R(0,144,320,1,cream);
    const pop=(x,start,draw)=>{
      c.save();c.translate(x,-158*(1-ease((q-start)/.38))-6*Math.sin(Math.PI*clamp((q-start-.38)/.14,0,1)));
      draw();c.restore();
    };
    pop(58,.06,()=>{
      plate(0,132,36);
      R(-28,112,56,20,ink);R(-26,114,52,16,'#d77a3f');R(-26,117,52,8,plum);
      for(let i=-22;i<=22;i+=11){disk(i,113,6,jam);disk(i,112,5,pink);R(i-3,110,4,2,cream);line(i-5,124,i+5,116,gold,2);}
      R(-28,114,56,3,gold);slice(0,104);
    });
    pop(259,.15,()=>{
      plate(0,131,26);R(-4,112,8,18,ink);R(-2,113,4,16,ivory);
      for(let i=-1;i<=1;i++){disk(i*11,101,10,ink);disk(i*11,101,9,i===0?ivory:pink);}
      disk(0,88,11,ink);disk(0,88,10,'#ffc681');slice(1,81);
      for(let i=-1;i<=1;i++)R(i*11-4,96,5,2,cream);
      for(let j=0;j<6;j++)R(-23+j*3,104+j*3,46-j*6,4,ink);
      for(let j=0;j<5;j++)R(-21+j*3,106+j*3,42-j*6,3,j<2?ivory:'#8fcde0');
    });
    pop(109,.24,()=>{
      line(5,96,11,67,ink,4);line(5,96,11,67,pink,2);
      R(-11,87,22,43,ink);R(-9,89,18,39,ivory);R(-8,94,16,32,'#ef7748');
      R(-8,95,16,9,'#ffbe57');R(-7,90,2,29,'#ffebbc');slice(-9,88);
    });
    pop(165,.32,()=>{
      plate(0,134,34);
      for(let i=-2;i<=2;i++)slice(i*10,130-Math.round(Math.cos(i)*3));
      for(let i=0;i<2-Math.round(bite);i++)slice(-6+i*10,119);
    });
    const lift=ease(bob),x=185-lift*22,y=119-lift*31;
    line(x,y,211,114,ink,4);line(x,y,211,114,ivory,2);
    c.save();c.translate(210,115);c.scale(2,2);
    sprite([' xxxxxxx','xasaaaamx','xmmmmmmdx','xammmmddx',' xdddddx','  xxxxx'],-4,-3);c.restore();
    if(t>=4&&bite<2&&bite%1<.57)slice(x,y);
    if(t>6.12){
      c.save();c.translate(215,64-ease((t-6.12)/.38)*18);c.scale(2,2);
      sprite([' xx  xx ','xppxxrrx','xwprrrrx','xprrrrbx',' xrrrbx','  xrbx','   xx'],-4,-4);c.restore();
      for(const i of [0,1,2,3])glint(101+i*41,42+Math.sin(t*4+i)*7,2+i%2);
    }
  }
  // Five-bit rows for the two marquee titles keep the lettering crisp at 1x.
  const letters={
    A:[14,17,17,31,17,17,17],C:[15,16,16,16,16,16,15],D:[30,17,17,17,17,17,30],
    E:[31,16,16,30,16,16,31],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],
    K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],N:[17,25,25,21,19,19,17],
    P:[30,17,17,30,16,16,16],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],
    T:[31,4,4,4,4,4,4]
  };
  function marquee(text,y,size){
    const half=Math.round((text.length*6-1)*size/2);
    for(const side of [-1,1])glint(320+side*(half+24),y+3*size,6);
    for(let i=0;i<text.length;i++){
      const rows=letters[text[i]];
      if(!rows)continue;
      for(let j=0;j<7;j++)for(let k=0;k<5;k++)if(rows[j]&(16>>k)){
        const x=320-half+(6*i+k)*size;
        R(x,y+j*size+4,size,size,'#9d425c');
        R(x,y+j*size,size,size,j<2?cream:j<5?gold:'#ffa95b');
      }
    }
  }
  function caption(text,x,y,size,color,align='center'){
    c.font='900 '+size+'px "Segoe UI",sans-serif';
    c.textAlign=align;c.textBaseline='middle';
    c.fillStyle=ink;c.fillText(text,x,y+3);
    c.fillStyle=color;c.fillText(text,x,y);
  }
  function credits(t,map){
    const age=t-feastEnd,last=t>=thanksAt,u=last?t-thanksAt:age;
    c.save();
    skyline(map,map.width-640,0,t);
    R(0,0,640,360,'#130f2ad9');
    for(let i=0;i<76;i++){
      const x=(53+i*173)%640,y=(13+i*i*11)%296;
      if(x>116&&x<524)continue;
      if(Math.sin(age*3+i*19)>.93)glint(x,y,3);
      else R(x,y,2,2,i%3?'#998ec2':cream);
    }
    // Both pages share a rooftop. The cast meets in the middle for the bow.
    R(0,319,640,41,ink);R(0,319,640,3,'#ffa986');R(0,322,640,5,'#875072');
    const walk=ease(age/4.6),x=48+walk*181;
    const bow=Math.sin(Math.PI*clamp((u-1.37)/.87,0,1))**2;
    knight({x,y:319,vx:age<4.45?62:0,face:1,floor:{x:0,w:640},bow:last?bow:0},age);
    for(let i=0;i<3;i++){
      const hop=(age-i*.14)*2.4,phase=hop-Math.floor(hop);
      const h=last?0:4*phase*(1-phase)*14*(1-ease((age-4)/.5));
      const px=533+35*i-185*walk,land=u-1.43-i*.14;
      const jump=last&&land>0&&land<.5?360*land*(.5-land):0;
      peach({id:i,x:px,prevX:px,y:319-h-jump,dir:-1,recoil:0,wind:0,
        squish:last&&land>=.5?Math.max(0,.26-(land-.5)):0},age);
    }
    if(last&&u>1.24){
      c.save();c.translate(286,290-15*ease((u-1.24)/.37));c.scale(2,2);
      sprite([' xx  xx ','xppxxrrx','xwprrrrx','xprrrrbx',' xrrrbx','  xrbx','   xx'],-4,-4);
      c.restore();
    }
    const fade=ease(u/.25)*ease(((last?duration:thanksAt)-t)/.28);
    c.globalAlpha=fade;
    marquee(last?'SPECIAL THANKS':'CREDITS',last?46:32,last?5:4);
    if(last){
      caption(thanks[0],320,134,46,ivory);
      caption('&',320,178,23,gold);
      caption(thanks[1],320,219,46,pink);
    }else{
      for(let i=0;i<roles.length;i++){
        const reveal=ease((u-.12-i*.18)/.25),y=102+i*41+(1-reveal)*8;
        c.globalAlpha=fade*reveal;
        caption(roles[i],318,y,21,'#e1d9ed','right');
        R(338,y-2,4,4,gold);
        caption(author,362,y,26,pink,'left');
      }
    }
    c.globalAlpha=1-ease(age/.24)*ease((duration-t)/.25);R(0,0,640,360,ink);
    c.restore();
  }
  function draw(t,map){
    if(t>=feastEnd)return credits(t,map);
    skyline(map,map.width-640,0,t);
    c.save();c.scale(2,2);
    if(t<3.26)chop(t);else dinner(t);
    if(t>2.55&&t<4){
      for(let i=0;i<80;i++){
        const w=Math.sin(i*.7)*13+9*Math.sin(i*.22);
        const top=Math.round(194-245*ease((t-2.55)/.64)+w);
        const bot=Math.round(202-255*ease((t-3.28)/.67)+w-24);
        const hi=t<3.26?top:-44,lo=t<3.26?194:bot+24;
        R(i*4,hi,4,lo-hi,pink);R(i*4,hi,4,5,cream);R(i*4,lo-10,4,10,syrup);
      }
    }
    R(0,0,320,11,ink);R(0,155,320,25,ink);
    c.font='bold 10px Consolas, monospace';c.textAlign='center';c.fillStyle=cream;
    c.fillText(t<3.26?'MIDNIGHT AT THE SUMMIT':t<6.08?'THE ALL-PEACH FEAST':'BURP!   +1 PEACH',160,171);
    c.restore();
    if(t>feastEnd-.22){c.save();c.globalAlpha=ease((t-feastEnd+.22)/.22);R(0,0,640,360,ink);c.restore();}
  }
  return {draw,soundAt,duration,feastEnd,thanksAt,part,labels};
})();
