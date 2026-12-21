const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {Game,stepTime,BLADE,groundSword}=require('./engine');
const pose=vm.runInNewContext(fs.readFileSync(require.resolve('./art.js'),'utf8')+'\nswordPose',{BLADE,groundSword,ink:'#000',clamp:(v,a,b)=>Math.min(b,Math.max(v,a))});
for(const hold of [false,true])for(const dir of [1,-1])for(const vx of [0,170])for(const moving of [false,true]){
  const g=new Game(),p=g.p,f=g.map.flags[0].f;
  g.foes=[];g.locals=[];g.center=-Infinity;
  if(moving){f.type='lift';f.amp=12;f.period=2.6;}
  Object.assign(p,{x:215,face:dir,vx:vx*dir});
  const rest=pose(p,0);assert.ok(Math.abs(rest.y+48*Math.sin(rest.angle))<.001);
  let contacts=0;
  for(let i=0;i<50;i++){
    g.tick({x:vx?dir:0,jump:i===0,hold});
    const s=pose(p,0);
    assert.ok(Number.isFinite(s.angle+s.x+s.y));
    if(!p.vault)continue;
    const x=p.x+dir*(s.x+48*Math.cos(s.angle)),y=p.y+s.y+48*Math.sin(s.angle);
    assert.ok(y<=f.y+.05,'blade penetrated launch surface');
    if(s.planted){
      assert.ok(Math.abs(x-p.vault.x)<.01&&Math.abs(y-f.y)<.01);
      contacts++;
    }
  }
  console.log(hold?'full':'tap',dir,vx,moving?'lift':'fixed',contacts);
  assert.ok(contacts>=(hold?3:1));
}
for(const action of ['hit','dash']){
  const g=new Game();
  g.tick({jump:true,hold:true});assert.ok(g.p.vault);
  g.tick({[action]:true});assert.equal(g.p.vault,null);
}
console.log('Vault poses and cancels passed.');
