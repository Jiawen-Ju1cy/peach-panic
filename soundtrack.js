'use strict';
// Render the soundtrack without a browser, a sound card, or any dependencies.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {render}=require('./music');
const city=render(),boss=render(true),rate=city.rate;
const gap=rate*.45,frames=city.left.length+gap+boss.left.length;
const out=Buffer.alloc(44+frames*4);
out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);
out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(2,22);
out.writeUInt32LE(rate,24);out.writeUInt32LE(rate*4,28);out.writeUInt16LE(4,32);
out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(frames*4,40);
function append(name,song,start,level){
  const n=song.left.length;
  let peak=0,rms=0;
  assert.equal(n,song.right.length);
  for(let i=0;i<n;i++){
    const fade=Math.min(1,i/(rate*.012),(n-i-1)/(rate*1.45));
    const l=song.left[i]*level,r=song.right[i]*level;
    peak=Math.max(peak,Math.abs(l),Math.abs(r));rms+=l*l+r*r;
    out.writeInt16LE(Math.round(l*fade*32767),44+4*(start+i));
    out.writeInt16LE(Math.round(r*fade*32767),46+4*(start+i));
  }
  rms=Math.sqrt(rms/(2*n));
  assert.ok(peak<1&&rms>.06&&rms<.25);
  console.log(name,song.bpm+' BPM',(n/rate).toFixed(2)+'s','peak',peak.toFixed(3),'rms',rms.toFixed(3));
}
append('Sunset (Pipes)',city,0,1.32);
append('Overdrive (Pipes)',boss,city.left.length+gap,1.2);
fs.writeFileSync(process.argv[2]||'PeachPanic-Pipes.wav',out,{flag:'wx'});
