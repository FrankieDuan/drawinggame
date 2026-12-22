// Shared optional battle rules, using the existing world coordinates and hit detection.
let battleRule='party',partyActive=false,inkStar=null,nextInkAt=0,finalClash=false
const inkArt=new Image()
inkArt.src='star.png'
try{if(localStorage.getItem('brawl-rule')==='classic')battleRule='classic'}catch{}

function ruleChoice(){
 return '<div class="rule-picker"><div class="rule-buttons"><button data-rule="party" aria-pressed="false">✦ 彩墨乱斗</button><button data-rule="classic" aria-pressed="false">经典对战</button></div><small id="ruleDescription"></small></div>'
}
function bindRuleChoice(){
 const buttons=document.querySelectorAll('[data-rule]')
 function render(){
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rule===battleRule)))
  $('#ruleDescription').textContent=battleRule==='party'?'抢彩墨星强化下一击；在攻击到来的瞬间闪避，可获得反击机会。':'三条命，依靠角色招式和地形取胜。'
 }
 buttons.forEach(b=>b.onclick=()=>{
  battleRule=b.dataset.rule
  try{localStorage.setItem('brawl-rule',battleRule)}catch{}
  render()
 })
 render()
}
function resetRumble(){
 partyActive=battleRule==='party';inkStar=null;nextInkAt=3.8;finalClash=false
 $('#fight').classList.remove('final-clash')
 $('#rumbleStatus').hidden=!partyActive
 for(const u of units)Object.assign(u,{inkUntil:0,counterUntil:0,inkLaunch:null,dodgeRewarded:false,starsTaken:0,perfectDodges:0})
}
function inkPosition(){return {x:width/2,y:ground-(stage===1?145:56)}}
function inkDelay(){return finalClash?7:10}
function updateRumble(){
 if(!finalClash&&units.every(u=>u.stock===1)){
  finalClash=true;$('#fight').classList.add('final-clash')
  flash='最后一命 · 决胜！';flashTime=1.5
  music.switchTo('final');music.effect('finalClash')
  if(!inkStar)nextInkAt=Math.min(nextInkAt,time+2.5)
 }
 if(!partyActive)return
 if(!inkStar&&time>=nextInkAt){
  inkStar={...inkPosition(),availableAt:time+.35,expires:time+7}
  music.effect('inkSpawn')
 }
 if(!inkStar)return
 if(time>=inkStar.expires){inkStar=null;nextInkAt=time+inkDelay();return}
 if(time<inkStar.availableAt)return
 const candidates=units.filter(u=>u.stock>0&&u.hp>0&&!u.under&&u.inv<=0&&u.inkUntil<=time)
  .map(u=>({u,d:Math.hypot(u.x-inkStar.x,u.y-45-inkStar.y)})).filter(c=>c.d<60).sort((a,b)=>a.d-b.d)
 if(!candidates.length||candidates.length===2&&Math.abs(candidates[0].d-candidates[1].d)<1)return
 const u=candidates[0].u
 u.inkUntil=time+8;u.starsTaken++
 fx(u,'彩墨爆发 · 下一击！','#ffe858',u.y-162)
 impactBurst(inkStar.x,inkStar.y,'#ffdb42',true)
 music.effect('inkPickup',2*u.x/width-1)
 inkStar=null;nextInkAt=time+inkDelay()
}
function perfectDodge(a,b,type){
 if(!partyActive||a===b||b.dodgeRewarded||b.roll<.11||b.inv>0||b.hp<=0||b.under||skills[type][1]<=0)return
 b.dodgeRewarded=true;b.counterUntil=time+2.5;b.perfectDodges++
 fx(b,'极限闪避！','#84faff',b.y-152)
 impactBurst(b.x,b.y-46,'#81eeff',false)
 music.effect('perfectDodge',2*b.x/width-1)
}
function rumbleReward(a){
 const ink=partyActive&&a.inkUntil>time,counter=partyActive&&a.counterUntil>time
 if(ink)a.inkUntil=0
 if(counter)a.counterUntil=0
 return {ink,counter,mult:ink&&counter?1.35:ink?1.25:counter?1.2:1}
}
// Apply after skill-specific pulls or stuns, so the prize really launches the target.
function applyInkLaunch(u){
 if(!u.inkLaunch)return
 const {dir,power}=u.inkLaunch
 u.inkLaunch=null
 u.bubble=0;u.plunge=0;u.diving=false;u.floor=null;u.hang=0
 u.k=(Math.sign(u.k)||dir)*Math.max(Math.abs(u.k),power)
 u.v=Math.min(u.v,-520);u.stun=Math.max(u.stun,.34)
 for(const o of objects)if(o.type==='noodle'&&o.target===u&&o.caught)o.life=0
}
function drawInk(){
 if(!partyActive||countdown>0||koScene)return
 const waiting=!inkStar&&nextInkAt-time<=1.25
 if(!waiting&&!inkStar)return
 const {x,y}=inkStar||inkPosition(),bob=inkStar?Math.sin(time*6)*7:0
 ctx.save();ctx.globalAlpha=waiting?.55:1
 circle(x,y+bob,35+Math.sin(time*8)*5,'#fff2a1')
 circle(x,y+bob,43,'#faab37')
 if(inkArt.naturalWidth)ctx.drawImage(inkArt,x-27,y+bob-27,54,54)
 else text('✦',x,y+bob+10,'#ffdf45',50)
 if(inkStar){
  ctx.fillStyle='#30203b';ctx.fillRect(x-32,y+bob+44,64,6)
  ctx.fillStyle='#ffcf40';ctx.fillRect(x-32,y+bob+44,64*Math.max(0,(inkStar.expires-time)/7),6)
 }
 text(waiting?'彩墨星 即将出现':'彩墨星',x,y+bob-48,'#fff2a1',20);ctx.restore()
}
function updateRumbleHud(){
 const status=$('#rumbleStatus')
 status.hidden=!partyActive||countdown>0||!!koScene
 if(!status.hidden){
  const label=inkStar?'✦ 争抢彩墨星！':'✦ 彩墨星 '+Math.max(0,Math.ceil(nextInkAt-time))+'s'
  if(status.textContent!==label)status.textContent=label
  status.classList.toggle('available',!!inkStar)
 }
 units.forEach(u=>{
  const el=$('#bars').children[u.side].querySelector('.combat-perks')
  const ink=partyActive&&!koScene&&u.stock>0&&u.inkUntil>time,counter=partyActive&&!koScene&&u.stock>0&&u.counterUntil>time
  el.children[0].hidden=!ink;el.children[1].hidden=!counter
  if(ink)el.children[0].textContent='✦ 彩墨 '+Math.ceil(u.inkUntil-time)+'s'
  if(counter)el.children[1].textContent='反击 '+Math.ceil(u.counterUntil-time)+'s'
  el.hidden=!ink&&!counter
 })
}
