'use strict';
const $=id=>document.getElementById(id);
const storageKey='goose.compact.v1';
const practiceKey='peach.practice.v1.';
const practiceSlots=[null,null];
function validCheckpoint(cp){
  return cp&&[cp.flag,cp.deaths,cp.kills].every(v=>Number.isSafeInteger(v)&&v>=0)
    &&Number.isFinite(cp.total)&&cp.total>=0;
}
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
  if(validCheckpoint(cp))normalSave=cp;
}catch{}
for(const i of [0,1]){
  try{
    const cp=JSON.parse(localStorage.getItem(practiceKey+i));
    if(validCheckpoint(cp))practiceSlots[i]=cp;
  }catch{}
}
function savePractice(){
  const cp=world.checkpoint(),i=+hardcore;
  practiceSlots[i]=cp;
  try{localStorage.setItem(practiceKey+i,JSON.stringify(cp));return true;}
  catch{return false;}
}
function practiceAt(cp){
  if(!unlocked||!validCheckpoint(cp)||!world.map.flags[cp.flag])return;
  saveDistance();
  Review.reset(true);world.restore(cp,true,true);
  closeMenu();won=shake=0;
  const stored=savePractice();
  message('Practice · Flag '+(world.flag+1)+(world.practiceHalf?' · Half HP':'')+(stored?'':' · This session only'));
  draw();
}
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
  if(world.developer&&!world.finished)savePractice();
  else if(!world.assisted){rememberFlag();furthest=Math.max(furthest,world.high);save();}
}
function toggleInvincibility(){
  if(!unlocked||world.dead||world.finished||(mode&&mode!=='pause'&&mode!=='entrance'))return;
  if(mode==='pause')closeMenu();
  world.toggleInvincibility();
  const state=world.invincible?'Invincibility on':'Invincibility off';
  if(mode==='entrance')$('replayHint').textContent=state;
  message(state+(world.invincible?' · Infinite jumps':''),1.5);
  draw();
}
function toggleFlight(){
  if(!unlocked||world.dead||world.finished||(mode&&mode!=='pause'))return;
  if(mode==='pause')closeMenu();
  saveDistance();
  Review.reset(true);world.toggleFlight();syncFlight();
  resetKeys();trails=[];particles=[];shake=toast=0;
  if(!world.flying)message('Practice · Flag '+(world.flag+1)+' · R to retry',1.4);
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
    case 'seed':
      beep(325,510,.21,'triangle',.09);beep(510,690,.18,'triangle',.08,.14);break;
    case 'summon':
      beep(220,884,.17,'triangle',.15);puff(x,y,14,['#aff684',gold,'#ff96ab'],102);break;
    case 'dismiss':puff(x,y,9,['#ff9dac',gold],72);break;
    case 'beat':beep(163,105,.18,'triangle',.16);beep(195,128,.15,'triangle',.14,.17);break;
    case 'slam':shake=5;beep(142,36,.34,'triangle',.28);puff(x,y,28,[gold,ivory],177);break;
    case 'stun':beep(1084,284,.36,'sine',.08);break;
    case 'tide':beep(174,492,.55,'triangle',.09);break;
    case 'rebound':beep(537,95,.26,'sawtooth',.026);break;
    case 'crest':beep(537,95,.26,'sawtooth',.026);puff(x,y,13,[ivory,'#7aefff'],97);break;
    case 'cross':beep(1140,530,.3,'triangle',.11);beep(860,1280,.3,'triangle',.085,.29);break;
    case 'sun':beep(392,523,.32,'sine',.14);beep(523,784,.42,'sine',.12,.34);break;
    case 'strike':shake=3;puff(x,y,13,[ivory,gold,'#ff7194'],155);beep(915,66,.26,'sawtooth',.044);break;
    case 'lane':beep(486,1555,.46,'sine',.046);break;
    case 'mirror':case 'catch':beep(790,1413,.14,'triangle',.095);beep(1727,1440,.17,'sine',.067,.09);break;
    case 'riposte':beep(1544,285,.16,'square',.031);break;
    case 'shatter':puff(x,y,26,['#de99ff',ivory],191);beep(1731,463,.24,'triangle',.15);break;
    case 'rage':
      shake=3;beep(162,80,.38,'sawtooth',.04);puff(x,y,18,[gold,red],140);break;
    case 'refill':
      beep(1150,1900,.13,'sine',.09,.065);puff(x,y,12,['#44ffdf',ivory],108);
      message('Air parry  ·  Dash ready',.68);break;
    case 'parry':
      beep(620,1330,.14,'triangle',.13);beep(1420,1960,.13,'sine',.06,.04);
      puff(x,y,9,['#59ffdf',ivory,'#86eaff'],123);break;
    case 'clank':
      beep(380,165,.1,'triangle',.12);beep(1140,740,.12,'sine',.05);
      puff(x,y,8,[gold,ivory,'#ff945e'],120);break;
    case 'death':
      trails=[];shake=5;message(Review.label(line)+' · '+percent()+' · V to review',2.1);
      saveDistance();
      beep(305,189,.143,'sawtooth',.055);beep(227,87,.22,'sawtooth',.055,.12);
      puff(x,y,28,[ivory,ivory,red,gold],290);break;
    case 'spawn':Review.reset();Ghost.reset();if(world)syncFlight();snapCamera=true;trails=[];particles=[];resetKeys();break;
    case 'marker':
      if(world.developer){
        const stored=savePractice();
        message('Practice flag '+(world.flag+1)+(stored?' saved':' · This session only'),1.35);
      }else if(!world.assisted){
        const pb=Ranks.best(hardcore,world.flag);
        Ghost.finish(world);Ranks.flag(world);
        rememberFlag();
        furthest=Math.max(furthest,world.high);
        const stored=save();
        const label=hardcore?'Flag':stored?'Checkpoint saved':'Checkpoint · this session';
        const delta=world.lastSegment-pb;
        const diff=pb===null?'First split':delta<0?'New best  −'+(Math.abs(delta)/120).toFixed(2)+'s':
          delta===0?'Matched best':'+'+(delta/120).toFixed(2)+'s';
        message(label+' '+(world.flag+1)+'  ·  '+fmt(world.lastSegment/120)+'  ·  '+diff,2.25);
      }
      beep(784,914,.13,'triangle');puff(x,y-5,8,[gold],97);break;
    case 'win':
      if(!world.assisted){
        if(!hardcore)normalSave=null;
        record=Math.min(record||Infinity,world.total);
        furthest=world.map.width;save();
      }
      if(!world.assisted){Ghost.finish(world);Ranks.finish(world);}
      beginFeast(true);
      [523,659,784,1047].forEach((n,j)=>beep(n,n,.25,'square',.04,j*.085));puff(x,y,44,[gold,'#66ffbd',ivory],221);break;
  }
}
function resetKeys(){down.clear();press.clear();}
function start(){
  Review.reset(true);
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
  if(world.developer){
    practiceAt({flag:0,total:0,deaths:0,kills:0});
    return;
  }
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
    Ranks.show(card,hardcore,resume,world.assisted);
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
      syncFlight();message('Developer mode · I for invincibility · O to fly',3);draw();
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
    const stage=world.flag+1,best=Ranks.best(hardcore,stage);
    const elapsed=Math.max(0,Math.round(world.total*120)-world.segmentStart);
    add('p','Split  '+stage+' → '+(stage===map.flags.length?'EXIT':stage+1)+'     •     '+
      (world.assisted?'Practice':world.finished?'Final split':'Current')+'  '+fmt((world.finished?world.lastSegment:elapsed)/120)+
      '     •     Your best  '+(best?fmt(best/120):'—'));
    const battle=world.squads.find(e=>e.hp&&e.checkpoint===world.flag&&world.p.x<e.gate.x);
    add('p',battle?fights.roster[battle.gate.rank].tip:'Cyan triangles mark peach jumps. '+map.zones[world.zone].hint);
    const actions=add('div','');actions.className='mapActions';
    const option=(label,fn,primary)=>{
      action(label,fn,primary);actions.append(card.lastElementChild);
    };
    option('Back to game',resume,true);
    option('Boss guide (B)',()=>Entrance.open());
    option(Ghost.title(world)+' (G)',()=>{Ghost.toggle();dialog('select');});
    option('Restart run',()=>dialog('restart'));
  }else if(type==='restart'){
    add('h2','Restart the run?');
    add('p',world.developer?'Reset your practice flag only? Your regular save is safe.':
      hardcore?'Start again at the pier?':'This clears your saved checkpoint and sends you back to the pier.');
    action('Restart run',restartRun);action('Back to map',()=>dialog('select'),true);
  }else if(type==='practice'){
    add('h2','Practice flags');
    add('p','Fly past a flag or pick a duel to set your practice save. R resets the fight. Practice stays off the leaderboard.');
    const cp=practiceSlots[+hardcore];
    if(cp&&map.flags[cp.flag])action('Resume practice · Flag '+(cp.flag+1)+(cp.half?' · Half HP':''),()=>practiceAt(cp),true);
    const phase=add('div','');phase.className='duelGrid phase';
    let half=world.practiceHalf;
    const choose=value=>{
      half=value;
      [...phase.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===+half)));
    };
    for(const [i,label] of ['Full fight','Start at half HP'].entries()){
      action(label,()=>choose(!!i));phase.append(card.lastElementChild);
    }
    choose(half);
    const group=add('div','');group.className='duelGrid';
    for(const gate of map.gates){
      action('Practice '+gate.name+' · '+fights.roster[gate.rank].title,
        ()=>practiceAt({flag:gate.checkpoint,half,kills:0,deaths:0,total:0}));
      group.append(card.lastElementChild);
    }
    if(world.developer)action('Leave practice',()=>{savePractice();start();});
    action('Back',()=>dialog('pause'));
  }else if(type==='pause'){
    add('h2',unlocked?'Paused · Invincibility '+(world.invincible?'on':'off'):'Paused');
    const arena=world.guard?.gate??world.squads.find(e=>e.hp&&e.checkpoint===world.flag&&world.p.x<e.gate.x)?.gate;
    add('p',arena?fights.roster[arena.rank].tip:map.zones[world.zone].hint);
    add('p',arena?'A gold chevron warns of a shot from behind. An air parry restores your spent dash.':
      'Steer a bounce with A / D. Dash out with K or Shift. Parry a pit in midair to refresh a spent dash.');
    action('Resume',closeMenu,true);action(hardcore?'Last flag (R) · Practice':'Last flag (R)',retry);
    action('City map',()=>dialog('select'));
    if(Review.available()&&!world.flying)action('Review last KO (V)',Review.show);
    if(unlocked)action('Practice flags',()=>dialog('practice'));
  }else{
    add('h2','Run complete!');
    add('p','Time '+fmt(world.total)+'   •   Deaths '+world.deaths+'   •   KOs '+world.kills);
    add('p',world.assisted?'Practice run · No record saved':$('modeName').textContent+' best  '+fmt(record));
    action('Leaderboard (L)',()=>dialog('scores'));
    action('Replay ending',()=>beginFeast(false));
    action('New run (Enter)',()=>start(),true);
    action('City map',()=>dialog('select'));
  }
}
const sceneHint=$('scene').ariaLabel;
let showBoardAfterEnding=false;
function labelEnding(index){
  $('scene').ariaLabel=Feast.labels[index];
  $('skip').textContent=index?'Skip credits · Esc':'Skip feast · Esc';
}
function beginFeast(firstClear){
  closeMenu();won=Feast.duration;toast=0;
  showBoardAfterEnding=firstClear&&!world.assisted;
  labelEnding(0);
  $('frame').classList.add('cinema');
  $('skip').hidden=false;
  for(const id of ['difficulty','select','rank','pause'])$(id).disabled=true;
}
function endFeast(){
  won=0;$('frame').classList.remove('cinema');$('skip').hidden=true;
  $('scene').ariaLabel=sceneHint;
  for(const id of ['difficulty','select','rank','pause'])$(id).disabled=false;
  draw();dialog(showBoardAfterEnding?'scores':'win');
}
function skipEnding(){
  if(won>Feast.duration-Feast.feastEnd+1e-7){
    won=Feast.duration-Feast.feastEnd;
    labelEnding(1);
  }else if(won>0)endFeast();
}
$('skip').onclick=skipEnding;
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
const controls=['KeyB','KeyG','KeyV','KeyL','KeyI','KeyO','KeyS','ArrowDown','Tab','ArrowLeft','ArrowRight','KeyA','KeyD','Space','ArrowUp','KeyW','KeyJ','KeyK','ShiftLeft','ShiftRight','KeyR','Escape','KeyF','KeyM','KeyN','Enter','KeyP'];
function key(code){
  unlockAudio();
  if(won>0&&!['KeyM','KeyN','KeyF'].includes(code)){
    if(['Escape','Enter'].includes(code))skipEnding();
    return;
  }
  if(code==='KeyI')return toggleInvincibility();
  if(mode==='entrance')return Entrance.key(code);
  if(code==='KeyB')return Entrance.open();
  if(mode==='review')return Review.key(code);
  if(code==='KeyV')return Review.show();
  if(code==='KeyG'&&(!mode||mode==='select')){
    Ghost.toggle();
    if(mode==='select')dialog('select');
    else message(Ghost.title(world),1.5);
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
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(!controls.includes(e.code)&&!(mode==='entrance'&&/^Digit[1-5]$/.test(e.code)))return;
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
  if(mode==='entrance')return Entrance.step();
  if(mode==='review')return Review.step();
  if(mode)return;
  clock+=stepTime;
  if(won>0){
    const before=Feast.duration-won;
    won-=stepTime;Feast.soundAt(before,before+stepTime);
    const after=Feast.duration-won;
    if(Feast.part(before)!==Feast.part(after))labelEnding(Feast.part(after));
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
  Ghost.record(world);
  const wasDead=world.dead>0;
  world.tick(k);
  if(!snapCamera){
    const arena=!world.flying&&world.guard;
    const left=arena?arena.f.x-36:clamp(world.p.x-(world.flying?320:216),0,world.map.width-640);
    const climbing=world.map.towers.some(t=>world.p.x>=t.x-42&&world.p.x<t.x+178&&world.p.y>t.top-15);
    const lifting=world.p.spring||currentRunway();
    const riseView=world.anchor-(lifting?261:climbing?246:227)+clamp((world.p.y-world.anchor)*(world.p.spring?.58:.34),-125,38);
    // Track long drops past the last takeoff point so lower roofs stay visible.
    const top=arena?Math.min(arena.f.y-277,world.p.y-78):world.flying?world.p.y-190:Math.max(riseView,world.p.y-227);
    cameraX+=(left-cameraX)*.103;
    cameraY+=(top-cameraY)*(world.flying?.16:.077);
    if(!world.flying&&!arena)cameraY=clamp(cameraY,world.p.y-268,world.bottom-360);
  }
  soundLaunch();
  if(!wasDead)Review.record(world,cameraX,cameraY,clock,k);
  Entrance.check();
  if(!world.dead&&(world.p.dash>0||world.p.spring)&&trails.length<6)trails.push({...world.p,life:.09});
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
let launchBeat='';
function soundLaunch(){
  const pad=world.map.springs[world.p.floor?.launch];
  let beat='';
  if(pad&&!world.dead&&!world.flying){
    const state=launchCue(world.p,world.foes[pad.peach],pad);
    beat=state.ready?'jump':state.soon?'soon':'';
  }
  if(beat!==launchBeat){
    if(beat==='soon')beep(465,558,.086,'triangle',.098);
    if(beat==='jump')beep(932,1175,.11,'sine',.08);
    launchBeat=beat;
  }
}
function coaching(){
  const el=$('coach'),pad=currentRunway(),p=world.p;
  if(world.flying){
    el.hidden=false;el.classList.remove('ready');
    const line='WASD / Arrows   ·   Shift to boost   ·   O to land   |   X '+Math.round(p.x)+'   Y '+Math.round(p.y);
    if(el.textContent!==line)el.textContent=line;
    return;
  }
  if(world.guard&&!world.dead){
    const cue=fights.cue(world.guard);
    el.hidden=!cue;el.classList.toggle('ready',!!cue);
    el.textContent=cue;
    return;
  }
  const gate=world.locals.find(e=>e.lockX&&e.hp&&p.x>e.f.x-42&&p.x<e.lockX);
  const relay=world.locals.find(e=>e.relay&&e.hp&&p.spring&&e.x>p.x-15&&e.x<p.x+410);
  if(!world.dead&&(gate||relay)){
    el.hidden=false;el.classList.toggle('ready',!!gate);
    el.textContent=gate?'Face right · J to return a pit at chest height · '+gate.hp+' more to open':
      'A / D to steer · K to dash · Bounce off the right side of the moving peach.';
    return;
  }
  el.hidden=!pad||!!p.spring||!!world.dead||!!world.finished;
  if(el.hidden)return;
  const peach=world.foes[pad.peach];
  const {onMark,ready,soon}=launchCue(p,peach,pad);
  const cue=!peach.hp?'Peach respawning…':
    ready?'JUMP NOW! Hold jump without moving.':
    soon?'Get ready…':
    onMark?'Stay here. Jump straight up when the arrows turn gold.':
    p.x<peach.x?'Hold jump and move right to clear the peach.':
    !p.floor&&p.x>=pad.start-8?'Land on the upper right of the peach to fly right.':
    pad.id===0?'Stop on the white notch. Release all keys.':
    'Stop on the cyan arrows. Release all keys.';
  if(el.textContent!==cue)el.textContent=cue;
  el.classList.toggle('ready',ready);
}
function paint(g,left,top,time,jolt=0,echoes=[],sparks=[]){
  skyline(g.map,left,top,time);
  c.save();c.translate(-left+Math.round((Math.random()-.5)*jolt),-top+Math.round((Math.random()-.5)*jolt));
  scenery(g,time,left,top);
  if(g===world)Ghost.draw(g,left);
  arenaFx(g,time);
  for(const e of g.helpers)if(e.sprout>0)sproutingPeach(e,time);
  for(const e of g.locals)if(e.hp>0&&e.x>left-50&&e.x<left+690){aimLine(e);peach(e,time);}
  if(g.guard?.caught)counterCue(g.guard);
  for(const w of g.waves)waveArt(w,time);
  for(const b of g.bullets)projectile(b,time);
  for(const a of echoes)knight(a,time,a.life*3.5);
  if(g.dead)looseHelmet(g);else knight(g.p,time);
  rearWarning(g);
  for(const a of sparks)R(a.x,a.y,a.size,a.size,a.color);
  c.restore();
}
function draw(){
  if(mode==='entrance')return Entrance.render();
  if(mode==='review')return;
  if(won>0){Feast.draw(Feast.duration-won,world.map);return;}
  const p=world.p;
  if(snapCamera){
    cameraX=clamp(p.x-216,0,world.map.width-640);
    cameraY=world.anchor-(currentRunway()?261:231);snapCamera=false;
  }
  const left=Math.round(cameraX),top=Math.round(cameraY);
  paint(world,left,top,clock,shake,trails,particles);
  coaching();
  $('time').textContent=fmt(world.total);$('count').textContent=world.deaths;
  $('title').textContent=world.map.zones[world.zone].name;
  $('progress').style.width=percent();$('distance').textContent=percent();
  if($('path').dataset.flag!==String(world.flag)){
    $('path').dataset.flag=String(world.flag);
    for(const [i,mark] of [...$('path').querySelectorAll('i')].entries())mark.classList.toggle('lit',i<world.flag);
  }
  $('flagCount').textContent=world.assisted?'PRACTICE '+(world.flag+1):hardcore?'1 LIFE':(world.flag+1)+' / '+world.map.flags.length;
  $('hearts').classList.toggle('practice',world.assisted);
  $('hearts').classList.toggle('lost',!!world.dead);
  $('player').hidden=world.flying||world.t>1.4||!!world.dead||!!world.finished;
  if(!$('player').hidden)tag($('player'),p.x-left+2,p.y-top-48+Math.sin(clock*4)*1.6);
  $('toast').hidden=toast<=0;
  const guard=!world.flying&&world.guard;
  $('boss').hidden=!guard;
  if(guard){
    $('bossName').textContent=guard.gate.name+' · '+fights.roster[guard.gate.rank].title;
    $('bossHP').textContent=guard.hp+' / '+guard.max;
    $('boss').classList.toggle('second',guard.hp<=guard.max/2);
    const bar=$('boss').querySelector('progress');bar.max=guard.max;bar.value=guard.hp;
  }
  $('toast').style.top=guard?'13cqw':'9cqw';
}
let prev=performance.now(),acc=0;
function animate(now){
  acc+=Math.min(.08,(now-prev)/1000);prev=now;
  while(acc>=stepTime){tick();acc-=stepTime;}
  syncMusic();
  if(!mode||mode==='entrance')draw();
  requestAnimationFrame(animate);
}
c=$('logo').getContext('2d');
drawHelmet(18,16);
c=ctx;

Entrance.init();Review.init();PeachMusic.preload();
mute(false);start();toggleMusic(false);
for(const [i,flag] of world.map.flags.slice(1).entries()){
  const mark=document.createElement('i');
  mark.classList.toggle('arena',flag.arena);
  mark.classList.toggle('lit',i<world.flag);
  mark.style.left=percent(flag.x);$('path').append(mark);
}
requestAnimationFrame(animate);
