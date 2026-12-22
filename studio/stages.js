const maps=[
 {name:'蒸笼夜市',scene:'market',base:'bamboo',tile:'tray',rule:'蒸笼轮流喷气。跟着升起的托盘抢高处，或踩着蒸汽直上顶层。',hint:'看到白汽，准备起飞！'},
 {name:'月光末班车',scene:'moon',base:'station',tile:'carriage',rule:'左右站台彻底断开。跳上列车横穿深谷，错过车顶就得靠二段跳。',hint:'跳上车顶，列车会带你走'},
 {name:'碎岛花园',scene:'sky',base:'island',tile:'ledge',rule:'两岛之间的三块草桥一踩就裂，1 秒后坠落，3 秒后长回来。可以故意踩断追兵的路。',hint:'草桥发红就快跳！'}
]
const mapImage={}
for(const m of maps)for(let k of [m.scene,m.base,m.tile]){
 const im=new Image();im.src=k+'.png';mapImage[k]=im
}
let stage=0
function chooseStage(back=lobby,beforeStart=()=>{},allowRules=true){
 show('选择对战地图',(allowRules?ruleChoice():'<small>'+ (battleRule==='party'?'彩墨乱斗':'经典对战')+' · 本场规则</small>')+maps.map((m,i)=>'<button data-stage="'+i+'" class="mapTile"><img src="'+m.scene+'.png" alt=""><span><b>'+m.name+'</b><small>'+m.rule+'</small></span></button>').join('')+'<button id="randomStage">随机地图</button>',back)
 if(allowRules)bindRuleChoice()
 function select(i){stage=i;beforeStart();start()}
 document.querySelectorAll('[data-stage]').forEach(button=>button.onclick=()=>select(Number(button.dataset.stage)))
 if($('#randomStage'))$('#randomStage').onclick=()=>select(Math.floor(Math.random()*maps.length))
}
let bridge=[]
function layout(){
 bridge=[]
 const layouts=[
  [[.12,.88,510],[.13,.32,375],[.68,.87,375],[.39,.61,259]],
  [[.08,.365,510],[.635,.92,510],[.1,.36,392],[.64,.9,265]],
  [[.10,.32,510],[.68,.90,510],[.18,.34,364],[.66,.82,364]]
 ]
 const platforms=layouts[stage].map(([l,r,y])=>[width*l,width*r,y])
 if(stage===2){
  for(let i=0;i<3;i++){
   const tile=[width*(.32+.12*i),width*(.44+.12*i),ground]
   tile.fragile=true
   bridge.push(tile);platforms.push(tile)
  }
 }
 return platforms
}
function groundAt(x){
 return floors.find(([l,r,y])=>y===ground&&x>=l&&x<=r)
}
function moveDeck(deck,x,y){
 const dx=x-deck[0],dy=y-deck[2]
 for(const u of units)if(u.floor===deck&&u.v===0){u.x+=dx;u.y+=dy}
 for(const o of objects)if(o.owner&&['heal','spring','broth'].includes(o.type)&&Math.abs(o.y-deck[2])<2&&o.x>=deck[0]&&o.x<=deck[1]){
  o.x+=dx;o.y+=dy
 }
 deck[0]=x;deck[1]+=dx;deck[2]=y
}
function bridgeTick(){
 for(const tile of bridge){
  if(tile.grow){
   if(time>=tile.grow){tile.grow=0;floors.push(tile);music.effect('ready')}
  }else if(tile.crack&&time>=tile.crack){
   tile.grow=time+3;tile.crack=0
   floors.splice(floors.indexOf(tile),1)
   music.effect('shatter')
   for(let i=0;i<20;i++)objects.push({x:tile[0]+(tile[1]-tile[0])*Math.random(),y:ground+10,vx:120*Math.random()-60,vy:70+Math.random()*350,color:i%2?'#834832':'#aff336',life:.56})
  }else if(!tile.crack&&units.some(u=>u.floor===tile)){
   tile.crack=time+1;music.effect('warning',2*((tile[0]+tile[1])/2)/width-1)
  }
 }
}
function steam(){
 const cycle=Math.floor(time/5)
 return {cycle,x:width*[.5,.245,.755][cycle%3],phase:time%5}
}
function stageTick(dt){
 if(stage===2)return bridgeTick()
 if(stage===1){
  for(let i=2;i<=3;i++){
   const x=(.37+(i===2?-1:1)*Math.cos(time*.89)*.27)*width
   moveDeck(floors[i],x,floors[i][2])
  }
  return
 }
 for(let i=1;i<=2;i++)moveDeck(floors[i],floors[i][0],380+77*Math.sin(time*1.4+(i-1)*Math.PI))
 const {cycle,x,phase}=steam()
 if(phase>=2.45&&phase-dt<2.45)music.effect('warning',2*x/width-1)
 if(phase>=3.8&&phase-dt<3.8)music.effect('rush')
 if(phase>=3.8&&phase<4.38){
  for(let u of units){
   if(u.under||u.vent===cycle||u.y<ground-80||u.y>ground+1||Math.abs(u.x-x)>73||u.roll>0||u.shield>0||u.inv>0)continue
   u.vent=cycle;u.diving=false;u.bubble=0;u.v=-944;u.floor=null;u.air=1
   fx(u,'出锅！','#fff98e');music.effect('spring')
  }
 }
}
function drawStage(){
 const m=maps[stage]
 for(const deck of floors){
  const [x,z,y]=deck,base=y===ground&&!deck.fragile
  const jitter=deck.crack?Math.round(3*Math.sin(time*54)):0
  ctx.drawImage(mapImage[base?m.base:m.tile],x+jitter,y,z-x,base?(stage===2?127:103):(stage===1?46:35))
  if(deck.fragile){
   ctx.fillStyle=deck.crack?'#ff452c':'#fff2a3'
   ctx.fillRect(x+3,y,z-x-6,6)
   if(deck.crack){
    const cx=(x+z)/2
    text('!',cx,y+55,'#ff6440',26)
    ctx.fillStyle='#562844'
    for(let j=0;j<7;j++)ctx.fillRect(cx+(j%3)*5,y+j*5,7,6)
    ctx.fillStyle='#ff5824';ctx.fillRect(x,y+34,(z-x)*(deck.crack-time),6)
   }
  }
 }
 for(const tile of bridge)if(tile.grow){
  ctx.globalAlpha=.4;ctx.fillStyle='#bcfa66'
  for(let x=tile[0];x<tile[1]-10;x+=14)ctx.fillRect(x,ground+3,7,5)
  ctx.globalAlpha=1;text((tile.grow-time).toFixed(1),(tile[0]+tile[1])/2,ground+33,'#d2ff94',18)
 }
 if(time<2.6)text(m.name+' · '+m.hint,width/2,143,'#fff5a5',22)
 if(stage===1){
  for(let i=0;i<30;i++){
   const px=(width+170-(time*110+i*119)%(width+220))
   ctx.fillStyle='#b7edff88';ctx.fillRect(px,105+(i*73)%480,9,3)
  }
 }else if(stage===0){
  const {x,phase}=steam()
  const firing=phase>=3.8&&phase<4.38
  ctx.fillStyle='#492243';ctx.fillRect(x-73,ground,146,14)
  ctx.fillStyle=phase>2.45?'#ff5d40':'#ffc53e'
  for(let i=-5;i<=5;i++)ctx.fillRect(x+12*i,ground+2,6,9)
  if(phase>2.45&&phase<4.38){
   if(!firing)text('▲ 要开锅啦！',x,ground-82,'#ffdc45',22)
   for(let j=0;j<34;j++){
    const py=(phase*2.6+j*.15)%1
    ctx.globalAlpha=(1-py)*.83
    ctx.fillStyle=j%2?'#fff9d8':'#ffddd6'
    const size=12+Math.floor(py*26)
    ctx.fillRect(x-70+(j*39)%128,ground-py*(firing?280:65)-size,size,size)
   }
   ctx.globalAlpha=1
  }
  for(let j=0;j<14;j++){
   ctx.fillStyle='#ffd66a';ctx.fillRect((j*131+time*18)%width,600-((time*31+j*113)%430),5,5)
  }
 }
}
