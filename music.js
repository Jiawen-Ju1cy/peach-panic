'use strict';
// Peach Panic! — "Sunset" and "Overdrive". Slow bagpipe arrangements.
// All pitches and rhythms
// are authored here. Render once, then let the audio clock loop the PCM.
const PeachMusic=(()=>{
  const rate=24000,tau=2*Math.PI;
  // Two octaves of D major. x is A# for the F# dominant, z is C natural.
  const pitch={v:59,w:61,0:62,1:64,2:66,3:67,4:69,5:71,6:73,7:74,8:76,9:78,a:79,b:81,c:83,x:70,z:72};
  // Bass, two chord tones and two upper voices.
  const harmony={
    D:[38,54,57,61,64], A:[33,52,57,61,64], C:[37,52,57,59,64],
    B:[35,50,54,57,62], F:[30,52,57,61,66], G:[31,50,54,59,62],
    I:[30,50,57,62,66], E:[40,55,59,62,66], S:[33,55,59,61,64],
    T:[30,58,61,64,70], V:[38,54,57,60,66], H:[35,54,59,62,66]
  };
  // Four groups of sixteenths. A dash ties a note and a dot rests.
  const hook=[
    '2-4. .57- ..4. 2-1.', '4--. 1-.. .12. 4-6-',
    '7-.. 7-69 --5. 4-2.', '1--- ..2. 4-.. .2-1',
    '0-2. .45- ..7. 5-4.', '2--. 4-7- .9-. 87-4',
    '3-.. 3-25 --1. 0-1.', '4--. 6-8- .76. 4-1.'
  ];
  const lift=[
    '5--. 7-a- ..9. 87--', '.4-6 8-.. 8-67 --4.',
    '2-4. 69-- .8-6 .4-2', '5--- ...5 4-2. 0-2.',
    '3-5. .78- ..a. 9-8.', '6--. 4-6- 8-.. .b-a',
    '9-7. ..4- .2-4 7---', '.... .4-5 .7-z 5-4.'
  ];
  const quiet=[
    'v--- ..2- .4-5 ----', '.... 7-5. 2--- 0-..',
    '2--- ..4- .2-1 --0.', 'w--- .... .1-4 6-4.',
    '5-.. .4-2 ---- 0--.', '3--. .2-0 .... 2-3.',
    '1-3. 5-8- .... 5--.', '4--- .1-4 6-.. .4-1'
  ];
  const answer=[
    '9-7. .4-2 .4-5 7---', '6-.. .4-1 .2-4 6-8.',
    '9--. 7-59 .7-5 4-2.', '1--- .2-4 6-.. 4-..',
    '5-7. .9-a --9. 7-5.', '4-2. ..47 --2. .4-2',
    '3-5. .7-8 .a-8 5-3.', '6--4 .1-4 .67- 8-..'
  ];
  const finale=[
    '5-7. 9-a- ..b. a-9.', '8-.. .67- 8-4. 6-8.',
    '9-6. .4-2 .6-4 2-1.', 'v--. ..2- .4-5 7-9.',
    'a-.. 8-75 --8. a-9.', '8-6. .4-6 .8-6 4-1.',
    '2-4. .57- .... 2-1.', '0--- .... .... .1-4'
  ];
  const chase=[
    '5.52 .57. 9-7. 5.42', '3.35 .7a. 9-7. 5-3.',
    '1.13 .58. 7-5. 3.21', '2-2. x-6. 9-6. x-2.',
    '5-.. 57.9 -c-b 9-7.', '6-4. .18- .6-4 1.46',
    '7-5. .3-a .9-7 .5-3', '2.x. 6.9. .6-x .2-x',
    '9-7. 59-. .c-b 9-7.', 'a-9. .7-5 .3-5 7-a.',
    '8-7. 58-. .a-8 7-5.', '6-x. .26- ..9. 6-x.',
    '5.7. 9-c. .9-b 9-7.', '4.6. 8-b. .8-a 8-6.',
    '3.5. 7-a. .9-7 5-3.', '2-.. 2.x. 6.9. 6-x.'
  ];
  const sections=[
    ['DCBFGIEA',hook],
    ['GAFBESDV',lift],
    ['BGDABGES',quiet],
    ['DCBFGIEA',answer],
    ['GAFBESDV',lift],
    ['GAFBESDA',finale]
  ];
  // Reed spectra taper above the chanter's main resonances. Precompute one
  // cycle per key to keep synthesis out of the animation and input loops.
  const tables=new Map(),period=2048;
  function reed(kind,hz){
    const tag=kind+Math.round(hz);
    if(tables.has(tag))return tables.get(tag);
    const table=new Float32Array(period);
    const chanter=kind==='pipe',drone=kind==='drone';
    const profile=chanter?[1,.68,.84,.54,.46,.4,.38,.26,.24,.21,.14,.11,.082,.06,.054,.033]:
      drone?[1,.39,.88,.23,.49,.14,.3,.1,.19,.085,.09,.08,.04,.04]:
      [1,.43,.24,.15,.13,.095,.064,.043,.023,.017];
    for(let h=1;h<=profile.length;h++){
      const f=h*hz;
      if(f>8000)break;
      const resonance=chanter?.8+.29*Math.exp(-(((f-1140)/420)**2))+.66*Math.exp(-(((f-2750)/620)**2)):1;
      const amplitude=profile[h-1]*resonance/(1+(f/(chanter?4170:drone?1750:1020))**4);
      for(let i=0;i<period;i++)table[i]+=amplitude*Math.sin(tau*h*i/period+.33*h*h);
    }
    const rms=Math.sqrt(table.reduce((a,x)=>a+x*x,0)/period);
    for(let i=0;i<period;i++)table[i]/=rms;
    tables.set(tag,table);
    return table;
  }
  function at(table,phase){
    const j=phase|0;
    return table[j&2047]+(table[(j+1)&2047]-table[j&2047])*(phase-j);
  }
  function render(boss=false){
    const bpm=boss?90:76;
    const score=boss?[['BGETBAGTHGETBAGT',chase]]:sections;
    const bars=score.reduce((n,[chords])=>n+chords.length,0);
    const size=Math.round(rate*bars*240/bpm),unit=size/(bars*16);
    const left=new Float32Array(size),right=new Float32Array(size);
    const bank=new Map();
    let seed=632;
    const noise=()=>((seed=Math.imul(seed,1664525)+1013904223|0)/2147483648);
    function voice(kind,key,len){
      const id=kind+':'+key+':'+len;
      if(bank.has(id))return bank.get(id);
      const hz=440*2**((key-69)/12);
      const pipe=kind==='pipe',bow=kind==='bow',harp=kind==='harp';
      const table=(pipe||bow)?reed(kind,hz):null;
      const dur=len*unit/rate,tail=pipe?.015:bow?.38:harp?.53:.09;
      const sample=new Float32Array(Math.ceil(rate*(dur+tail)));
      let ph=0,second=0,soft=0,wind=0;
      const slow=key*1.059,attack=pipe?.006:bow?.28:harp?.004:.002;
      for(let i=0;i<sample.length;i++){
        const t=i/rate;
        const env=Math.min(1,t/attack)*Math.min(1,Math.max(0,(dur+tail-t)/tail))**2;
        const air=noise();
        soft+=(air-soft)*.36;wind+=(soft-wind)*.05;
        let v=0;
        if(pipe||bow){
          const pressure=Math.sin(slow+t*10.8)+.34*Math.sin(29*t+slow);
          const detune=pipe?.00125*pressure-.005*Math.exp(-148*t):.0026*Math.sin(31*t+slow);
          ph+=hz*period/rate*(1+detune);
          if(pipe){
            // A softer second chanter is a few cents wide of the lead.
            second+=hz*period/rate*(1.0032-.0013*Math.sin(19*t+slow));
            v=(at(table,ph)*.82+.31*at(table,second+382))*(.97+.035*pressure)
              +.098*(soft-wind);
          }else{
            second+=hz*period/rate*(.997-.001*pressure);
            v=.64*at(table,ph)+.52*at(table,second);
          }
        }else if(harp){
          const a=hz*t*tau;
          v=(Math.sin(a)+.48*Math.sin(2.002*a)*Math.exp(-4*t)+
            .33*Math.sin(3.005*a)*Math.exp(-9*t)+.12*air*Math.exp(-80*t))*Math.exp(-3.5*t);
        }else{
          // A damped skin, with a lighter rim stroke on the answering beat.
          const rim=kind==='rim';
          const a=tau*(key*t+.59*(1-Math.exp(-t*57)));
          v=(Math.sin(a)+.47*Math.sin(1.51*a)+.20*Math.sin(2.11*a))*Math.exp(-(rim?19:10)*t)
            +(air-soft)*(rim?.48:.20)*Math.exp(-t*42);
        }
        sample[i]=env*v;
      }
      bank.set(id,sample);return sample;
    }
    function play(kind,note,start,duration,level,pan=0){
      const data=voice(kind,note,duration);
      const l=level*Math.sqrt(1-pan),r=level*Math.sqrt(1+pan);
      let ix=(Math.round(start)+size)%size;
      for(let i=0;i<data.length;i++){
        left[ix]+=data[i]*l;right[ix]+=data[i]*r;
        if(++ix===size)ix=0;
      }
    }
    // Bass and two tenor reeds breathe continuously. Quantizing the cycles
    // over the whole piece prevents clicks when the drone wraps around.
    const tonic=boss?123.4708:146.8324;
    function drone(hz,gain,pan,beats){
      const step=period*Math.round(hz*size/rate)/size;
      const table=reed('drone',hz);
      const wave=new Float32Array(4096);
      for(let i=0;i<wave.length;i++)wave[i]=Math.sin(i*tau/wave.length);
      for(let i=0;i<size;i++){
        const slow=wave[(i*4096*beats/size)&4095];
        const swell=wave[(i*4096*(beats+9)/size)&4095];
        const v=at(table,period+step*i+slow*117)*gain*(1+.045*swell);
        left[i]+=v*(1-pan);right[i]+=v*(1+pan);
      }
    }
    drone(tonic/2,.048,-.04,bars+1);
    drone(tonic,.034,-.48,bars-5);
    drone(tonic*1.0035,.033,.48,bars+3);
    drone(tonic*2,.014,.19,bars+8);
    const grid=score.flatMap(([,lines])=>lines).join('').replaceAll(' ','');
    let bar=0,lastNote=-1;
    for(const [part,[chords,melody]] of score.entries()){
      if(chords.length!==melody.length)throw Error('Score length');
      const thin=!boss&&part===2,bright=part===1||part>=4;
      for(let i=0;i<chords.length;i++,bar++){
        const chord=harmony[chords[i]],root=chord[0],fill=i%8===7;
        const pos=step=>(bar*16+step+(!boss&&step%2===1?.085:0))*unit;
        const line=melody[i].replaceAll(' ','');
        if(line.length!==16)throw Error('Bar '+bar);
        for(let j=0;j<16;j++){
          if(line[j]==='.'||line[j]==='-')continue;
          let n=1;while(line[j+n]==='-')n++;
          const note=pitch[line[j]];
          if(note===undefined)throw Error('Pitch '+line[j]);
          const level=(thin?.07:boss?.085:.079)*(j%4===0?1.02:.98);
          // Separate repeated notes with a quick finger cut. Keep the
          // original melody on the same grid, including its syncopations.
          if(note===lastNote||j===0||((bar+j)%4===0&&n>1)){
            const cut=note>=79?74:note>=74?81:79;
            play('pipe',cut,pos(j)-.033*rate,.024*rate/unit,level*1.06,-.05);
          }
          // Sustain the reed between attacks, leaving the longer written
          // rests in the bridge open for the harp to answer.
          let rest=0;
          while(grid[(16*bar+j+n+rest)%grid.length]==='.')rest++;
          const hold=n+Math.min(rest,thin?1:2);
          const swing=boss||hold%2===0?0:j%2?-.085:.085;
          play('pipe',note,pos(j),hold+swing-.035,level,-.055);
          if(bright&&n>=2)play('bow',note-12,pos(j),n*.8,.016,.35);
          lastNote=note;
        }
        // Long bowed notes under the drones and a lightly rolled harp.
        play('bow',root,pos(0),15.6,thin?.036:.054,.1);
        play('bow',chord[1],pos(0),15.5,.026,-.37);
        play('bow',chord[3],pos(0),15.4,.021,.44);
        const figure=thin?[1,2,4,3,2,3,4,2]:i%2?[1,3,2,4,2,3,1,3]:[1,2,3,4,2,3,4,3];
        for(let j=0;j<8;j++){
          if(!thin&&!bright&&!boss&&j%4===3)continue;
          const note=chord[figure[j]]+(j===3&&thin?12:0);
          play('harp',note,pos(j*2),3,thin?.092:j%4?.048:.071,j%2?.45:-.46);
        }
        if(!thin||i>5){
          for(const j of boss?[0,6,8,14]:[0,8]){
            play('drum',j===0?76:91,pos(j),2,j===0?.169:.116,-.08);
          }
          for(const j of boss?[4,7,11,12]:i%2?[6,12,15]:[6,12]){
            play('rim',j%4?158:139,pos(j),1.2,j%4?.049:.075,.26);
          }
          if(fill)for(const j of [10,13,14])play('rim',135+3*j,pos(j),1,.056,.14);
        }
      }
    }
    // Short, diffuse stereo room. Pre-roll with the end of the loop so the
    // closing chord rings into the opening bar without a jump in the tail.
    const delays=[887,1061,1327,1583].map(n=>new Float32Array(n));
    const [a,b,c,d]=delays;
    let ai=0,bi=0,ci=0,di=0,va=0,vb=0,vc=0,vd=0;
    for(let j=-rate*2;j<size;j++){
      const i=j<0?size+j:j;
      va+=.54*(a[ai]-va);vb+=.56*(b[bi]-vb);
      vc+=.49*(c[ci]-vc);vd+=.51*(d[di]-vd);
      const sum=(va+vb+vc+vd)*.5;
      a[ai]=left[i]+.69*(va-sum);b[bi]=right[i]+.69*(vb-sum);
      c[ci]=-left[i]+.69*(vc-sum);d[di]=right[i]+.69*(vd-sum);
      if(++ai===a.length)ai=0;if(++bi===b.length)bi=0;
      if(++ci===c.length)ci=0;if(++di===d.length)di=0;
      if(j>=0){left[i]+=.17*(va-vc+vd);right[i]+=.17*(vb+vc+vd);}
    }
    return {left,right,rate,bpm};
  }

  // Smoothly swap loops. Each track keeps its playhead through a pause or retry.
  // Pre-render during page setup, outside input handling and combat.
  const prepared=new Map();
  function preload(){
    prepared.set('city',render(false));
    prepared.set('boss',render(true));
  }
  function player(ctx){
    const clips=new Map();
    let active=null;
    function clip(name){
      if(!clips.has(name)){
        const {left,right}=prepared.get(name)||render(name==='boss');
        prepared.delete(name);
        const buffer=ctx.createBuffer(2,left.length,rate);
        buffer.copyToChannel(left,0);buffer.copyToChannel(right,1);
        clips.set(name,{buffer,offset:0});
      }
      return clips.get(name);
    }
    function set(name,quiet=false){
      const target=(name==='boss'?.105:.11)*(quiet?.25:1);
      if(active?.name===name){
        if(active&&active.level!==target){
          active.gain.gain.setTargetAtTime(target,ctx.currentTime,.05);
          active.level=target;
        }
        return;
      }
      const song=name?clip(name):null;
      const now=ctx.currentTime;
      if(active){
        const {source,gain,track,start}=active;
        track.offset=(track.offset+now-start)%track.buffer.duration;
        gain.gain.setTargetAtTime(0,now,.023);
        source.stop(now+.15);
        active=null;
      }
      if(!song)return;
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      source.buffer=song.buffer;source.loop=true;
      gain.gain.setValueAtTime(0,now);gain.gain.setTargetAtTime(target,now,.044);
      source.connect(gain).connect(ctx.destination);
      source.onended=()=>{source.disconnect();gain.disconnect();};
      source.start(now,song.offset);
      active={name,source,gain,level:target,start:now,track:song};
    }
    return {set,prepare:clip,get current(){return active?.name||null;}};
  }
  return {render,player,preload};
})();
if(typeof module!=='undefined')module.exports=PeachMusic;
