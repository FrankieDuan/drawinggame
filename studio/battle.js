const canvas=$('#game'),ctx=canvas.getContext('2d'),held=new Set(),keys='jkli'
let units=[],objects=[],running=false,last=0,time=0,shake=0,width=1200,ground=510
let frame=0
const secondLabel=()=>localDuel?'2P':'CPU'
function duoHud(){
 $('#controls').hidden=localDuel
 $('#duo').innerHTML=localDuel?units.map((u,i)=>
  '<div class="duo-set"><b><strong>'+(i+1)+'P</strong><small>'+(i?'← ↑ ↓ →':'W A S D')+'</small></b>'+
  u.moves.map(([n,k],j)=>'<b class="duo-move"><label><kbd>'+(i?'1234':'JKLI')[j]+'</kbd>'+badge(k)+'</label><small>'+n+'</small></b>').join('')+
  '<b><small>'+(i?'5':'U')+' 闪避</small><small>'+(i?'6':'O')+' 回场</small></b></div>').join(''):''
}
function start(){

 modal.close();$('#home').hidden=true;$('#fight').hidden=false
 width=canvas.width=Math.min(1600,Math.max(680,innerWidth/innerHeight*720));canvas.height=720
 units=[player,enemy].map((h,i)=>({...h,x:width*(i?.75:.25),y:ground,v:0,k:0,dir:i?-1:1,hp0:h.hp,im:$(i?'#two img':'#one img'),cd:[0,0,0,2],lock:0,stun:0,shield:0,slow:0,air:0,run:0,rush:0}))
 $('#bars').innerHTML=units.map((u,i)=>'<div>'+(i?secondLabel():'1P')+' <strong>♥♥♥</strong> · '+u.name+'　<span></span><div class="bar"><div></div></div></div>').join('')
 document.querySelectorAll('#controls .skill').forEach(b=>b.remove())
 player.moves.forEach(([n,k],i)=>$('#controls').insertAdjacentHTML('beforeend','<button class="skill '+(i===3?'gold':'')+'" data-key="'+keys[i]+'"><kbd>'+keys[i].toUpperCase()+'</kbd>'+badge(k)+n+'<em></em></button>'))
 duoHud();setup();objects=[];time=0;shake=0;think=.65;resume();music.effect('start')
}
function resume(){music.switchTo(units.some(u=>u.stock===1)?'final':'fight');cancelAnimationFrame(frame);modal.close();running=true;held.clear();last=performance.now();frame=requestAnimationFrame(loop)}
function pause(){
 if(!running)return
 running=false;music.switchTo('pause')
 let info=localDuel?'<div class="roster"><button id="first">1P · '+player.name+'</button><button id="second">2P · '+enemy.name+'</button></div><div id="book">'+guide(player,'JKLI')+'</div>':guide(player,'JKLI')
 show('暂停中','<small>'+maps[stage].name+' · '+maps[stage].rule+'</small>'+music.controls()+info+'<div class="row"><button class="gold" id="resume">继续对战</button><button id="exit">返回大厅</button></div>',resume)
 if(localDuel){
  $('#first').onclick=()=>$('#book').innerHTML=guide(player,'JKLI')
  $('#second').onclick=()=>$('#book').innerHTML=guide(enemy,'1234')
 }
 $('#resume').onclick=resume;$('#exit').onclick=()=>{lobby()}
}
$('#start').onclick=chooseStage;$('#pause').onclick=pause;window.onblur=pause
function down(k){
 if(!running)return
 held.add(k)
 const side=k.startsWith('2:')?1:0
 let a=units[side]
 if(side)k=k.slice(2)
 if(k==='w')jump(a)
 if(k==='u'){a.run=movement(side);evade(a)}
 if(k==='o')leap(a)
 if(k==='s')drop(a)
 if(keys.includes(k))cast(a,units[1-side],keys.indexOf(k))
}
function movement(side){
 const prefix=side?'2:':''
 return Number(held.has(prefix+'d'))-Number(held.has(prefix+'a'))
}
const arrows={ArrowLeft:'a',ArrowRight:'d',ArrowDown:'s',ArrowUp:'w'}
function key(e){
 if(localDuel){
  const second=arrows[e.key]||({1:'j',2:'k',3:'l',4:'i',5:'u',6:'o'})[e.key]
  if(second)return '2:'+second
 }
 return arrows[e.key]||(e.key===' '?'w':e.key.toLowerCase())
}
window.onkeydown=e=>{if(!running)return;if(e.key==='Escape'){e.preventDefault();pause();return}e.preventDefault();if(!e.repeat)down(key(e))}
window.onkeyup=e=>held.delete(key(e))
$('#controls').onpointerdown=e=>{let b=e.target.closest('button');if(b){b.setPointerCapture(e.pointerId);down(b.dataset.key)}}
$('#controls').onlostpointercapture=e=>held.delete(e.target.dataset.key)
function jump(u){if(!u.under&&!u.diving&&u.air<2&&u.stun<=0){u.hang=0;u.grab=.4;u.floor=null;u.v=-706;u.air++;beep(300,.14,740)}}
function fx(u,t,color=u.color,y=u.y-145){objects.push({x:u.x,y,t,color,life:.65})}
function damage(a,b,type,mult=1,finisher=false){
 if(b.under||b.inv>0||b.roll>0||b.hp<=0)return false
 if(b.shield>0){
  music.effect('parry',2*b.x/width-1)
  if(b.shield>.7&&type!=='guard'){
   b.shield=0
   b.moves.forEach(([,m],i)=>{if(m==='dash')b.cd[i]=0})
   fx(b,'完美格挡！','#ffda48')
   damage(b,a,'guard')
  }
  return false
 }
 const burst=b.bubble>0&&type==='hit'
 const shatter=b.slow>0&&['hit','rise','dash'].includes(type)
 const spike=type==='hit'&&!a.floor&&a.y<b.y-30
 const heavy=burst||finisher||shatter||spike||['nova','rise','dash','guard','blink','vortex'].includes(type)||(type==='hit'&&a.combo===3)
 const dmg=Math.round((skills[type][1]*mult+(shatter?8:0))*a.power*(1-b.armor))
 b.hp=Math.max(0,b.hp-dmg)
 b.k=(Math.sign(b.x-a.x)||a.dir)*(heavy?780:210)*(1+1.5*(1-b.hp/b.hp0))
 b.v=spike?850:type==='rise'||type==='spring'?-690:heavy?-440:-156
 b.bubble=0;b.plunge=0;b.diving=false
 b.stun=heavy?.32:.14;b.hang=0;b.grab=.45;b.rush=0;freeze=heavy?.066:.028;shake=heavy?13:6
 if(type==='frost')b.slow=2
 if(shatter){b.slow=0;fx(b,'碎冰！','#77faff',b.y-184)}
 if(burst){b.v=-780;b.k*=.45;fx(a,'啵！升空！','#72ffff');music.effect('shatter')}
 if(spike)fx(a,'下砸！')
 fx(b,'−'+dmg,'#ffdf48');music.effect(shatter?'shatter':heavy?'heavy':'light',2*b.x/width-1)
 for(let j=0;j<16;j++)objects.push({x:b.x,y:b.y-60,vx:Math.random()*750-375,vy:Math.random()*700-420,color:j%2?a.color:'#fffbd1',life:.24})
 return true
}
function cast(u,b,i){
 if(u.under&&u.moves[i][1]!=='burrow')return
 if(i&&replayMove(u,b,u.moves[i][1]))return
 if(u.lock>0||u.cd[i]>0||u.stun>0||u.hp<=0||u.diving)return
 let [name,k]=u.moves[i],dist=Math.hypot(u.x-b.x,u.y-b.y)
 if(k==='burrow'&&(!u.floor||u.roll>0)){fx(u,'落地后潜行');return}
 if(i===0){shadowPunch(u,b);u.combo=u.chain>0?u.combo%3+1:1;u.chain=.76;if(u.combo===3)fx(u,'三连击！')}
 u.cd[i]=skills[k][0];u.lock=i===0?.21:.32;music.effect(oddArt[k]||k,2*u.x/width-1)
 if(i)fx(u,name)
 let spawn=(life,opts={})=>objects.push({x:u.x,y:u.y-43,dir:u.dir,color:u.color,life,age:0,owner:u,target:b,type:k,...opts})
 if(signatures[k])return signatureCast(k,u,b,spawn)
 if(oddSkills[k])return oddCast(k,u,b,spawn)
 switch(k){
  case 'guard':u.shield=1.1;break
  case 'spring':case 'heal':spawn(k==='spring'?4.3:4.8,{y:u.y});break
  case 'dash':u.rush=.42;u.k=u.dir*670;break
  case 'blink':
   spawn(1)
   u.inv=Math.max(.2,u.inv)
   u.x+=u.dir*Math.min(Math.abs(u.x-b.x)+66,210);break
  case 'shot':spawn(1.9,{leg:0});break
  case 'frost':spawn(1.4);break
  case 'vortex':spawn(1.5,{x:u.x+175*u.dir});break
  case 'storm':
   for(let j=0;j<3;j++)spawn(.48+j*.46,{index:j,locked:false});break
  case 'garden':{
   let cluster={hits:0}
   for(let j=0;j<3;j++)spawn(.26+j*.24,{x:u.x+(88+j*142)*u.dir,y:u.y,cluster})
   break
  }
  case 'nova':spawn(.62);break
  case 'rise':case 'hit':{
   let size=k==='rise'?164:135
   if(k==='rise'){u.plunge=.87;u.floor=null;u.v=-677;u.air=Math.max(1,u.air)}
   pulse(u.x,u.y-46,k,size,u.color,u.dir)
   if(dist<size&&damage(u,b,k)&&k==='rise')u.air=Math.max(0,u.air-1)
  }
 }
}
function pulse(x,y,type,size,color,dir=0){
 objects.push({x,y,dir,type,size,color,life:.24})
}
function updateSkill(o,dt){
 const {owner:a,target:b,type:k}=o
 o.age+=dt
 if(signatures[k])return signatureUpdate(o,dt)
 if(oddSkills[k])return oddUpdate(o,dt)
 const gap=u=>Math.hypot(o.x-u.x,o.y-u.y+43)
 if(o.wall){
  const near=u=>Math.abs(u.x-o.x)<60 &&u.y>=o.y-106&&u.y<=o.y+40
  if(near(b)&&b.roll<=0&&b.inv<=0){
   damage(a,b,'frost');o.life=0;music.effect('shatter')
  }else if(near(a)&&o.life<2.22){
   a.v=-816;a.air=1;a.floor=null;o.life=0;music.effect('spring')
  }
  return
 }
 if(k==='shot'||k==='frost'){
  if(k==='shot'&&o.age>=.55){
   o.leg=1
   const d=gap(a)
   if(d<24){o.life=0;return}
   o.x+=(a.x-o.x)*dt*760/d;o.y+=(a.y-43-o.y)*dt*760/d
  }else o.x+=o.dir*650*dt
  if(gap(b)<56&&(k==='frost'||o.struck!==o.leg)){
   if(damage(a,b,k))o.hits=(o.hits||0)+1;o.struck=o.leg
   if(k==='frost')o.life=0
  }
  return
 }
 if(k==='heal'||k==='spring'){
  if(o.life>4)return
  const on=u=>Math.abs(u.x-o.x)<48&&Math.abs(u.y-o.y)<42&&u.v>=0
  if(on(b)&&b.roll<=0){
   if(k==='spring')damage(a,b,k)
   else fx(b,'踩碎！')
   o.life=0
  }else if(on(a)){
   if(k==='heal'){let amount=Math.min(20,a.hp0-a.hp);a.hp+=amount;fx(a,'+'+amount,'#98ff51')}
   else {a.v=-830;a.air=1;a.floor=null;fx(a,'弹跳！')}
   o.life=0;beep(480,.19,920)
  }
  return
 }
 if(k==='storm'&&!o.locked&&o.life<=.48){o.locked=true;o.x=b.x;o.y=b.y}
 if(k==='vortex'&&gap(b)<265&&b.roll<=0&&b.inv<=0){
  b.x+=(o.x-b.x)*dt*3.3
  b.v-=Math.max(-600,Math.min(2400,(b.y-o.y-43)*32))*dt
 }
 if(o.life>0)return
 let hit=false,size=0
 if(k==='storm'){music.effect('storm',2*o.x/width-1);hit=Math.abs(b.x-o.x)<62;size=62}
 if(k==='garden'){hit=Math.abs(b.x-o.x)<98&&b.y>o.y-170&&b.y<o.y+55&&o.cluster.hits<2;size=98}
 if(k==='vortex'||k==='nova'||k==='blink'){
  size={vortex:o.used?200:155,nova:250,blink:145}[k];hit=gap(b)<size
 }
 pulse(o.x,o.y,k,size,o.color)
 if(hit&&damage(a,b,k,o.mult||1,(k==='storm'&&o.index===2)||(k==='garden'&&o.cluster.hits===1))&&o.cluster)o.cluster.hits++
}
const atlas=new Image()
atlas.src='icons.png'
function stamp(k,x,y,s){
 ctx.drawImage(atlas,iconIndex.indexOf(oddArt[k]||k)*24,0,24,24,Math.round(x-s/2),Math.round(y-s/2),s,s)
}
function circle(x,y,r,c,dir=0){
 ctx.fillStyle=c
 let span=dir?1:Math.PI
 for(let t=-span;t<=span;t+=4/Math.max(5,r)){
  let dx=r*Math.cos(t)*(dir||1),dy=r*Math.sin(t)
  ctx.fillRect(4*Math.round((x+dx)/4)-4,4*Math.round((y+dy)/4)-4,8,8)
 }
}
function skillArt(o){
 if(o.owner&&signatures[o.type])return signatureDraw(o)
 if(o.owner&&oddSkills[o.type]){oddDraw(o);return}
 if(o.wall){iceArt(o);return}
 const {type:k,x,y,life,color}=o
 ctx.save()
 if(!o.owner){
  if(k==='storm'){
   for(let j=0;j<ground+22;j+=8){
    let drift=8*Math.round(2*Math.sin(j*.058)+Math.random())
    ctx.fillStyle='#5846cf';ctx.fillRect(x+drift-14,j,36,8)
    ctx.fillStyle='#fff868';ctx.fillRect(x+drift-7,j,22,8)
    ctx.fillStyle='white';ctx.fillRect(x+drift,j,9,8)
   }
  }else if(k==='garden'){
   for(let j=-1;j<2;j++)stamp(k,x+j*47,y-69+(j?30:0),j?90:152)
  }else{
   const r=o.size*(1-life*3)
   circle(x,y,r,color,k==='hit'?o.dir:0)
   circle(x,y,r*.86,'#ffffcf',k==='hit'?o.dir:0)
   if(k!=='hit')stamp(k,x,y,68)
  }
 }else if(k==='shot'||k==='frost'){
  ctx.translate(x,y)
  if(k==='shot')ctx.rotate(Math.floor(o.age*16)*Math.PI/4)
  stamp(k,0,0,52)
 }else if(k==='storm'){
  if(o.locked){
   ctx.fillStyle='#ffd13455';ctx.fillRect(x-60,0,120,ground+10)
   stamp(k,x,122,56);text('!',x,y+21,'#ff693c',34)
  }
 }else if(k==='garden'||k==='spring'||k==='heal'){
  ctx.globalAlpha=k==='garden'&&life>.26||life>4?.48:1
  stamp(k,x,y-22,52)
 }else{
  let radius={vortex:155,blink:145,nova:250}[k]
  ctx.globalAlpha=.65;circle(x,y,radius,color)
  if(k==='blink')ctx.drawImage(o.owner.im,x-48,y-46,96,96)
  if(k==='vortex')for(let j=0;j<16;j++){
   let t=o.age*7+j*.39,r=40+j*12
   ctx.fillStyle=j%2?'#774bde':'#edd4ff';ctx.fillRect(x+Math.round(r*Math.cos(t)),y+Math.round(r*Math.sin(t)),12,12)
  }
  ctx.globalAlpha=1;stamp(k,x,y,k==='vortex'?93:52)
 }
 ctx.restore()
}
let floors,think=0,flash='',flashTime=0,freeze=0
function setup(){
 floors=layout()
 for(let u of units)Object.assign(u,{stock:3,bubble:0,plunge:0,floor:groundAt(u.x),dodge:0,roll:0,inv:0,returning:false,combo:0,chain:0,hang:0,grace:0,grab:0})
 flashTime=freeze=0
}
function leap(u){
 if(u.under||u.diving||u.stun>0||u.returning||u.roll>0)return
 u.v=-735;u.k=(stage&&!groundAt(u.x)&&u.x>floors[0][1]&&u.x<floors[1][0]?(u.run||Math.sign(u.x-width/2)||u.dir):Math.sign(width/2-u.x))*680;u.returning=true;u.floor=null;u.air=2;u.hang=0
 fx(u,'回场');beep(340,.22,1000)
}
function evade(u){
 if(u.under||u.diving||u.stun>0||u.dodge>0||u.hang>0)return
 u.roll=.22;u.dodge=1.55;u.k=(u.run||-u.dir)*590;u.v=0;u.lock=.24;u.rush=0;beep(390,.15,100)
}
function out(u){

 u.stock--;u.bubble=0;u.diving=false;u.plunge=0;if(u.stock===1)music.switchTo('final');shake=19;flashTime=1.1
 flash=(u===units[0]?'1P':secondLabel())+(u.hp<=0?' 被击倒！':' 出界！')
 beep(580,.38,66)
 objects=objects.filter(o=>!o.owner)
 for(const f of units)f.under=false
 Object.assign(u,{hp:u.hp0,inv:1.75,stun:0,shield:0,slow:0,lock:0,v:0,k:0,roll:0,rush:0,hang:0,dodge:0,chain:0,returning:false,air:0,floor:null,x:width*(u===units[0]?.25:.75),y:180,cd:[0,0,0,2]})
}
function cpu(b,a,dt){
 let dx=a.x-b.x,r=Math.abs(dx),[l,h]=stage?[floors[0][0],floors[1][1]]:floors[0]
 think-=dt
 if(b.hang>0){if(b.hang<.59)jump(b);return}
 if(b.x<l+16||b.x>h-16){
  b.run=Math.sign(width/2-b.x)
  if(b.v>=0&&b.y>ground-24){
   if(b.air<2)jump(b)
   else leap(b)
  }
  return
 }
 b.run=r>87?Math.sign(dx):0
 if(stage&&b.run&&b.floor?.[2]===ground&&!groundAt(b.x+b.run*26))jump(b)
 if(stage&&!b.floor&&!groundAt(b.x)){
  // Cross the gap before chasing the opponent or starting another attack.
  const toward=Math.sign(dx)||b.dir
  b.run=r>72?toward:(Math.sign(b.x-width/2)||toward)
  if(b.v>=0&&b.y>ground-94){
   if(b.air<2)jump(b)
   else leap(b)
  }
  return
 }
 if(b.floor?.crack&&b.floor.crack-time<.35)jump(b)
 if(b.floor&&groundAt(b.x)&&b.floor[2]!==ground&&a.y>b.y+75&&r<110)drop(b)
 if(b.plunge>0&&a.y>b.y+90&&r<123&&b.x>l+40&&b.x<h-40){
  replayMove(b,a,'rise');return
 }
 if(think>0)return
 think=.23+Math.random()*.42
 if(r>160&&replayMove(b,a,"orbit"))return
 if(r<85&&replayMove(b,a,"burrow"))return
 if(r<192&&replayMove(b,a,'broth'))return
 if(r>197&&replayMove(b,a,'post'))return
 if(b.rush>0&&r<140&&replayMove(b,a,'dash'))return
 if(r>250&&replayMove(b,a,'nova'))return
 if(r<120&&replayMove(b,a,'blink'))return
 if(objects.some(o=>o.type==='shot'&&o.owner===b&&Math.abs(o.x-a.x)<80&&o.x>l&&o.x<h)&&replayMove(b,a,'shot'))return
 if(a.y<b.y-90&&r<320)jump(b)
 if(r<160&&a.lock>0&&Math.random()<.23){evade(b);return}
 let valid=b.moves.map((m,i)=>i).filter(i=>b.cd[i]<=0&&r<({echo:355,silk:250,burrow:b.floor?375:-1,orbit:510,noodle:460,broth:162,pepper:640,tide:358,hit:116,dash:280,nova:215,rise:139,guard:210,spring:150,vortex:410,blink:135,garden:430,heal:b.hp<b.hp0-15?700:-1}[b.moves[i][1]]||790))
 if(valid.length)cast(b,a,valid[Math.floor(Math.random()*valid.length)])
}
function drop(u){
 if(u.under||u.diving)return
 if(u.hang>0){u.hang=0;u.grab=.55}
 if(u.floor?.[2]===ground)return
 u.floor=null;u.y+=4;u.v=Math.max(580,u.v)
}
function move(u,other,dt){
 for(let k of ['bubble','plunge','lock','stun','slow','shield','rush','roll','inv','dodge','chain','grab','grace'])u[k]-=dt
 u.cd=u.cd.map(v=>v-dt)
 let [l,h]=stage?[floors[0][0],floors[1][1]]:floors[0]
 u.dir=Math.sign(other.x-u.x)||u.dir
 if(u.under)return
 if(u.hang>0){
  u.hang-=dt
  if(u.hang>0)return
  u.grab=.6
 }
 let prev=u.y
 u.x+=dt*(u.k+(u.roll>0||u.stun>0||u.rush>0?0:u.run*u.speed*(u.slow>0?.42:1)))
 if(u.rush>0&&Math.hypot(other.x-u.x,other.y-u.y)<95){damage(u,other,'dash',u.rush<.21?1.4:1);u.rush=0;u.k=0}
 if(u.rush<=0&&u.roll<=0)u.k*=Math.exp(-dt*(u.stun>0?3.1:7))
 if(u.bubble>0){u.v=-215;u.y+=u.v*dt}
 else if(u.diving){u.y+=1160*dt}
 else if(u.roll<=0){u.v=Math.min(930,u.v+1740*dt);u.y+=u.v*dt}
 let floor=floors.find(([x,z,y],i)=>(!u.diving||y===ground)&&u.x>=x&&u.x<=z&&prev<=y&&u.y>=y&&u.v>=0)
 if(floor){
  u.y=floor[2]
  if(u.diving){
   u.diving=false;u.lock=.21;shake=10
   pulse(u.x,u.y-22,'rise',172,u.color)
   music.effect('heavy',2*u.x/width-1)
   if(Math.hypot(other.x-u.x,other.y-u.y)<172)damage(u,other,'rise',.6)
  }
  u.plunge=0;u.v=0;u.air=0;u.returning=false;u.grace=.08
 }else if(u.grace<=0&&u.air===0)u.air=1
 u.floor=floor
 if(!u.diving&&!floor&&u.v>0&&u.stun<=0&&u.grab<=0&&u.y>ground+7&&u.y<ground+85&&!u.run&&
    (u.x<l&&u.x>l-31||u.x>h&&u.x<h+31)){
  u.hang=.88;u.v=u.k=0;u.y=ground+57;u.air=1;u.returning=false;u.grab=1.65
  fx(u,'W 起跳')
 }
}
function tick(dt){
 let [a,b]=units
 time+=dt;stageTick(dt);shake=Math.max(0,shake-78*dt);flashTime-=dt
 a.run=movement(0)
 if(held.has('j'))cast(a,b,0)
 if(localDuel){
  b.run=movement(1)
  if(held.has('2:j'))cast(b,a,0)
 }else cpu(b,a,dt)
 move(a,b,dt);move(b,a,dt)
 if(Math.abs(a.y-b.y)<65&&Math.abs(a.x-b.x)<72&&!a.under&&!b.under&&a.roll<=0&&b.roll<=0&&!a.hang&&!b.hang){
  let push=(72-Math.abs(a.x-b.x))*(Math.sign(a.x-b.x)||1)*.5
  a.x+=push;b.x-=push
 }
 for(let o of objects){
  o.life-=dt
  if(o.owner){updateSkill(o,dt);continue}
  o.x+=(o.vx||0)*dt;o.y+=(o.t?-88:o.vy||0)*dt
 }
 objects=objects.filter(o=>o.life>0)
 for(let u of units)if(u.stock>0&&(u.x<-42||u.x>width+42||u.y>710||u.y<-55||u.hp<=0))out(u)
}
function text(s,x,y,c,size=27){
 ctx.textAlign='center';ctx.font='1000 '+size+'px sans-serif';ctx.lineWidth=7;ctx.strokeStyle='#1d1c38';ctx.strokeText(s,x,y);ctx.fillStyle=c;ctx.fillText(s,x,y)
}

