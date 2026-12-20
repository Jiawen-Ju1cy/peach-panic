'use strict';
// Times are integer simulation ticks. Stage 0 is the full, uninterrupted run clock.
const Ranks=(()=>{
  const key='peach.scores.1',sites=['jiawen-ju1cy.github.io'];
  const hosted=location.protocol==='https:'&&sites.includes(location.hostname);
  const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),v=>v.toString(16).padStart(2,'0')).join('');
  const alias=/^[\p{L}\p{N}_-]{1,16}$/u;
  const player=id();
  let data={player,name:'Knight-'+player.slice(0,5),local:[],queue:[],share:true};
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved&&Array.isArray(saved.local)&&Array.isArray(saved.queue)&&alias.test(saved.name))data=saved;
  }catch{}
  let remote=null,busy,db='',inMemory=false,refresh;
  function persist(){
    try{localStorage.setItem(key,JSON.stringify(data));inMemory=false;}catch{inMemory=true;}
  }
  function valid(r){
    return r&&typeof r.name==='string'&&alias.test(r.name)&&/^[0-9a-f]{20}$/.test(r.player)
      &&[0,1].includes(r.hard)&&Number.isInteger(r.stage)&&r.stage>=0&&r.stage<=11
      &&Number.isInteger(r.ticks)&&r.ticks>=[7000,900,680,120,900,600,120,830,940,120,1050,140][r.stage]
      &&r.ticks<=10368000&&Number.isInteger(r.deaths)&&r.deaths>=0&&r.deaths<=99999&&(!r.hard||!r.deaths);
  }
  async function request(url,options={}){
    const res=await fetch(url,{...options,credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(9000)});
    if(!res.ok)throw Error('Board offline');
    return res.json();
  }
  async function config(){
    if(db)return db;
    const settings=await request('./scores.json');
    if(!/^https:\/\/[a-z0-9-]+(?:\.firebaseio\.com|\.[a-z0-9-]+\.firebasedatabase\.app)$/.test(settings.url))throw Error('No board');
    return db=settings.url+'/v1';
  }
  function sync(){
    if(!hosted||!data.share||!data.queue.length)return Promise.resolve();
    if(busy)return busy;
    busy=(async()=>{
      try{
        const base=await config();
        while(data.queue.length&&data.share){
          const row=data.queue[0],{key,...body}=row;
          const url=base+'/'+key+'.json';
          try{await request(url,{method:'PUT',body:JSON.stringify(body)});}
          catch(e){
            // An earlier acknowledgement can be lost even though the write succeeded.
            const prior=await request(url);
            if(!prior||!Object.keys(body).every(k=>body[k]===prior[k]))throw e;
          }
          if(data.queue[0]===row)data.queue.shift();
          persist();
        }
      }catch{}finally{busy=null;refresh?.();}
    })();
    return busy;
  }
  function record(game,stage,ticks){
    if(game.assisted||!Number.isInteger(ticks)||ticks<=0)return;
    const hard=+game.hardcore;
    const row={key:id(),player:data.player,name:data.name,stage,hard,ticks,deaths:stage||hard?0:game.deaths};
    if(stage){
      const old=data.local.find(a=>a.stage===stage&&a.hard===hard&&a.player===row.player);
      if(old&&old.ticks<=ticks)return;
      if(old)data.local.splice(data.local.indexOf(old),1);
    }
    data.local.push(row);
    if(hosted&&data.share&&valid(row))data.queue.push(row);
    persist();sync();
  }
  function flag(game){record(game,game.splits.length,game.lastSegment);}
  function finish(game){
    flag(game);
    if(game.splits.length===11&&game.splits.every((v,i,a)=>v===null||Number.isInteger(v)&&v>(a[i-1]||0)))
      record(game,0,Math.round(game.total*120));
  }
  function show(card,hard,back){
    let segment=false,all=false,fresh=false,global=hosted;
    card.className='board';
    const newEl=(parent,type,str,cls)=>{
      const e=document.createElement(type);e.textContent=str;e.className=cls||'';parent.append(e);return e;
    };
    const btn=(el,s,fn)=>{const b=newEl(el,'button',s);b.onclick=fn;return b;};
    const head=newEl(card,'div','','rankbar');
    newEl(head,'h2','Leaderboard');
    const diff=btn(head,'',()=>{hard=!hard;render();});
    const where=btn(head,'',()=>{global=!global;if(global)load();render();});
    where.hidden=!hosted;
    btn(head,'Back',back);
    const menu=newEl(card,'div','','rankbar tabs');
    const fastest=btn(menu,'Fastest runs',()=>{segment=all=false;render();});
    const splits=btn(menu,'Best splits',()=>{segment=true;all=false;render();});
    const clears=btn(menu,'All finishes',()=>{segment=false;all=true;render();});
    const scroll=newEl(card,'div','','ranklist');
    const foot=newEl(card,'div','','rankbar');
    const tag=newEl(foot,'input','');tag.maxLength=16;tag.value=data.name;tag.setAttribute('aria-label','Public nickname');
    const saveName=()=>{
      const name=tag.value.trim();
      if(!alias.test(name)){status.textContent='Use 1–16 letters, numbers, underscores or hyphens.';return;}
      if(name!==data.name){data.name=name;data.player=id();persist();}
      render();status.textContent='Playing as '+name+' from the next split.';
      tag.blur();
    };
    tag.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();saveName();}};
    btn(foot,'Save name',saveName);
    const share=btn(foot,'',()=>{data.share=!data.share;if(!data.share)data.queue=[];persist();render();});
    share.hidden=!hosted;
    const retry=btn(foot,'Refresh',()=>load());retry.hidden=!hosted;
    const status=newEl(card,'p','','status');status.role='status';
    function render(){
      if(!scroll.isConnected)return;
      const online=global&&remote!==null;
      diff.textContent=hard?'Hardcore':'Normal';where.textContent=global?'World':'Device';
      share.textContent=data.share?'Sharing on':'Sharing off';
      for(const [button,on] of [[fastest,!all&&!segment],[splits,segment],[clears,all]])button.classList.toggle('active',on);
      scroll.replaceChildren();
      const rows=(online?remote:data.local).filter(r=>r.hard===+hard).sort((a,b)=>a.ticks-b.ticks);
      const row=(values,cls)=>{
        const el=newEl(scroll,'div','',cls||'');
        for(const v of values)newEl(el,'span',v);
      };
      const time=t=>fmt(t/120);
      if(segment){
        row(['Segment','Fastest knight','Time','Your best'],'labels');
        for(let i=1;i<=11;i++){
          const leader=rows.find(r=>r.stage===i);
          const me=data.local.filter(r=>r.hard===+hard&&r.stage===i&&r.player===data.player).sort((a,b)=>a.ticks-b.ticks)[0];
          row([i+' → '+(i===11?'EXIT':i+1),leader?.name||'—',leader?time(leader.ticks):'—',me?time(me.ticks):'—'],leader?.player===data.player?'mine':'');
        }
      }else{
        const seen=new Set();
        row(['Rank','Knight','Time','Deaths'],'labels');
        let rank=0;
        for(const run of rows){
          if(run.stage||(!all&&seen.has(run.player)))continue;
          seen.add(run.player);
          row([++rank,run.name,time(run.ticks),run.deaths],rank===1?'first':run.player===data.player?'mine':'');
        }
        if(rank===0)newEl(scroll,'p','No clears yet. Reach EXIT to claim the first spot.');
      }
      status.textContent=(inMemory?'Session only · ':'')+(global?(online?'World':'Device · '+(fresh?'World offline':'Connecting…')):'Device')+
        (data.queue.length?' · '+data.queue.length+' pending':'')+
        (hosted&&data.share?' · Public nickname, times and deaths.':' · Saved on this device.')+(segment?' Splits restart at respawn.':'');
    }
    async function load(){
      retry.disabled=true;
      try{
        await sync();
        const obj=await request((await config())+'.json');
        remote=Object.values(obj||{}).filter(valid);
      }catch{remote=null;}
      fresh=true;retry.disabled=false;render();
    }
    refresh=render;render();if(hosted)load();
  }
  if(hosted){persist();window.addEventListener('online',sync);sync();}
  return {show,flag,finish,notice:()=>hosted&&data.share?'Public scores as '+data.name+'  ·  L to set name or opt out':''};
})();