'use strict';
const skies=[];
function skyline(map,left,top,t){
  const pos=left+235;
  let zone=0;
  while(map.zones[zone+1]&&pos>=map.zones[zone+1].x)zone++;
  function layer(n,alpha){
    const sky=skies[n]??=buildCity(n);
    const offset=Math.round(28+23*Math.sin(left/2350));
    c.globalAlpha=alpha;
    c.drawImage(sky,-offset,Math.round(-12-clamp(top*.008,-12,17)),696,390);
  }
  const mix=clamp((pos-map.zones[zone].x)/610,0,1);
  if(zone&&mix<1)layer(zone-1,1);
  layer(zone,zone?mix:1);
  c.globalAlpha=.55;
  for(let i=0;i<3;i++){
    const x=700-((t*8+left*.038+161+i*14)%790),y=84+Math.sin(i*4)*6+Math.cos(t*.8+i)*3;
    const h=Math.sin(t*4+i)*1.8,col=palettes[zone][7];
    line(x-4,y-h,x,y+1,col);line(x,y+1,x+4,y-h,col);
  }
  c.globalAlpha=1;
}
