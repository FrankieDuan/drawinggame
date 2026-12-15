const oddities=[
 {name:'绯巾星猫',title:'星空猫',src:'starcat.png',sketch:'starcat-sketch.png',color:'#ad91ff',stats:[4,6,3,7],
 desc:'系红围巾的星空猫。三颗星绕身，分身模仿普攻，织一张星网困住对手。',
 moves:[['星爪拍','hit'],['环星轮','orbit'],['镜中影','echo'],['织夜天网','loom']]},
 {name:'蓝鲸邮差',title:'鲸鱼邮局',src:'whale.png',sketch:'whale-sketch.png',color:'#54edff',stats:[4,5,3,8],
 desc:'背着整座邮局的鲸鱼。盖章把人寄回原地，再让快递箱从天上砸下来。',
 moves:[['尾鳍拍','hit'],['退回原址','post'],['泡泡航线','tide'],['快递空投','parcel']]},
 {name:'火锅章鱼',title:'火锅章鱼',src:'pot.png',sketch:'pot-sketch.png',color:'#ff7632',stats:[7,6,5,2],
 desc:'住在麻辣锅里的章鱼，用面条卷人、吐辣椒，再把擂台煮沸。',
 moves:[['触手连拍','hit'],['拉面套索','noodle'],['辣椒跳豆','pepper'],['全场开锅','broth']]}
]
const oddSkills={
 post:[5.6,10,'回溯','收件人就是你！信封命中盖章，<strong>1.6 秒后寄回原地</strong>。准点闪避或开盾可以拒收。'],
 tide:[4.4,12,'浮空','吹个泡泡把人装进去 0.55 秒。趁没破补一拳，<strong>把人当香槟塞弹上天</strong>。'],
 parcel:[9,14,'空投','三件包裹，货到痛付。<strong>认邮戳不认人</strong>，没盖章才投向对手和两侧。箭头预警约 0.6 秒，最多砸中两箱。'],
 noodle:[4,11,'拉人','拉面师傅今天拉人。面条够到约 430 距离，<strong>把对手拽到你面前</strong>。开好锅再下筷！'],
 pepper:[3.7,14,'弹射','一弹微辣，二弹变态辣。每弹一次多 25% 伤害，<strong>弹两次后命中强击飞</strong>。'],
 broth:[9,8,'煮沸','原地开锅 3 秒，每 0.55 秒烫一次，<strong>烫满三次自动出锅</strong>。跳出汤面就安全。']
}
const oddArt={post:'shot',tide:'frost',parcel:'garden',noodle:'dash',pepper:'nova',broth:'vortex'}
function oddCast(k,u,b,spawn){
 const mark=objects.find(o=>o.type==='post'&&o.mark&&o.owner===u)
 switch(k){
  case 'post':spawn(.94);break
  case 'tide':spawn(1.5);break
  case 'noodle':spawn(.43);break
  case 'pepper':spawn(2.7,{speed:-285,bounces:0});break
  case 'broth':spawn(3,{y:u.y,heat:.25,hits:0});break
  case 'parcel':{
   const load={hits:0}
   for(let j=0;j<3;j++)spawn(.62+.36*j,{x:(mark?mark.x:b.x)+[0,-122,122][j],y:mark?mark.y+43:b.y,load})
   break
  }
 }
}
function oddUpdate(o,dt){
 const {type:k,owner:a,target:b}=o
 const near=(r=52)=>Math.hypot(o.x-b.x,o.y-b.y+43)<r
 if(k==='post'&&o.mark){
  if(o.life<=0){
   if(b.roll>0||b.inv>0||b.shield>0)fx(b,'拒收！')
   else{
    afterimages(b,o.x,o.y+43)
    Object.assign(b,{x:o.x,y:o.y+43,k:0,v:0,stun:.12,rush:0,hang:0,floor:null,diving:false,plunge:0})
    fx(b,'退回原址！','#ffed65');music.effect('blink')
   }
  }
  return
 }
 if(k==='broth'){
  o.heat-=dt
  if(o.heat<=0&&o.hits<3&&Math.abs(b.x-o.x)<175&&Math.abs(b.y-o.y)<75){
   o.heat=.55
   if(damage(a,b,k,1,o.hits===2)){o.hits++;if(o.hits<3)b.k*=.25}
  }
  return
 }
 if(k==='parcel'){
  if(o.life<=0){
   if(Math.abs(o.x-b.x)<91&&b.y<=o.y+55&&o.load.hits<2&&damage(a,b,k,1,o.load.hits===1))o.load.hits++
   pulse(o.x,o.y-30,k,80,a.color);music.effect('heavy')
  }
  return
 }
 if(k==='noodle'){
  if(o.caught){
   if(b.roll>0||b.inv>0||a.stun>0){o.life=0;return}
   b.x+=(a.x+o.dir*82-b.x)*Math.min(1,dt*18)
   b.y+=(a.y-b.y)*Math.min(1,dt*15)
   b.v=b.k=0;o.x=b.x;o.y=b.y-44
   return
  }
  o.x+=o.dir*1020*dt
 }else if(k==='pepper'){
  const old=o.y;o.speed+=1180*dt;o.y+=o.speed*dt;o.x+=o.dir*357*dt
  const f=floors.find(([l,r,h])=>o.x>=l&&o.x<=r&&old<h&&o.y>=h)
  if(f){
   if(o.bounces>=2){o.life=0;return}
   o.bounces++;o.speed=-428;o.y=f[2]-1;music.effect('spring')
  }
 }else{
  o.x+=o.dir*dt*(k==='post'?760:349)
  if(k==='tide')o.y-=dt*(38+118*o.age)
 }
 if(!near(k==='tide'?71:55))return
 if(!damage(a,b,k,1+(o.bounces||0)*.25,o.bounces===2)){o.life=0;return}
 switch(k){
  case 'post':
   o.mark=true;o.life=1.6;o.x=b.x;o.y=b.y-43;fx(b,'已盖章！');break
  case 'noodle':
   o.caught=true;o.life=.22;b.stun=.33;music.effect('rush');break
  case 'tide':
   o.life=0;b.bubble=.55;b.stun=.55;b.k=42*o.dir;break
  default:o.life=0
 }
}
function oddDraw(o){
 const {x,y,type:k,life,age}=o
 function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
 const ink='#211c3c',white='#fffde5',red='#ff4b39',gold='#ffcd26',blue='#64edff'
 if(k==='post'){
  if(o.mark){
   circle(x,y,58,blue);circle(x,y,49,'#307fdd')
   text(life.toFixed(1),x,y-60,white,22)
  }
  box(x-26,y-18,52,36,ink);box(x-22,y-14,44,28,white)
  for(let j=-4;j<=4;j++)box(x+j*5-2,y-4*Math.abs(j),6,5,red)
 }else if(k==='tide'){
  circle(x,y,32,blue);box(x-15,y-19,13,7,white);circle(x-38*o.dir,y+16,9,blue)
 }else if(k==='noodle'){
  let a=o.owner,n=Math.max(12,Math.ceil(Math.abs(x-a.x)/5))
  for(let j=0;j<=n;j++){
   let t=j/n,dx=a.x+(x-a.x)*t,dy=a.y-40+(y-a.y+40)*t+10*Math.sin(t*24+time*12)
   box(dx,dy,9,10,ink);box(dx,dy+2,9,5,gold)
  }
  circle(x,y,23,gold)
 }else if(k==='pepper'){
  box(x-19,y-15,38,31,ink);box(x-15,y-11,30,23,red);box(x-8,y-20,11,11,'#44b431')
  box(x-7,y-7,7,6,white);box(x+10,y+5,15,6,red)
  if(o.bounces)text('+'+o.bounces*25+'%',x,y-28,gold,18)
 }else if(k==='broth'){
  box(x-168,y-9,336,12,ink);box(x-165,y-16,330,12,red)
  for(let i=0;i<21;i++){
   const h=5+Math.round(12*(Math.sin(age*12+i)+1))
   box(x-167+i*16,y-13-h,17,h,red);box(x-167+i*16,y-13-h,15,6,gold)
   if(i%3===0)box(x-167+i*16,y-23-h,6,6,gold)
  }
 }else if(k==='parcel'){
  if(life>.66)return
  const top=y-55-Math.pow(life/.62,1.35)*(y-80)
  box(x-61,y-7,122,7,red);text('▼',x,y-22,red)
  box(x-40,top,80,58,ink);box(x-35,top+5,70,48,'#d5894c')
  box(x-35,top+5,70,16,gold);box(x-7,top+5,14,48,white);box(x+9,top+26,18,14,red)
 }
}
