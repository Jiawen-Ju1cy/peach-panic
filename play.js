'use strict';
const $=id=>document.getElementById(id);
const storageKey='goose.compact.v1';
let sound=true,music=true,record=null,furthest=0,hardcore=false,normalSave=null;
const stats=[{time:null,far:0},{time:null,far:0}];
try{
  sound=localStorage.gooseMute!=='yes';
  music=localStorage.gooseMusic!=='off';
  const data=JSON.parse(localStorage.getItem(storageKey)||'{}');
  hardcore=data.hardcore===true;
  for(const i of [0,1]){
    const best=data.stats?.[i];
    if(best?.time>0&&Number.isFinite(best.time))stats[i].time=best.time;
    if(best?.far>0&&Number.isFinite(best.far))stats[i].far=best.far;
  }
  const cp=data.normalSave;
  if(cp&&[cp.flag,cp.deaths,cp.kills].every(v=>Number.isSafeInteger(v)&&v>=0)
    &&Number.isFinite(cp.total)&&cp.total>=0)normalSave=cp;
}catch{}
function save(){
  stats[+hardcore]={time:record,far:furthest};
  try{
    localStorage.gooseMute=sound?'no':'yes';
    localStorage.gooseMusic=music?'on':'off';
    localStorage.setItem(storageKey,JSON.stringify({hardcore,stats,normalSave}));
    return true;
  }catch{return false;}
}
function rememberFlag(){
  if(!hardcore&&!world.assisted&&!world.finished&&world.flag>0)normalSave=world.checkpoint();
}
let cameraX=0,cameraY=0,snapCamera=true;
let audio,score;
function syncMusic(){
  if(!score)return;
  const stop=!music||mode||document.hidden||!document.hasFocus()||world.finished;
  const scene=!world.flying&&world.guard?'boss':'city';
  score.set(stop?null:scene,!!world.dead);
}
function unlockAudio(){
  if(!sound&&!music)return;
  try{
    audio??=new AudioContext();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
    score??=PeachMusic.player(audio);
  }catch{}
}
function toggleMusic(change=true){
  if(change){music=!music;unlockAudio();save();}
  const btn=$('music');
  btn.title=(music?'Mute music':'Play music')+' (N)';
  btn.ariaLabel=btn.title;
  btn.setAttribute('aria-pressed',String(music));
  $('musicOff').setAttribute('d',music?'':'M2 2l16 16');
  syncMusic();
}
function beep(start,end,seconds,kind='square',vol=.035,delay=0){
  if(!sound||!audio)return;
  const now=audio.currentTime+delay,osc=audio.createOscillator(),gain=audio.createGain();
  osc.type=kind;osc.frequency.setValueAtTime(start,now);osc.frequency.exponentialRampToValueAtTime(end,now+seconds);
  gain.gain.setValueAtTime(vol,now);gain.gain.exponentialRampToValueAtTime(.0001,now+seconds);
  osc.connect(gain).connect(audio.destination);osc.start(now);osc.stop(now+seconds);
}
let world,mode='',shake=0,clock=0,toast=0,won=0;
let particles=[],trails=[];
let unlocked=false,logoTaps=0,firstTap=0;
function saveDistance(){
  if(!world.assisted){rememberFlag();furthest=Math.max(furthest,world.high);save();}
}
function toggleFlight(){
  if(!unlocked||world.dead||world.finished||(mode&&mode!=='pause'))return;
  if(mode==='pause')closeMenu();
  saveDistance();
  world.toggleFlight();syncFlight();
  resetKeys();trails=[];particles=[];shake=toast=0;
  if(!world.flying)message('Flight off  ·  Practice run',1);
  draw();
}
function syncFlight(){
  const flying=world.flying;
  $('flight').hidden=!unlocked;
  $('flight').setAttribute('aria-pressed',String(flying));
  $('flight').textContent=flying?'FLY · O':world.assisted?'PRACTICE · O':'DEV · O';
  for(const [code,label] of [['KeyJ',flying?'Down':'Slash'],['KeyK',flying?'Fast':'Dash'],['Space',flying?'Up':'Jump']]){
    document.querySelector('[data-key="'+code+'"]').textContent=label;
  }
}
$('flight').onclick=toggleFlight;
$('logo').addEventListener('click',()=>{
  if(unlocked||world.dead||world.finished||(mode&&mode!=='pause'))return;
  const now=performance.now();
  if(!logoTaps||now-firstTap>3000){firstTap=now;logoTaps=0;}
  if(++logoTaps===5){logoTaps=0;dialog('access');}
});
const down=new Set(),press=new Set();
const pad=i=>String(i).padStart(2,'0');
const fmt=t=>pad(Math.floor(t/60))+':'+pad(Math.floor(t)%60)+'.'+pad(Math.floor(t*100)%100);
function puff(x,y,count,colors,speed){
  for(let j=0;j<count;j++){
    const vx=(Math.random()-.5)*speed;
    particles.push({x,y,vx,vy:Math.random()*-speed*.74,life:Math.random()*.33+.13,size:2+Math.floor(Math.random()*3),color:colors[j%colors.length]});
  }
}
function message(line,secs=1.45){$('toast').hidden=false;$('toast').textContent=line;toast=secs;}
function effects(name,x,y,line){
  switch(name){
    case 'jump':
      beep(150,66,.085,'triangle',.10);beep(932,740,.14,'sine',.034,.035);
      puff(x,y,5,[ivory,'#ffc782'],65);break;
    case 'land':beep(132,64,.08,'triangle');puff(x,y,5,[ivory],48);break;
    case 'dash':beep(700,100,.16,'sawtooth');puff(x,y-10,11,['#86ffee',ivory],125);break;
    case 'swing':beep(183,52,.15,'sawtooth',.034);beep(84,45,.17,'triangle',.10,.06);break;
    case 'bounce':
      beep(130,1070,.26,'triangle',.22);
      beep(310,870,.18,'square',.035,.05);
      shake=2;puff(x,y,12,['#ff91af',ivory,'#ffbc79'],156);break;
    case 'bonk':case 'ko':
      shake=3;beep(880,420,.11);beep(1280,1080,.17,'triangle',.12,.065);
      puff(x,y,19,[gold,ivory,red],213);
      if(line)message(line,.68);break;
    case 'pit':beep(750,245,.105,'triangle');puff(x,y,5,['#ff8996',ivory,'#ffcc73'],67);break;
    case 'death':
      shake=5;message(line+' · '+percent(),1.55);
      saveDistance();
      beep(305,189,.143,'sawtooth',.055);beep(227,87,.22,'sawtooth',.055,.12);
      puff(x,y,28,[ivory,ivory,red,gold],290);break;
    case 'spawn':if(world)syncFlight();snapCamera=true;trails=[];particles=[];resetKeys();break;
    case 'marker':
      Ranks.flag(world);
      if(!world.assisted){
        rememberFlag();
        furthest=Math.max(furthest,world.high);
        const stored=save();
        const label=hardcore?'Flag':stored?'Checkpoint saved':'Checkpoint · this session';
        message(label+'  '+(world.flag+1)+' / '+world.map.flags.length,1.35);
      }
      beep(784,914,.13,'triangle');puff(x,y-5,8,[gold],97);break;
    case 'win':
      if(!world.assisted){
        if(!hardcore)normalSave=null;
        record=Math.min(record||Infinity,world.total);
        furthest=world.map.width;save();
      }
      Ranks.finish(world);beginFeast();
      [523,659,784,1047].forEach((n,j)=>beep(n,n,.25,'square',.04,j*.085));puff(x,y,44,[gold,'#66ffbd',ivory],221);break;
  }
}
function resetKeys(){down.clear();press.clear();}
function start(){
  record=stats[+hardcore].time;furthest=stats[+hardcore].far;
  world=new Game(effects,hardcore);
  if(!hardcore&&normalSave&&normalSave.flag<world.map.flags.length)world.restore(normalSave);
  $('modeName').textContent=hardcore?'Hardcore':'Normal';
  $('difficulty').classList.toggle('hard',hardcore);
  $('hearts').classList.toggle('normal',!hardcore);
  $('hearts').ariaLabel=hardcore?'One hit ends the run':'Current checkpoint';
  won=shake=toast=0;
  closeMenu();syncFlight();draw();
  if(!world.flag&&Ranks.notice())message(Ranks.notice(),5);
  if(world.flag)message('Resumed at checkpoint '+(world.flag+1),1.55);
}
function changeMode(next){
  if(next===hardcore){resume();return;}
  saveDistance();hardcore=next;
  start();save();
}
function restartRun(){
  saveDistance();
  if(!hardcore)normalSave=null;
  save();start();
}
function closeMenu(){
  mode='';$('modal').hidden=true;
  $('toggle').setAttribute('d','M3 2h5v16H3zM12 2h5v16h-5z');
  $('pause').ariaLabel='Pause';resetKeys();
}
function atlas(card){
  const canvas=document.createElement('canvas');canvas.width=1140;canvas.height=288;
  card.append(canvas);
  const brush=canvas.getContext('2d'),map=world.map;
  const X=x=>30+x/map.width*1080,Y=y=>134+y*.069;
  for(const [i,z] of map.zones.entries()){
    const start=X(z.x),end=X(map.zones[i+1]?.x??map.width);
    brush.fillStyle=palettes[i][2]+'24';brush.fillRect(start,18,end-start-2,202);
    brush.textAlign='center';brush.font='bold 17px Arial,sans-serif';
    brush.fillStyle=world.zone===i?gold:ivory;
    brush.fillText(z.name,(start+end)/2,50,end-start-8);
  }
  brush.strokeStyle='#a99bc6';brush.lineWidth=3;brush.beginPath();
  for(const f of map.path)brush.lineTo(X(f.x),Y(f.home));
  brush.stroke();
  for(const {f} of map.springs){
    const x=X(f.x+f.w),y=Y(f.y);
    brush.fillStyle='#56fbd8';brush.beginPath();
    brush.moveTo(x-5,y-9);brush.lineTo(x,y-17);brush.lineTo(x+5,y-9);brush.fill();
  }
  for(const [i,flag] of map.flags.entries()){
    brush.fillStyle=i<=world.flag?'#78ffce':'#ddd8ee';
    brush.fillRect(X(flag.x)-3,Y(flag.y)-5,6,10);
  }
  for(const e of world.squads){
    const x=X(e.gate.x),y=Y(e.f.y);
    brush.fillStyle=e.hp?'#ff7372':'#7bffd2';
    brush.fillRect(x-6,y-7,12,14);
    brush.fillText(e.gate.name,clamp(x,64,1066),254);
  }
  const x=X(world.p.x),y=Y(world.p.y);
  brush.fillStyle=gold;brush.beginPath();brush.arc(x,y,9,0,Math.PI*2);brush.fill();
  const below=y<94;
  brush.fillRect(x-1,y+(below?4:-24),3,20);brush.fillText('YOU',x,y+(below?45:-30));
}
function dialog(type){
  mode=type;resetKeys();syncMusic();
  const card=$('card'),map=world.map;
  $('modal').hidden=false;card.className=type==='select'?'atlas':'';
  $('toggle').setAttribute('d','M4 2l13 8-13 8z');$('pause').ariaLabel='Resume';
  card.replaceChildren();
  function add(tag,msg){const el=document.createElement(tag);el.textContent=msg;card.append(el);return el;}
  function action(msg,fn,primary=false){
    const el=add('button',msg);el.onclick=fn;if(primary)el.className='main';
  }
  if(type==='scores'){
    Ranks.show(card,hardcore,resume);
  }else if(type==='access'){
    card.className='access';
    add('h2','Practice mode');
    const hint=add('p','Enter your access code.');
    hint.setAttribute('aria-live','polite');
    const pin=add('input','');
    pin.id='pin';pin.type='password';pin.inputMode='numeric';pin.maxLength=4;
    pin.autocomplete='off';pin.setAttribute('aria-label','Access code');
    async function submit(){
      // This local practice shortcut has no account or server privileges.
      if(!globalThis.crypto?.subtle){hint.textContent='Practice mode requires HTTPS or localhost.';return;}
      const input=pin.value;
      const result=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input));
      if(mode!=='access'||!pin.isConnected||pin.value!==input)return;
      const check=Array.from(new Uint8Array(result),b=>b.toString(16).padStart(2,'0')).join('');
      if(check!=='03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4'){
        hint.className='wrong';hint.textContent='Incorrect code. Try again.';
        pin.value='';pin.focus();return;
      }
      pin.value='';unlocked=true;closeMenu();card.replaceChildren();
      syncFlight();message('Developer mode  ·  Press O to fly',3);draw();
    }
    action('Unlock',submit,true);
    action('Cancel',closeMenu);
    pin.focus();
  }else if(type==='modes'){
    card.className='modes';
    add('h2','Select difficulty');
    add('p','One hit kills you in either mode. Each has a separate best time.');
    for(const hard of [false,true]){
      const current=hardcore===hard;
      const choice=add('button','');
      choice.className='choice '+(hard?'hard':'normal')+(current?' current':'');
      const title=document.createElement('strong'),best=document.createElement('span'),note=document.createElement('small');
      title.textContent=(hard?'Hardcore':'Normal')+(current?'  ✓':'');
      const time=stats[+hard].time;
      best.textContent=time?'BEST  '+fmt(time):'NO TIME YET';
      note.textContent=hard?'One life. Death sends you back to the pier.':
        'Respawn at flags. '+(normalSave?'Continue at flag '+(normalSave.flag+1)+'.':'Progress saves on this device.');
      choice.append(title,best,note);choice.onclick=()=>changeMode(hard);
    }
    if(hardcore&&world.moving&&!world.finished)add('p','Switching ends this Hardcore attempt.');
    action('Back',resume);
  }else if(type==='select'){
    add('h2','City map  /  '+map.zones[world.zone].name+'  '+percent());
    atlas(card);
    add('p','Flag '+(world.flag+1)+' / '+map.flags.length+'     •     Bosses '+world.squads.filter(e=>!e.hp).length+' / 4     •     Best distance '+percent(world.assisted?furthest:Math.max(world.high,furthest)));
    add('p','Cyan triangles mark peach jumps. '+map.zones[world.zone].hint);
    action('Back to game',resume,true);action('Restart run',()=>dialog('restart'));
  }else if(type==='restart'){
    add('h2','Restart the run?');
    add('p',hardcore?'Start again at the pier?':'This clears your saved checkpoint and sends you back to the pier.');
    action('Restart run',restartRun);action('Back to map',()=>dialog('select'),true);
  }else if(type==='pause'){
    add('h2','Paused');
    add('p',world.guard?'Parry peach pits to beat the boss. Leave room to swing or you’ll get bounced away.':map.zones[world.zone].hint);
    add('p','Land on top for height. Steer with A / D from the start of a bounce. Tap the opposite direction to brake or hold it to turn back. K or Shift dashes out.');
    action('Resume',closeMenu,true);action(hardcore?'Last flag (R) · Practice':'Last flag (R)',retry);
    action('City map',()=>dialog('select'));
  }else{
    add('h2','Run complete!');
    add('p','Time '+fmt(world.total)+'   •   Deaths '+world.deaths+'   •   KOs '+world.kills);
    add('p',world.assisted?'Practice run · No record saved':$('modeName').textContent+' best  '+fmt(record));
    action('Leaderboard (L)',()=>dialog('scores'));
    action('Replay feast',beginFeast);
    action('New run (Enter)',()=>start(),true);
    action('City map',()=>dialog('select'));
  }
}
function beginFeast(){
  closeMenu();won=Feast.duration;toast=0;
  $('frame').classList.add('cinema');
  $('skip').hidden=false;
  for(const id of ['difficulty','select','rank','pause'])$(id).disabled=true;
}
function endFeast(){
  won=0;$('frame').classList.remove('cinema');$('skip').hidden=true;
  for(const id of ['difficulty','select','rank','pause'])$(id).disabled=false;
  draw();dialog('win');
}
$('skip').onclick=endFeast;
$('rank').onclick=()=>mode==='scores'?resume():dialog('scores');
function retry(){
  saveDistance();
  world.rewind();won=shake=toast=0;closeMenu();
  message((world.assisted?'Practice · ':'')+'Back at flag '+(world.flag+1),1);
  draw();
}
function resume(){if(world.finished)dialog('win');else closeMenu();}
function toggleMenu(){if(!mode)dialog('pause');else if(mode!=='win')resume();}
function mute(change=true){
  if(change){sound=!sound;unlockAudio();save();beep(510,635,.125);}
  $('waves').setAttribute('d',sound?'M13 6q4 4 0 8M16 3q6 7 0 14':'M13 7l6 6m0-6-6 6');
  $('sound').setAttribute('aria-pressed',String(sound));
  $('sound').title=(sound?'Mute effects':'Unmute effects')+' (M)';$('sound').ariaLabel=$('sound').title;
}
async function full(){
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
  catch{message('Fullscreen unavailable in this window.');}
}
$('difficulty').onclick=()=>mode==='modes'?resume():dialog('modes');
$('select').onclick=()=>mode==='select'?resume():dialog('select');
$('music').onclick=()=>toggleMusic();
$('scene').addEventListener('pointerdown',unlockAudio);
$('sound').onclick=()=>mute();$('full').onclick=full;$('pause').onclick=toggleMenu;
document.addEventListener('click',ev=>ev.target.closest('button')?.blur());
const controls=['KeyL','KeyO','KeyS','ArrowDown','Tab','ArrowLeft','ArrowRight','KeyA','KeyD','Space','ArrowUp','KeyW','KeyJ','KeyK','ShiftLeft','ShiftRight','KeyR','Escape','KeyF','KeyM','KeyN','Enter','KeyP'];
function key(code){
  unlockAudio();
  if(won>0&&!['KeyM','KeyN','KeyF'].includes(code)){
    if(['Escape','Enter'].includes(code))endFeast();
    return;
  }
  if(code==='KeyL')return $('rank').click();
  if(code==='KeyO')return toggleFlight();
  if(code==='Tab')return $('select').click();
  if(code==='Escape'||code==='KeyP')return toggleMenu();
  if(code==='KeyM')return mute();
  if(code==='KeyN')return toggleMusic();
  if(code==='KeyF')return full();
  if(code==='KeyR'&&(!mode||mode==='pause'||mode==='select')&&!world.finished){retry();return;}
  if(mode) {
    if(code==='Enter'||(code==='Space'&&mode==='win'))$('card').querySelector('.main')?.click();
    return;
  }
  down.add(code);press.add(code);
}
window.addEventListener('keydown',e=>{
  if(mode==='scores'&&e.target.tagName==='INPUT'){
    if(e.code==='Escape'){e.preventDefault();resume();}
    return;
  }
  if(mode==='access'){
    if(e.code==='Escape'){e.preventDefault();closeMenu();}
    if((e.code==='Enter'||e.code==='NumpadEnter')&&document.activeElement===$('pin')){
      e.preventDefault();if(!e.repeat)$('card').querySelector('.main').click();
    }
    return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey||!controls.includes(e.code))return;
  if((e.code==='Enter'||e.code==='Space')&&document.activeElement.tagName==='BUTTON')return;
  e.preventDefault();if(!e.repeat)key(e.code);
});
window.addEventListener('keyup',e=>down.delete(e.code));
document.addEventListener('visibilitychange',syncMusic);
window.addEventListener('focus',syncMusic);
window.addEventListener('blur',()=>{score?.set(null);resetKeys();if(world.moving&&!mode&&!world.finished)dialog('pause');});
for(const btn of document.querySelectorAll('[data-key]')){
  btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);key(btn.dataset.key);};
  btn.onlostpointercapture=()=>down.delete(btn.dataset.key);
}
function tick(){
  if(mode)return;
  clock+=stepTime;
  if(won>0){
    const before=Feast.duration-won;
    won-=stepTime;Feast.soundAt(before,before+stepTime);
    if(won<1e-7)endFeast();
    return;
  }
  const has=(set,...keys)=>keys.some(k=>set.has(k));
  const k={x:+has(down,'KeyD','ArrowRight')-has(down,'KeyA','ArrowLeft'),
    jump:has(press,'Space','KeyW','ArrowUp'),hold:has(down,'Space','KeyW','ArrowUp'),
    hit:press.has('KeyJ'),dash:has(press,'KeyK','ShiftLeft','ShiftRight')};
  if(world.flying){
    k.y=+has(down,'KeyS','ArrowDown','KeyJ')-has(down,'KeyW','ArrowUp','Space');
    k.boost=has(down,'ShiftLeft','ShiftRight','KeyK');
  }
  press.clear();
  world.tick(k);
  if(!snapCamera){
    const left=clamp(world.p.x-(world.flying?320:216),0,world.map.width-640);
    const climbing=world.map.towers.some(t=>world.p.x>=t.x-42&&world.p.x<t.x+178&&world.p.y>t.top-15);
    const lifting=world.p.spring||currentRunway();
    const riseView=world.anchor-(lifting?261:climbing?246:227)+clamp((world.p.y-world.anchor)*(world.p.spring?.58:.34),-125,38);
    // Track long drops past the last takeoff point so lower roofs stay visible.
    const top=world.flying?world.p.y-190:Math.max(riseView,world.p.y-227);
    cameraX+=(left-cameraX)*.103;
    cameraY+=(top-cameraY)*(world.flying?.16:.077);
    if(!world.flying)cameraY=clamp(cameraY,world.p.y-268,world.bottom-360);
  }
  if((world.p.dash>0||world.p.spring)&&trails.length<6)trails.push({...world.p,life:.09});
  for(const a of trails)a.life-=stepTime;
  trails=trails.filter(a=>a.life>0);
  for(const a of particles){a.x+=a.vx*stepTime;a.y+=a.vy*stepTime;a.vy+=438*stepTime;a.life-=stepTime;}
  particles=particles.filter(a=>a.life>0);
  shake=Math.max(0,shake-37*stepTime);toast=Math.max(0,toast-stepTime);
}
function tag(el,x,y){el.style.left=x/6.4+'%';el.style.top=y/3.6+'%';}
function percent(x=world.p.x){
  return (100*clamp((x-57)/(world.map.width-115),0,1)).toFixed(1)+'%';
}
function currentRunway(){
  const p=world.p;
  return world.map.springs.find(a=>p.x>=a.f.x-48&&p.x<=a.f.x+a.f.w+8&&p.y<a.f.y+60&&Math.abs(world.anchor-a.f.y)<90);
}
function coaching(){
  const el=$('coach'),pad=currentRunway(),p=world.p;
  if(world.flying){
    el.hidden=false;el.classList.remove('ready');
    const line='WASD / Arrows   ·   Shift to boost   ·   O to land   |   X '+Math.round(p.x)+'   Y '+Math.round(p.y);
    if(el.textContent!==line)el.textContent=line;
    return;
  }
  const gate=world.locals.find(e=>e.lockX&&e.hp&&p.x>e.f.x-42&&p.x<e.lockX);
  const relay=world.locals.find(e=>e.relay&&e.hp&&p.spring&&e.x>p.x-15&&e.x<p.x+410);
  if(!world.dead&&(gate||relay)){
    el.hidden=false;el.classList.toggle('ready',!!gate);
    el.textContent=gate?'Face right and press J to parry the pit and open the gate.':
      'A / D to steer · K to dash · Bounce off the right side of the moving peach.';
    return;
  }
  el.hidden=!pad||!!p.spring||!!world.dead||!!world.finished;
  if(el.hidden)return;
  const peach=world.foes[pad.peach];
  const {onMark,ready}=launchCue(p,peach,pad);
  const cue=!peach.hp?'Peach respawning…':
    ready?'JUMP NOW! Hold jump without moving.':
    onMark?'Stay here. Jump straight up when the arrows turn gold.':
    p.x<peach.x?'Hold jump and move right to clear the peach.':
    !p.floor&&p.x>=pad.start-8?'Land on the upper right of the peach to fly right.':
    'Stop on the cyan arrows. Release all keys.';
  if(el.textContent!==cue)el.textContent=cue;
  el.classList.toggle('ready',ready);
}
function draw(){
  if(won>0){Feast.draw(Feast.duration-won,world.map);return;}
  const p=world.p;
  if(snapCamera){
    cameraX=clamp(p.x-216,0,world.map.width-640);
    cameraY=world.anchor-(currentRunway()?261:231);snapCamera=false;
  }
  const left=Math.round(cameraX),top=Math.round(cameraY);
  skyline(world.map,left,top,clock);
  c.save();c.translate(-left+Math.round((Math.random()-.5)*shake),-top+Math.round((Math.random()-.5)*shake));
  scenery(world,clock,left,top);
  const visible=world.locals.filter(e=>e.hp>0&&e.x>left-50&&e.x<left+690);
  for(const e of visible){aimLine(e);peach(e,clock);}
  for(const b of world.bullets)projectile(b,clock);
  for(const a of trails)knight(a,clock,a.life*3.5);
  if(!world.dead)knight(p,clock);
  coaching();
  for(const a of particles)R(a.x,a.y,a.size,a.size,a.color);
  c.restore();
  $('time').textContent=fmt(world.total);$('count').textContent=world.deaths;
  $('title').textContent=world.map.zones[world.zone].name;
  $('progress').style.width=percent();$('distance').textContent=percent();
  $('flagCount').textContent=world.assisted?'PRACTICE':hardcore?'1 LIFE':(world.flag+1)+' / '+world.map.flags.length;
  $('hearts').classList.toggle('lost',!!world.dead);
  $('player').hidden=world.flying||world.t>1.4||!!world.dead||!!world.finished;
  if(!$('player').hidden)tag($('player'),p.x-left+2,p.y-top-48+Math.sin(clock*4)*1.6);
  $('toast').hidden=toast<=0;
  const guard=!world.flying&&world.guard;
  $('boss').hidden=!guard;
  if(guard){
    $('bossName').textContent=guard.gate.name;
    const bar=$('boss').querySelector('progress');bar.max=guard.max;bar.value=guard.hp;
  }
  $('toast').style.top=guard?'13cqw':'9cqw';
}
let prev=performance.now(),acc=0;
function animate(now){
  acc+=Math.min(.08,(now-prev)/1000);prev=now;
  while(acc>=stepTime){tick();acc-=stepTime;}
  syncMusic();
  if(!mode)draw();
  requestAnimationFrame(animate);
}
c=$('logo').getContext('2d');
drawHelmet(18,16);
c=ctx;

PeachMusic.preload();
mute(false);start();toggleMusic(false);
for(const zone of world.map.zones.slice(1)){
  const mark=document.createElement('i');
  mark.style.left=zone.x/world.map.width*100+'%';$('path').append(mark);
}
requestAnimationFrame(animate);
