'use strict';
// The guide draws its own actors. It never advances a live projectile,
// checkpoint, practice slot, ghost or run clock.
const Entrance=(()=>{
  const cyan='#61f6e0',violet='#d69aff',hot='#ff8277',white='#fff5df';
  const guides=[
    {tone:'#ffac69',sky:['#58233f','#ef6858'],length:7.5,starts:[0,2,3.5,5.8],rows:[
      ['Twin shots','Face the red pits. Tap J once per shot.',hot],
      ['Ground slam','Jump on impact, even on the high ledges.',gold],
      ['Launch  /  Aftershock','Stunned? Jump as the stars fade.',cyan],
      ['Half HP  /  Double beat','Jump twice. Land between the two slams.',hot]
    ]},
    {tone:'#63e8ff',sky:['#16366c','#168d9d'],length:7.6,starts:[0,1.9,3.5,4.8],rows:[
      ['Fan shot','Tap J to send red pits back at the pirate.',hot],
      ['High tide','Waves hit both levels. Jump or dash with K.',cyan],
      ['Surf dash','He brakes near you. Strike after he lands.',gold],
      ['Half HP  /  Undertow','Only gold returns. Ledges stay clear.',gold]
    ]},
    {tone:'#cc9bff',sky:['#372067','#9d46a1'],length:11,starts:[0,1.15,2.92,4.57,7.6],rows:[
      ['Mirror shield','The ring blocks your sword. Use a parry.',violet],
      ['Red pit  /  Incoming','Face the pit. Tap J just before it hits.',hot],
      ['Cyan pit  /  Your return','Safe for you. The ring fires it back in violet.',cyan],
      ['Violet counter  /  Incoming','Parry again with J to break the ring. Slash!',violet],
      ['Crosscut  /  Lunge','Jump the red lane. Step out of the pink X.',hot]
    ]},
    {tone:'#ffcf54',sky:['#43224c','#e78034'],length:10.65,starts:[0,1.95,3.53,5.07,8.2],rows:[
      ['Sprout','Stand on the bud as it opens to stop a summon.',cyan],
      ['Royal guard','Up to three shooters. Each takes two hits.',hot],
      ['Half HP  /  Takeoff','The king flies. Your sword cannot hurt him.',gold],
      ['Return pits only','Face him. Tap J to send shots back up.',cyan],
      ['Sunfall','Leave the gold. It burns small peaches too.',gold]
    ]}
  ];
  const ids=['I','II','III','IV'],regions=['Skyway','Cannery','Crossroads','Summit'];
  const seen=new Set(),storage='peach.intro.v2.';
  for(let i=0;i<4;i++)try{if(localStorage.getItem(storage+i)==='seen')seen.add(i);}catch{}
  let rank=0,age=0,paused=false,back='',automatic=false,reduce=false;
  const blend=(x,y,u)=>x+(y-x)*clamp(u,0,1);
  function title(s,x,y,size,col=white,bold=700,align='left',mono=false){
    c.fillStyle=col;c.textAlign=align;c.textBaseline='alphabetic';
    c.font=bold+' '+size+'px '+(mono?'Consolas,monospace':'"Segoe UI",Arial,sans-serif');
    c.fillText(s,x,y);
  }
  function actor(i,x,y){
    const hp=fights.roster[i].hp;
    return {boss:true,id:i+2,x,prevX:x,y,h:48,w:32,dir:-1,gate:{rank:i,x:252},f:{x:10,y:289},
      hp,max:hp,flash:0,recoil:0,shove:0,wind:0,squish:0,skill:'',mirror:0};
  }
  function pit(x,y,vx,type=0,vy=0){
    projectile({x,y,life:2,vx,vy,back:type===1,riposte:type===2},age);
  }
  // Each portrait enters on a different beat, then settles above the example.
  function portrait(i,t,zoom){
    const g=guides[i],entry=ease(t/.48);
    c.save();
    const x=135,y=100;
    const bg=c.createLinearGradient(0,0,0,200);
    bg.addColorStop(0,g.sky[0]);bg.addColorStop(1,g.sky[1]);
    R(-380,-170,1080,600,bg);
    c.save();c.translate(x,y);c.rotate(t*.055);
    for(let j=0;j<18;j++){
      c.rotate(Math.PI/9);poly([[25,-2],[380,-32],[380,11]],'#ffedb512');
    }
    c.restore();
    disk(x,y,86,'#fff2c025');disk(x,y,78,g.tone);disk(x,y,75,'#fff7dc');
    for(let n=0;n<28;n++){
      const u=(n*.413+t*(.19+n%5*.027))%1;
      R(324-u*434,5+n*7,12+n%4*9,1,n%2?'#fff4e065':'#240f422a');
    }
    for(let n=0;n<3;n++)for(let j=-1;j<19;j++){
      const dx=j*18,base=174+n*14-Math.round(26*Math.sin(j*8+n)**2);
      R(dx,base,19,110,['#35204455','#301c495e','#160e3469'][n]);
    }
    const e=actor(i,0,0);
    e.dir=1;
    const sway=Math.sin(t*3);
    let scale=[2.55,2.8,2.56,1.92][i],u=x,v=161;
    if(i===0){
      v-=185*(1-entry);
      e.squish=t>.48?Math.max(0,.26-(t-.48)):0;
      e.skill='beat';e.span=1;e.timer=.52+.46*Math.sin(t*7);
    }else if(i===1){
      u-=260*(1-entry);v+=sway*4;
      for(let n=0;n<6;n++){
        const a=(n/6+t*.42)%1;
        waveArt({x:273-310*a,y:186+7*Math.sin(a*16),vx:1},t);
      }
    }else if(i===2){
      u-=245*(1-entry);u-=11;v+=2*sway;
      e.mirror=true;
      c.save();c.translate(u,v);c.scale(scale*.91,scale*.91);
      arenaFx({guard:e,p:{}},t*.42);c.restore();
    }else{
      v=146+8*sway+150*(1-entry);e.enraged=true;
    }
    c.save();c.translate(u,v);c.scale(scale,scale);
    if(i===2)c.rotate(-.12*(1-entry));
    peach(e,t);c.restore();
    if(zoom<.02){
      for(let j=0;j<8;j++){
        const a=j*2.4+t*.4,b=3+Math.round(Math.sin(a*4));
        const dx=x+112*Math.cos(a),dy=y+78*Math.sin(a);
        R(dx-b,dy,2*b+1,1,white);R(dx,dy-b,1,b*2+1,white);
      }
    }
    c.restore();
  }
  function pressCue(text,x,y,col){
    const w=text.length*6.4+12;
    R(x-w/2-1,y-12,w+2,17,ink);R(x-w/2,y-11,w,15,col);
    title(text,x,y,10,ink,900,'center',true);
  }
  // Return the index of the instruction being demonstrated.
  function example(i,t){
    const floor=289,e=actor(i,210,floor),p={x:58,y:floor,face:1,vx:0,vy:0,
      floor:e.f,attack:0,cool:0,squash:0,dash:0,ready:true};
    let row=0,button='',cue='',shot=null,wave=null,helper=null,stun=false;
    const jump=(start,duration,h)=>{
      const u=clamp((t-start)/duration,0,1);
      p.y-=4*h*u*(1-u);if(u>0&&u<1)p.floor=null;
    };
    const swing=start=>{if(t>=start&&t<start+.38)p.attack=.174*(1-(t-start)/.38);};
    const pass=(a,b,d)=>{
      if(t>=a&&t<b)shot=[blend(177,89,(t-a)/(b-a)),275,-1,0];
      if(t>=b&&t<d)shot=[blend(89,177,(t-b)/(d-b)),275,1,1];
      swing(b-.13);if(t>=b-.37&&t<b+.21)button='J';
    };
    if(i===0){
      row=t<2?0:t<3.5?1:t<5.8?2:3;
      if(!row){pass(0,.58,.98);pass(1,1.58,1.98);}
      else{
        const land=[0,3.02,3.86,t<6.63?6.45:7.27][row];
        const d=t-land;
        e.y-=31*Math.sin(clamp((d+.62)/.62,0,1)*Math.PI);
        if(d>=0&&d<.25)e.squish=.26-d;
        if(d<0){e.skill='beat';e.span=.8;e.timer=-d;}
        if(row===2){
          if(d>=0){
            p.x+=63*ease(d/.66);jump(3.86,.58,27);
            if(d<.66)p.stun=1;
            e.markX=121;e.skill='echo';e.timer=Math.max(0,1.23-d);e.span=1.23;
            jump(4.76,.75,34);
            if(d>.68&&d<1.23)button='JUMP';
            if(d>1.23&&d<1.39)R(53,floor-3,136,4,gold);
          }
        }else{
          jump(land-.34,.66,32);
          if(d>-.48&&d<.02)button='JUMP';
        }
        if(d>=0&&d<.21)R(15,floor-2,235,3,gold);
      }
    }else if(i===1){
      row=t<1.9?0:t<3.5?1:t<4.8?2:3;
      if(!row){
        pass(.12,1.04,1.78);
        if(t>=.12&&t<1.04)for(const s of [-1,1])pit(blend(177,89,(t-.12)/.92),275+s*(t-.12)*30,-1);
      }else if(row===1){
        wave={x:blend(202,12,(t-1.9)/1.6),vx:-1,y:floor};
        R(14,256,110,4,ink);R(14,256,110,2,cyan);
        p.y=256;
        const crest=fights.ledgeWave({x:14,y:256,w:110},-1,1,e);
        crest.x=blend(crest.x,crest.left+fights.crestRadius,(t-1.9)/1.6);
        waveArt(crest,age);
        jump(2.46,.92,29);if(t>2.3&&t<2.99)button='JUMP';
      }else if(row===2){
        const u=clamp((t-3.5)/.86,0,1);
        e.x=blend(217,150,ease(u));e.y-=14*Math.sin(Math.PI*u);
        p.x=blend(46,93,ease((t-4.27)/.34));
        swing(4.49);cue=u<1?'SURF':'OPEN';
        if(u===1)button='J';
      }else{
        e.x=110;p.x=61;
        const u=t-4.8,edge=.6,back=edge+fights.turnTime;
        wave={x:u<edge?blend(110,16,u/edge):16+Math.max(0,u-back)*94/edge*fights.returnSpeed,
          vx:u<edge?-1:1,y:floor,echo:u<edge,pause:u<edge?0:Math.max(0,back-u),returning:u>=back};
        jump(4.83,.65,35);jump(5.88,.76,35);cue=u<edge?'OUT':u<back?'PAUSE':'SLOW RETURN';
      }
    }else if(i===2){
      row=t<1.15?0:t<2.92?1:t<4.57?2:t<7.6?3:4;
      e.mirror=t<6.66;
      if(t<1.15){
        p.x+=89*Math.sin(Math.PI*t/1.15)**2;swing(.41);
        if(t>.49)cue='BLOCKED';
        if(t>.5&&t<.76){
          for(let k=0;k<7;k++){
            const a=2+k*.46,d=(t-.5)*104;
            line(171+Math.cos(a)*d,265+Math.sin(a)*d,171+Math.cos(a)*(d+6),265+Math.sin(a)*(d+6),white,2);
          }
        }
      }
      else if(t<2.92)shot=[blend(177,88,(t-1.15)/1.77),275,-1,0];
      else if(t<4.05)shot=[blend(88,178,(t-2.92)/1.13),275,1,1];
      else if(t<4.57){e.caught=(4.57-t)*.84;e.hand=-1;e.aimX=p.x;e.aimY=275;}
      else if(t<5.82)shot=[blend(178,88,(t-4.57)/1.25),275,-1,2];
      else if(t<6.66)shot=[blend(88,178,(t-5.82)/.84),275,1,1];
      else if(t<7.6){
        p.x=blend(58,147,ease((t-6.66)/.48));stun=true;cue='OPEN';
        swing(7.08);e.flash=t>7.2?.22:0;
      }else if(t<8.8){
        e.mirror=false;e.skill='lane';e.timer=8.8-t;e.span=1.2;e.from=210;e.to=43;
        e.x=blend(210,43,ease((t-8.1)/.65));jump(7.99,.8,40);
        if(t<8.42)button='JUMP';
      }else{
        e.x=43;e.dir=1;p.face=-1;p.x=96+82*ease((t-9.25)/.84);
        e.markX=96;e.markY=276;
        if(t<10.45){
          e.skill=t<10.25?'cross':'cut';e.span=1.45;e.timer=Math.max(0,10.25-t);
          if(t>9&&t<10.07)button='D';
        }
      }
      for(const beat of [2.92,5.82]){
        swing(beat-.13);
        if(t>beat-.48&&t<beat+.16)button='J';
      }
    }else{
      row=t<1.95?0:t<3.53?1:t<5.07?2:t<8.2?3:4;
      if(!row){
        p.x=blend(58,116,ease((t-.22)/1.04));
        if(t<1.37)sproutingPeach({x:116,y:floor,sprout:.85*(1-t/1.37)},age);
        else cue='STOPPED';
      }else if(row===1){
        helper={...actor(i,130,floor),boss:false,summoned:true,hp:t<2.86?2:1,max:2,dir:-1};
        p.x=86;swing(2.68);swing(3.24);
      }else{
        e.enraged=true;e.y-=39*ease((t-3.53)/1.08);p.x=52;
        if(row===3){
          const u=t<6.8?(t-5.07)/1.73:(8.01-t)/1.21;
          if(u>=0)shot=[blend(82,188,u),blend(266,232,u),t<6.8?-1:1,t<6.8?0:1,t<6.8?.32:-.32];
          swing(6.64);if(t>6.29&&t<6.98)button='J';
          e.flash=t>=8.01?.22:0;
        }else if(row===4){
          p.x=85+79*ease((t-8.57)/.77);
          e.markX=85;e.second=0;
          if(t<10.05){
            e.skill=t<9.8?'sun':'blaze';e.span=1.6;e.timer=Math.max(0,9.8-t);
            if(t<9.8)helper={...actor(i,128-43*ease((t-8.2)/1.53),floor),boss:false,summoned:true,hp:2,max:2};
            if(t>8.37&&t<9.38)button='D';
          }else cue='TOASTED';
        }
      }
    }
    arenaFx({guard:e,p},age);
    c.save();c.translate(e.x,e.y);c.scale(.74,.74);peach({...e,x:0,y:0,prevX:0},age);c.restore();
    if(helper)peach(helper,age);
    if(e.caught)counterCue(e);
    if(wave)waveArt(wave,age);
    if(stun)stars(e.x,e.y-49,age);
    knight(p,age);
    if(shot)pit(...shot);
    if(button)pressCue(button,p.x,Math.max(220,p.y-45),gold);
    if(cue)title(cue,131,222,9.5,guides[i].tone,900,'center',true);
    return row;
  }
  function render(){
    const g=guides[rank],info=fights.roster[rank],h=$('bossFilm').getContext('2d');
    const keep=c;c=h;c.save();c.setTransform(2,0,0,2,0,0);
    const z=1-ease((age-.59)/.51),t=Math.max(0,age-1.14)%g.length;
    try{
      R(0,0,640,360,'#19182d');
      $('guideMoves').hidden=z>0;
      if(z<1){
        c.save();
        c.beginPath();c.moveTo(0,0);c.lineTo(289,0);c.lineTo(262,196);c.lineTo(0,196);c.clip();
        portrait(rank,age,0);
        c.restore();
        line(287,0,260,196,g.tone,2);
        R(0,197,261,106,'#24223e');R(0,289,261,14,'#101127');R(0,290,261,2,'#8f839f');
        c.save();c.beginPath();c.rect(0,197,261,106);c.clip();
        const active=example(rank,t);
        c.restore();
        R(0,302,261*t/g.length,2,g.tone);
        title('BOSS '+ids[rank]+'   /   '+regions[rank].toUpperCase(),303,28,11,g.tone,900,'left',true);
        title(info.hp+' HP',618,28,12,white,900,'right',true);
        c.save();c.translate(301,66);c.transform(1,0,-.12,1,0,0);
        title(info.title.toUpperCase(),0,0,34,white,1000);c.restore();
        for(const [j,[name,desc,col]] of g.rows.entries()){
          const compact=g.rows.length>4,y=81+(compact?43:54)*j,on=j===active,h=compact?41:49;
          if(on){R(290,y,334,h,col+'19');R(290,y,3,h,col);}
          else R(300,y,320,1,'#3d3853');
          const x=310;
          c.save();if(compact)c.translate(0,-4);
          if(rank===2&&j===0){
            for(let k=0;k<8;k++){
              const a=k*Math.PI/4;
              line(x+9*Math.cos(a),y+24+9*Math.sin(a),x+9*Math.cos(a+.66),y+24+9*Math.sin(a+.66),violet,2);
            }
          }else if(rank===2&&j===4){
            for(const d of [-1,1])line(x-d*7,y+15,x+d*7,y+32,hot,3);
          }else if(rank===2)pit(x,y+24,j===2?1:-1,j===2?1:j===3?2:0);
          else title('0'+(j+1),x,y+28,12,col,900,'center',true);
          title(name,330,y+19,13,col,800);
          title(desc,330,y+37,11.6,on?white:'#dcd7eb',600);c.restore();
        }
      }
      if(z>0){
        c.save();c.globalAlpha=Math.min(1,z*2.7);
        c.translate(135+180*z,100+61*z);c.scale(1+z*.61,1+z*.61);c.translate(-135,-100);
        portrait(rank,age,z);c.restore();
        c.save();c.globalAlpha=z;
        poly([[0,232],[640,208],[640,306],[0,306]],'#141228f0');
        title('BOSS '+ids[rank],320,248,13,g.tone,900,'center',true);
        title(info.title.toUpperCase(),320,289,38,white,1000,'center');c.restore();
      }
      R(0,304,640,56,'#121226');
    }finally{c.restore();c=keep;}
  }
  function focusRank(){
    return world.guard?.gate.rank??world.squads.find(e=>e.hp&&e.gate.x>world.p.x)?.gate.rank??3;
  }
  function choose(i){
    rank=(i+4)%4;age=reduce?1.14:0;paused=reduce;
    const g=guides[rank];
    $('entrance').style.setProperty('--accent',g.tone);
    $('bossFilm').ariaLabel='Boss '+ids[rank]+' '+fights.roster[rank].title+'. '+g.rows.map(a=>a[0]+'. '+a[1]).join(' ');
    for(const [j,b] of [...$('guidePages').children].entries()){
      b.setAttribute('aria-pressed',String(j===rank));

    }
    $('guideMoves').style.gridTemplateRows='repeat('+g.rows.length+',1fr)';
    $('replayHint').textContent='Click a move or press 1–'+g.rows.length;
    for(const [j,button] of [...$('guideMoves').children].entries()){
      button.hidden=!g.rows[j];button.ariaLabel=g.rows[j]?'Replay '+g.rows[j][0]:'';
    }
    $('demoPlay').textContent=paused?'Play demo':'Pause demo';
    render();
    const root=[147,196,247,294][rank];
    beep(root*.5,root,.24,'triangle',.12);beep(root,root*1.5,.23,'triangle',.09,.18);
    beep(root*2,root*2,.31,'triangle',.09,.39);
  }
  function open(auto=false,target=focusRank()){
    if(won||world.finished||!['','pause','select'].includes(mode))return;
    automatic=auto;back=mode;mode='entrance';press.clear();
    $('modal').hidden=true;$('frame').classList.add('introducing');
    $('entrance').hidden=false;$('guidePages').hidden=auto;$('guideHint').hidden=!auto;
    $('demoExit').textContent=auto?'Fight  ·  Enter':'Back  ·  Esc';
    document.querySelector('header').inert=true;$('touch').inert=true;
    reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    choose(target);syncMusic();
  }
  function check(){
    if(mode||won||world.flying||world.dead||world.finished)return;
    const flag=world.map.flags[world.flag];
    if(!flag.arena)return;
    const e=world.squads.find(b=>b.checkpoint===world.flag);
    if(!e?.hp||seen.has(e.gate.rank))return;
    if(world.p.floor===flag.f||world.guard===e||world.p.floor===e.f)open(true,e.gate.rank);
  }
  function close(){
    if(automatic){
      seen.add(rank);
      try{localStorage.setItem(storage+rank,'seen');}catch{}
    }
    $('entrance').hidden=true;$('frame').classList.remove('introducing');
    document.querySelector('header').inert=false;$('touch').inert=false;
    mode='';press.clear();draw();if(back)dialog(back);syncMusic();
  }
  function toggle(){
    if(age<1.14)age=1.14;
    paused=!paused;$('demoPlay').textContent=paused?'Play demo':'Pause demo';
    render();
  }
  function replay(index){
    if(!guides[rank].rows[index])return;
    age=1.14+guides[rank].starts[index]+.001;
    paused=false;$('demoPlay').textContent='Pause demo';
    render();
  }
  function key(code){
    if(/^Digit[1-5]$/.test(code))return replay(+code.slice(-1)-1);
    if(['Enter','Escape','KeyB'].includes(code))close();
    else if(code==='Space')toggle();
    else if(!automatic&&['ArrowRight','ArrowLeft'].includes(code))choose(rank+(code==='ArrowRight'?1:-1));
  }
  function init(){
    for(const [i,id] of ids.entries()){
      const el=document.createElement('button');el.textContent=id;
      el.ariaLabel='Boss '+id+' · '+fights.roster[i].title;
      el.onclick=()=>choose(i);$('guidePages').append(el);
    }
    for(let i=0;i<5;i++){
      const move=document.createElement('button');
      move.onclick=()=>replay(i);$('guideMoves').append(move);
    }
    $('demoExit').onclick=close;$('demoPlay').onclick=toggle;
  }
  function step(){if(!paused)age+=stepTime;}
  return {init,step,check,open,render,key};
})();