function paint(){
 ctx.clearRect(0,0,width,720);ctx.imageSmoothingEnabled=false;ctx.save();ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake)
 drawStage()
 if(flashTime>0)text(flash,width/2,125,'#ffee60',34)
 units.forEach((u,i)=>{
  const ratio=u.im.naturalWidth/Math.max(1,u.im.naturalHeight)
  let h=Math.min(103,132/Math.max(.1,ratio))+Math.sin(time*(u.run?21:5))*4,w=ratio*h
  if(u.diving||u.rush>0){
   for(let j=0;j<5;j++){
    ctx.fillStyle=j%2?'#fff9af':u.color
    ctx.fillRect(u.x+(u.diving?j*12-24:-Math.sign(u.k)*30),u.y-72+(u.diving?0:j*14),u.diving?7:-Math.sign(u.k)*(75+j%3*24),u.diving?-70-j%3*28:7)
   }
  }
  ctx.fillStyle='#163c4a88';ctx.beginPath();if(u.floor){ctx.ellipse(u.x,u.y,48,7,0,0,7);ctx.fill()}
  ctx.save();if(u.roll>0||u.inv>0&&Math.floor(time*10)%2)ctx.globalAlpha=.46;ctx.translate(u.x,u.y);ctx.scale((u.orig?u.left:i)?-u.dir:u.dir,1);ctx.rotate(u.stun>0?.28:u.lock>0?.15:0)
  ctx.filter=u.stun>0?'brightness(2)':u.im.style.filter||'none'
  if(!u.under)ctx.drawImage(u.im,-w/2,-h,w,h);ctx.restore()
  if(u.bubble>0)circle(u.x,u.y-44,64,'#6df4ff')
  if(u.shield>0||u.slow>0)stamp(u.shield>0?'guard':'frost',u.x+39,u.y-102,36)
  if(u.shield>0||u.slow>0)circle(u.x,u.y-45,63,u.shield>0?'#fff686':'#7bffff')
  text(i?secondLabel():'1P',u.x,u.y-111,i?'#ff8682':'#a1efff',22)
  let hud=$('#bars').children[i];hud.querySelector('strong').textContent='♥'.repeat(u.stock)+'♡'.repeat(3-u.stock);hud.querySelector('span').textContent=u.hp+' / '+u.hp0;hud.querySelector('.bar div').style.width=u.hp/u.hp0*100+'%'
 })
 for(let o of objects){
  ctx.fillStyle=o.color
  if(o.ghost){
   ctx.save();ctx.globalAlpha=o.life*1.75;ctx.translate(o.x,o.y);ctx.scale(o.dir,1)
   ctx.drawImage(o.ghost,-48,-96,96,96);ctx.restore()
  }
  else if(o.t)text(o.t,o.x,o.y-28,o.color)
  else if(o.owner||o.size)skillArt(o)
  else ctx.fillRect(o.x,o.y,10,10)
 }
 units.forEach(showEncore)
 ctx.restore()
 if(time<.7)text('开战！',width/2,240,'#ffdb44',58)
 if(localDuel){
  document.querySelectorAll('.duo-move').forEach((el,i)=>{
   const u=units[i>>2],j=i%4,cd=u.cd[j]
   const follow=followLabel(u,j)
   el.classList.toggle('follow',!!follow)
   el.classList.toggle('cool',cd>0&&!follow)
   el.querySelector('small').textContent=follow||(cd>0?cd.toFixed(1)+'s':u.moves[j][0])
  })
  return
 }
 document.querySelectorAll('#controls em').forEach((e,i)=>{
  const v=units[0].cd[i],follow=followLabel(units[0],i)
  e.parentElement.classList.toggle('follow',!!follow)
  e.textContent=follow||(v>0?v.toFixed(1):'')
  e.style.height=follow?'100%':Math.max(0,100*v/skills[player.moves[i][1]][0])+'%'
 })
}
function loop(t){
 if(!running)return
 let dt=Math.min(.05,(t-last)/1000);last=t
 if(freeze>0)freeze-=dt
 else {while(dt>0){let n=Math.min(dt,1/120);tick(n);dt-=n}}
 paint()
 $('#controls [data-key="u"]').style.opacity=units[0].dodge>0?.45:1
 $('#controls [data-key="o"]').style.opacity=units[0].returning?.45:1
 if(units.some(u=>!u.stock)){
  running=false;let win=units[0].stock>0
  show(localDuel?(units.every(u=>!u.stock)?'平局':win?'1P 胜利！':'2P 胜利！'):win?'胜利！':'挑战失败','<img><p>'+Math.ceil(time)+' 秒 · '+(units.every(u=>!u.stock)?'双方同时出界':(win?player:enemy).name+' 获胜')+'</p><button id="retry" class="gold">再来一局 · 选地图</button><button id="back">返回大厅</button>',lobby)
  $('article img').src=(win?player:enemy).src;$('#retry').onclick=chooseStage;$('#back').onclick=lobby;music.switchTo('result');music.effect(win||localDuel?'win':'loss')
 }else frame=requestAnimationFrame(loop)
}
