// An encore spends the original move's live projectile or its remaining movement.
const tricks={
 broth:['加醋','把余汤一次泼出去！每剩一次烫伤换 65% 伤害，范围扩大，立刻把人酸飞。'],
 post:['改地址','邮戳亮起后再按，把收件地址改成你脚下。改完赶紧让开，或者叫个快递等他！'],
 pepper:['爆米花','引爆空中的辣椒，炸到周围一圈。只有七成伤害，但弹过一次就能强击飞。'],
 tide:['搭便车','跳到飞行的泡泡上，借力升空并恢复一次空中跳跃。泡泡会破，不能再困人。'],
 shot:['追叶','再按一次，瞬移到飞叶处横扫并消耗飞叶。若已打中过一次，横扫会强击飞；不再按则让它飞回来打第二段。'],
 rise:['坠击','上升后再按可俯冲，落地震起附近敌人，追加 60% 伤害。只有主岛能接住俯冲！'],
 dash:['挑飞','冲锋中再按，急停上挑并把身边的敌人挑上天，伤害为普通冲撞的 85%。'],
 frost:['冰墙','再按，消耗冰弹，在弹道下方的平台立起冰墙 2.4 秒。敌人触碰会受冻，自己碰到则弹起。'],
 blink:['换位','爆炸前再按，和分身换位，把爆炸留在刚才站的位置。'],
 vortex:['引爆','0.35 秒后再按可提前引爆，范围扩大到 200，伤害降至 75%。'],
 nova:['飞震','蓄力时再按，把震荡中心推向前方 195 距离，伤害降至 85%。'],
 spring:['遥爆','离开花朵后再按，远程弹飞周围的敌人；花朵随之消失。']
}
function canEncore(u,k){
 if(!tricks[k]||u.stun>0||u.roll>0||u.hp<=0||u.diving)return false
 if(k==='broth')return objects.find(o=>o.owner===u&&o.type===k&&o.hits<3&&o.life>0&&o.age>.3&&!o.used)
 if(k==='post')return objects.find(o=>o.owner===u&&o.type===k&&o.mark&&!o.used&&o.life>.25)
 if(k==='rise')return u.plunge>0&&u.plunge<.8&&!u.floor
 if(k==='dash')return u.rush>0
 return objects.find(o=>o.life>0&&o.type===k&&o.owner===u&&!o.used&&
   o.age>=(k==='vortex'?.35:k==='spring'?.3:.075)&&
   (k!=='shot'||(o.hits||0)<2))
}
function afterimages(u,x,y){
 const steps=Math.max(2,Math.min(9,Math.ceil(Math.hypot(u.x-x,u.y-y)/31)))
 for(let i=0;i<steps;i++){
  const f=i/steps
  objects.push({ghost:u.im,x:u.x+(x-u.x)*f,y:u.y+(y-u.y)*f,life:.12+.14*f,dir:u.dir})
 }
}
function replayMove(u,b,k){
 const active=canEncore(u,k)
 if(!active)return false
 let range=0,mult=1,finish=false,x=u.x,y=u.y
 switch(k){
  case 'burrow':active.life=0;break
  case 'orbit':{
   let count=0
   for(const star of objects)if(star.owner===u&&star.type===k&&star.life>0){
    star.used=true;star.dir=u.dir;star.release=star.age+.095*count++;star.life=1.55
   }
   break
  }
  case 'post':
   active.used=true;active.x=x;active.y=y-43;music.effect('ready');break
  case 'broth':
   range=213;x=active.x;y=active.y;mult=.65*(3-active.hits);finish=true
   active.used=true;active.hits=3;active.life=0
   for(let j=0;j<36;j++)objects.push({x,y:y-20,vx:Math.random()*1300-650,vy:-Math.random()*650,color:j%2?'#b4ff35':'#ffe962',life:.37})
   music.effect('shatter');break
  case 'pepper':
   x=active.x;y=active.y+43;mult=.7;range=122;finish=active.bounces>0;active.life=0;break
  case 'tide':
   afterimages(u,active.x,active.y)
   u.x=active.x;u.y=active.y;u.k=0;u.v=-620;u.air=1;u.hang=0;u.floor=null
   active.life=0;pulse(u.x,u.y,'tide',88,'#73edff');music.effect('spring');break
  case 'shot':case 'blink':{
   const nx=active.x,ny=active.y+43
   afterimages(u,nx,ny)
   if(k==='shot'){
    active.life=0;range=119;finish=!!active.hits
   }else{
    active.used=true;active.x=x;active.y=y-43
   }
   x=u.x=nx;y=u.y=ny;u.k=u.v=0;u.floor=null;u.hang=0;u.inv=Math.max(u.inv,.1)
   break
  }
  case 'dash':
   u.k=u.rush=0;u.v=-520;u.floor=null;u.air=Math.max(u.air,1);mult=.85;range=143;break
  case 'rise':
   u.diving=true;u.plunge=0;u.k=0;u.v=1160;break
  case 'frost':{
   const floor=floors.filter(([l,r,y])=>l<=active.x&&r>=active.x&&y>=active.y).sort((a,b)=>a[2]-b[2])[0]
   if(!floor)return false
   active.wall=true;active.used=true;active.life=2.4;active.y=floor[2]
   break
  }
  case 'nova':
   active.used=true;active.x+=195*active.dir;active.mult=.85;break
  case 'vortex':
   active.used=true;active.mult=.75;active.life=.045;break
  case 'spring':
   active.life=0;x=active.x;y=active.y;range=152;break
 }
 if(range){
  pulse(x,y-43,k,range,u.color)
  if(Math.hypot(b.x-x,b.y-y)<range&&damage(u,b,k,mult,finish)&&k==='dash'){
   b.v=-815;b.k*=.35
  }
 }
 u.lock=.21;fx(u,tricks[k][0]+'！','#ffec56',u.y-99)
 music.effect(k==='shot'||k==='blink'?'blink':k==='dash'?'rise':'rush',2*u.x/width-1)
 return true
}
function iceArt(o){
 ctx.save()
 ctx.globalAlpha=Math.min(1,o.life*4)
 for(let j=-1;j<=1;j++){
  const x=o.x+j*24,n=j===0?13:9
  for(let i=0;i<n;i++){
   const w=Math.min(16,(n-i)*4),y=o.y-8*i-8
   ctx.fillStyle='#30385e';ctx.fillRect(x-w-3,y-3,w*2+6,11)
   ctx.fillStyle='#46bbef';ctx.fillRect(x-w,y,w*2,8)
   ctx.fillStyle='#b0ffff';ctx.fillRect(x-w,y,w,8)
   if(i%6===3){ctx.fillStyle='white';ctx.fillRect(x-w,y,w+4,6)}
  }
 }
 ctx.restore()
}
function followLabel(u,i){
 let k=u.moves[i][1]
 return canEncore(u,k)?tricks[k][0]:''
}
function showEncore(u,side){
 let i=u.moves.findIndex(([,k])=>canEncore(u,k))
 if(i<0)return
 const bind=side&&localDuel?'1234':'JKLI'
 const x=Math.max(82,Math.min(width-82,u.x)),y=Math.max(108,u.y-137)
 const word=side&&!localDuel?'CPU':bind[i]+' 再按·'+followLabel(u,i)
 if(side&&!localDuel)return
 text(word,x,y,'#ffe457',20)
}
