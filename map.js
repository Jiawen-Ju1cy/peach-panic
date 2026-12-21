'use strict';
// One continuous route. Each row is a hand-set sequence of roofs.
 // ^ climb, @ spring, * airborne relay, + double spring, ! return-to-sender gate.
const districts=[
  ['Pier','Jump over the peach. Stop on the cyan arrows and jump straight up when they turn gold. Land on the upper right of the peach.',[
    '@ S R S G R C S H S R','S R C G S ^ R S G C R']],
  ['Skyway','Blue rails mark lifts. Striped ledges collapse after half a second. Dash at the peak of a long jump.',[
    'L S B B R G L L R X S','B B S L R @ G T S L R']],
  ['Antennas','Track the moving peach with A / D. Dash with K or Shift. Land just right of center to bounce forward.',[
    'S S M L R ^ S G X R C','G R * R B B S M S G']],
  ['Cannery','Jump over saws and spikes. At the red gate, face right and press J to return the peach pit.',[
    'X R P X R P S L R X S','B B X R ! G S P R X B S']],
  ['High Rise','Watch for incoming fire while climbing. Parry facing the shooter or dash past the peach pits.',[
    'S G F S L X R ^ S H G M','L S F G S P R C L R M S']],
  ['Crossroads','Face the red gate and parry with J. On the double ascent, land first and lure the next peach.',[
    'M T G ! S F X R B S H','T B S G + S L M P R X']],
  ['Summit','Chain two bounces in midair. The Sun King flies at half health. Return pits with J to bring him down.',[
    'T M S G X S * R F B B S','B S X R ^ G T S ! L R F']]
];
const profiles=[
  [0,-38,32,-25,15,-38,42,-28,-14,49,-32,21],
  [-38,-42,-36,-50,-42,-38,-34,-48,-32,-39,20,-28],
  [42,38,51,28,59,-34,44,54,39,40,32,45],
  [-44,-37,-41,55,50,45,-46,-34,-38,57,47,36],
  [51,35,42,44,-46,-34,-42,-38,46,-44,-34,38],
  [-54,47,-45,19,-42,55,-53,43,-36,48,-46,49],
  [-42,-35,56,48,44,56,42,44,-45,-39,-52,-39]
];
const terrain={
  R:[60,114],S:[74,65,'steel'],G:[133,88],L:[73,78,'lift'],B:[75,65,'break'],
  X:[98,98],P:[57,157],H:[62,142],C:[69,160],M:[82,144],T:[70,168],F:[86,158]
};
const guards=['Boss I','Boss II','Boss III','Boss IV'];
function makeMap(){
  const floors=[],path=[],saws=[],spikes=[],spawns=[],flags=[],zones=[],towers=[],gates=[],springs=[];
  let x=0,y=254,seed=173,rank=0,checkpoint=0;
  const rand=n=>{seed=seed*16807%2147483647;return seed%n;};
  function tile(x,y,w,type='',main=true) {
    const f={x,y,w,type,home:y,prev:y,amp:31,period:2.6+rand(12)/10,crack:0,id:floors.length};
    floors.push(f);if(main)path.push(f);return f;
  }
  function roof(gap,dy,w,type){
    x+=gap;y+=dy;
    const f=tile(x,y,w,type);x+=w;return f;
  }
  function flag(zone,arena=false){
    const f=roof(x?60:0,0,x?190:392);
    f.mark=flags.length;checkpoint=f.mark;
    flags.push({f,x:f.x+57,y,zone,arena});
  }
  function spawn(f,key,offset=.54){
    // Keep the procedural layout stable for checkpoints from earlier builds.
    if(spawns.length)rand(1);
    spawns.push({id:spawns.length,checkpoint,f,key,x:f.x+Math.round(f.w*offset)});
  }
  // A marked runway, a high gap, then a descent. High ledges are always
  // above ordinary jump height, even at the bottom of a lift's travel.
  function launchRun(zone,kind){
    const initialSeed=seed,first=!springs.length;
    let f=first?flags[0].f:roof(61,0,395);
    const paired=kind==='+',relay=kind==='*';
    const entryY=y;
    for(let i=0;i<(paired?2:1);i++){
      const rise=relay?198:first?135:141+zone*3;
      const gap=relay?528:first?197:206+zone*3;
      const lift=zone===1||i===1;
      const dest=roof(gap,-rise,paired&&!i?450:relay?185:first?142:126-zone*7,
        paired&&!i?'':lift?'lift':'steel');
      if(lift){dest.amp=12;dest.period=3.2;}
      const pad={id:springs.length,f,dest,gap,rise,speed:first?101:103+zone*4,
        start:f.x+f.w-(first?63:52-zone*3),end:f.x+f.w-4,peach:spawns.length};
      f.launch=pad.id;dest.landing=pad.id;
      springs.push(pad);
      spawns.push({id:spawns.length,key:'C',f,checkpoint,pad,x:f.x+(first?151:i?230:166)});
      if(relay){
        const cx=f.x+f.w+278,cy=f.y-86;
        pad.relay=spawns.length;
        spawns.push({id:pad.relay,key:'C',checkpoint,relay:true,
          travel:zone===2?42:55,period:zone===2?4.2:3.5,
          x:cx,f:{x:cx-22,y:cy,w:44}});
      }
      f=dest;
    }
    const count=paired?5:relay?4:3,base=y;
    for(let i=1;i<=count;i++){
      const height=base+Math.round((entryY-base)*i/count);
      roof(75+(i%2)*12,height-y,i===count?145:82-zone*3,i===count?'':'steel');
    }
    seed=initialSeed;
  }
  // Each shaft is a stack of one-way ledges. Alternate sides, then
  // descend along separate platforms so the upper route can't be skipped.
  function shaft(zone){
    const initialSeed=seed;
    const base=roof(67,0,144);
    const count=5+2*Math.floor(zone/3);
    const rise=58+zone;
    const width=65-zone*4;
    const tower={x:base.x,y,top:y-rise*count,steps:[base]};
    base.shaft=towers.length;base.step=0;
    towers.push(tower);
    for(let i=1;i<=count;i++){
      const offset=i%2===1?90+zone*4:16;
      const kind=zone>0&&i!==count&&i%3===2?'break':'steel';
      const f=tile(base.x+offset,tower.y-i*rise,width,kind);
      f.shaft=base.shaft;f.step=i;tower.steps.push(f);
    }
    if(zone>=4){
      const cx=base.x+245,cy=tower.y-rise*4;
      spawns.push({id:spawns.length,checkpoint,stationary:true,key:zone===4?'M':'F',
        x:cx,f:{x:cx-24,y:cy,w:48}});
    }
    const last=tower.steps.at(-1);
    x=last.x+last.w;y=tower.top;
    roof(85,-7,124,'steel');
    const down=count-1;
    for(let i=1;i<=down;i++){
      const drop=tower.top-7+Math.round((tower.y-tower.top+7)*i/down)-y;
      roof(85+(i%2)*22,drop,i===down?130:67-zone*3,i===down?'':'steel');
    }
    seed=initialSeed;
  }
  for(const [zone,[name,hint,parts]] of districts.entries()){
    zones.push({x:x?x+60:0,name,hint});
    for(const [part,row] of parts.entries()){
      if(part===0)flag(zone);
      const profile=profiles[[[0,3],[1,2],[3,0],[6,5],[1,2],[3,4],[5,0]][zone][part]];
      const tokens=row.split(' ');
      for(const [j,key] of tokens.entries()){
        if(key==='^'){shaft(zone);continue;}
        if('@*+'.includes(key)){launchRun(zone,key);continue;}
        if(key==='!'){
          const f=roof(64,0,426);
          f.parryGate=spawns.length;
          spawns.push({id:f.parryGate,checkpoint,key:'T',stationary:true,f,
            x:f.x+316,lockX:f.x+151});
          continue;
        }
        const [gap,w,type]=terrain[key],prev=path.at(-1);
        let dy=profile[j];
        if(key==='L'||prev.type==='lift')dy=Math.max(dy,-26);
        if(key==='G')dy=Math.max(dy,-40);
        const size=w+rand(16)-(zone>2&&type?12:0);
        const f=roof(gap+rand(9)+(key==='G'?zone*2:0),dy,size,type);
        if('CMTF'.includes(key))spawn(f,key);
        if(key==='P')spikes.push([f.x+58,y,36+zone*2]);
        if(key==='X')saws.push({x:f.x-49,home:y-19,y:y-19,amp:52,period:2+rand(10)*.1});
        if(key==='H'){
          // Branch above the guards. Both routes rejoin at the far end.
          tile(f.x+30,y-59,62,'steel',false);
          const middle=roof(68,0,225);spawn(middle,zone>=4?'F':'C');
          tile(middle.x-14,y-98,65,'steel',false);
          tile(middle.x+138,y-106,60,'break',false);
          const end=roof(72,-4,125);
          tile(end.x+4,y-56,70,'steel',false);

        }

      }
    }
    if([1,3,5,6].includes(zone)){
      flag(zone,true);
      const f=roof(47,0,630);
      tile(f.x+110,y-64,88,'steel',false);tile(f.x+384,y-64,90,'steel',false);
      const gate={x:f.x+566,y,rank,name:guards[rank],f,checkpoint};
      gates.push(gate);
      spawns.push({id:spawns.length,checkpoint,key:'A',f,gate,x:f.x+404});
      rank++;
    }
  }
  const exit=roof(56,-28,229);
  return {width:x,exit,floors,path,saws,spikes,spawns,flags,zones,towers,gates,springs};
}
if(typeof module!=='undefined')module.exports={makeMap};
