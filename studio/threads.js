// The two sets also work independently on a player's generated fighter.
const signatures={
 silk:[4.8,12,'绊线','在脚下留一枚线轴，<strong>移动拉出最长 320 的丝线</strong>。0.3 秒后碰线的人会被缠住 0.58 秒。线轴保留 3 秒。'],
 echo:[6,6,'模仿','在前方 205 距离召出影子，持续 3 秒。<strong>你出普攻，它在原地同步出招</strong>，最多命中三次。试试从两边夹击。'],
 loom:[10,13,'囚笼','在对手两侧张网，0.6 秒后收紧。<strong>碰到边网会被弹回中间</strong>，最多两次。跳过网顶或闪避能逃走。'],
 orbit:[5,7,'环绕','三颗星绕身 3 秒，<strong>每颗都能独立命中</strong>。最后一颗有击飞效果，靠近或远攻由你决定。'],
 burrow:[5.4,15,'潜行','沿脚下平台潜行 0.5 秒，避开攻击，在边缘急停。<strong>从对手脚下钻出，把人顶飞</strong>。空中无法发动。'],
 stampede:[10,10,'奔袭','召唤三只小兽沿脚下高度冲过整片战场，<strong>最后一只撞飞对手</strong>。每只间隔 0.36 秒，跳上高台就能躲开。']
}
Object.assign(oddSkills,signatures)
Object.assign(oddArt,{silk:'spring',echo:'blink',loom:'garden',orbit:'shot',burrow:'rise',stampede:'dash'})
tricks.orbit=['流星','再按一次，剩余星星会依次沿你面对的方向飞出。']
tricks.burrow=['破土','提前钻出，适合近身突袭。']
function signatureCast(k,u,b,spawn){
 switch(k){
  case 'silk':spawn(3,{y:u.y-18});break
  case 'loom':spawn(3.2,{x:b.x,y:b.y,hits:0,next:.6});break
  case 'echo':spawn(3,{x:u.x+205*u.dir,hits:0});break
  case 'orbit':{
   const group={count:3}
   for(let i=0;i<3;i++)spawn(3,{index:i,group})
   break
  }
  case 'burrow':
   u.under=true;u.rush=u.k=0;u.lock=.5
   spawn(.5,{floor:u.floor,y:u.y});break
  case 'stampede':
   for(let i=0;i<3;i++)spawn(3.2,{delay:.3+.36*i,index:i,x:u.x-68*u.dir})
 }
}
function shadowPunch(a,b){
 const o=objects.find(o=>o.owner===a&&o.type==='echo'&&o.life>0)
 if(!o)return
 pulse(o.x,o.y,'hit',118,a.color,Math.sign(b.x-o.x)||a.dir)
 if(Math.hypot(o.x-b.x,o.y-b.y+43)<118&&damage(a,b,'echo')){
  b.k=230*(Math.sign(b.x-o.x)||a.dir)
  if(++o.hits===3)o.life=0
 }
}
function signatureUpdate(o,dt){
 const {type:k,owner:a,target:b}=o
 const gap=()=>Math.hypot(o.x-b.x,o.y-b.y+43)
 if(k==='silk'){
  const dx=a.x-o.x,dy=a.y-18-o.y
  const t=Math.min(1,320/(Math.hypot(dx,dy)||1))
  o.endX=o.x+dx*t;o.endY=o.y+dy*t
  const f=Math.max(0,Math.min(t,((b.x-o.x)*dx+(b.y-34-o.y)*dy)/(dx*dx+dy*dy||1)))
  if(o.age>.3&&Math.hypot(b.x-o.x-dx*f,b.y-34-o.y-dy*f)<39&&damage(a,b,k)){
   o.life=0;b.stun=.58;b.k=b.v=0;fx(b,'缠住了！')
  }
 }else if(k==='loom'){
  o.span=195-Math.min(1,Math.max(0,(o.age-.6)/2.35))*128
  if(o.age<o.next||Math.abs(Math.abs(b.x-o.x)-o.span)>28||b.y<o.y-127||b.y>o.y+62)return
  if(damage(a,b,k)){
   b.k=630*Math.sign(o.x-b.x);b.v=-234;o.next=o.age+.46
   fx(b,'回弹！');music.effect('spring')
   if(++o.hits===2)o.life=0
  }
 }else if(k==='orbit'){
  if(o.used){
   if(o.age<o.release)return
   o.x+=dt*710*o.dir
  }else{
   const angle=o.age*4.6+o.index*2*Math.PI/3
   o.x=a.x+Math.cos(angle)*97;o.y=a.y-45+Math.sin(angle)*49
  }
  if(o.age>.15&&gap()<51&&damage(a,b,k,1,o.group.count===1)){
   o.life=0;o.group.count--
  }
 }else if(k==='burrow'){
  const [l,r]=o.floor
  a.x=Math.min(r-4,Math.max(l+4,a.x+dt*560*o.dir))
  o.x=a.x;o.y=a.y
  if(o.life<=0||!floors.includes(o.floor)||a.floor!==o.floor){
   a.under=false;a.lock=.14;o.life=0
   a.v=-465;a.floor=null;a.air=1
   pulse(a.x,a.y-36,'rise',135,a.color)
   if(gap()<135&&damage(a,b,k,1,true)){b.v=-792;b.k*=.28}
  }
 }else if(k==='stampede'&&o.age>=o.delay){
  o.x+=dt*805*o.dir
  if(gap()<79&&damage(a,b,k,1,o.index===2)){
   o.life=0
   if(o.index!==2)b.k=130*o.dir
  }
 }
}
function signatureDraw(o){
 const {type:k,x,y,owner:a,age}=o
 const c=a.color
 const block=(x,y,w,h,tone)=>{ctx.fillStyle=tone;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
 ctx.save()
 if(k==='echo'){
  ctx.globalAlpha=.57;ctx.translate(x,y);ctx.scale(a.dir*(a.left?-1:1),1)
  ctx.drawImage(a.im,-49,-50,98,98)
  for(let i=0;i<6;i++)block(-45,i*14-37,90,3,c)
 }else if(k==='silk'){
  ctx.globalAlpha=age<.3?.45:1
  for(let i=0;i<57;i++)block(x+(o.endX-x)*i/56,y+(o.endY-y)*i/56,6,5,i%2?c:'#fff')
  circle(x,y,14,c)
 }else if(k==='loom'){
  ctx.globalAlpha=age<.6?.5:1
  for(let dir of [-1,1]){
   const px=x+dir*o.span
   block(px-5,y-130,10,150,'#311f57')
   for(let i=0;i<36;i++){
    let dx=Math.abs(i%12-6)*4
    block(px+dx-14,y-130+i*4,6,6,c)
    block(px-dx+8,y-130+i*4,6,6,'#ffef90')
   }
   circle(px,y-140,10,c)
  }
 }else if(k==='orbit'){
  for(let i=-4;i<=4;i++){
   let size=3*(5-Math.abs(i))
   block(x-size,y+i*5,2*size,6,'#462c74')
   block(x-size+3,y+i*5,2*size-6,5,i<0?'#fff799':c)
  }
  block(x-22,y-2,44,5,'#fff7ac')
 }else if(k==='burrow'){
  for(let i=0;i<15;i++)block(x-44+i*6,y-8-15*Math.abs(Math.sin(i+age*18)),9,11,i%2?'#c57342':'#ffda76')
 }else if(k==='stampede'&&age>o.delay-.3){
  ctx.translate(x,y+Math.round(Math.sin(age*28)*7));ctx.scale(o.dir,1)
  ctx.globalAlpha=age<o.delay?.45:1
  for(let j=-1;j<2;j++)block(-85,12*j,60,6,c)
  block(-36,-22,72,46,'#261b39');block(-30,-16,60,33,c)
  for(let i of [-1,1]){
   block(i*22-6,18,14,14,'#261b39');block(i*22-6,-31,13,14,'#fff4b3')
  }
  block(5,-10,8,11,'#261b39');block(16,1,25,13,'#ffad75')
 }
 ctx.restore()
}