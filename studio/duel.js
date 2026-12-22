// Both seats use the same combat actions with separate physical keys.
const actionKeys='adwsjkliuo'
const layoutsByName={
 split:[['a','d','w','s','f','g','h','t','r','y'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','j','k','l','i','u','o']],
 classic:[['a','d','w','s','j','k','l','i','u','o'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','1','2','3','4','5','6']]
}
let keyLayout='split'
try{if(localStorage.getItem('brawl-duel-keys')==='classic')keyLayout='classic'}catch{}
const keyLabel=k=>({'ArrowLeft':'←','ArrowRight':'→','ArrowUp':'↑','ArrowDown':'↓'}[k]||k.toUpperCase())
function seatKeys(side){return layoutsByName[localDuel?keyLayout:'classic'][side]}
function skillKeys(side){return seatKeys(side).slice(4,8).map(keyLabel).join('')}
function layoutSelect(){
 return '<label class="key-layout">按键方案 <select id="keyLayout"><option value="split">左右分区键盘</option><option value="classic">经典键位</option></select></label>'
}
function bindLayoutSelect(refresh){
 const select=$('#keyLayout')
 select.value=keyLayout
 select.onchange=()=>{
  keyLayout=select.value
  try{localStorage.setItem('brawl-duel-keys',keyLayout)}catch{}
  refresh()
 }
}
function keySummary(side){
 const k=seatKeys(side).map(keyLabel)
 return k.slice(0,4).join(' ')+' 移动 · '+k.slice(4,8).join(' ')+' 招式 · '+k[8]+' 闪避 · '+k[9]+' 回场'
}

let duelReady=[false,false],duelSeat=0,duelScore=[0,0]
function resetDuel(){duelReady=[false,false];duelScore=[0,0];duelSeat=0}
function seatHero(side){return side?enemy:player}
function setSeatHero(side,hero){
 if(side)enemy=hero;else player=hero
 duelReady[side]=false
 updateActors()
}
function duelRoster(){return Array.from(new Set([...collection,...heroes,player,enemy]))}
function duelRoom(){
 const roster=duelRoster()
 const seats=[player,enemy].map((h,i)=>{
  const ready=duelReady[i],keys=seatKeys(i).map(keyLabel)
  return '<section class="seat seat-'+i+'" data-seat="'+i+'" aria-label="'+(i+1)+'P 选角">'+
   '<div class="seat-head"><b>'+(i+1)+'P</b><span class="seat-status">'+(ready?'已准备':'选角中')+'</span></div>'+
   '<div class="seat-portrait"><img alt=""><div><h3>'+h.name+'</h3><small></small></div></div>'+
   '<div class="seat-stats">'+['生命','攻击','防御','速度'].map((n,j)=>'<span>'+n+' <strong>'+[h.hp,...h.stats.slice(1)][j]+'</strong></span>').join('')+'</div>'+
   '<div class="seat-moves">'+h.moves.map(([n,k],j)=>'<span>'+badge(k)+'<kbd>'+skillKeys(i)[j]+'</kbd>'+n+'</span>').join('')+'</div>'+
   '<div class="seat-actions"><button data-inspect="'+i+'">招式 / 造型</button><button data-draw="'+i+'">画个斗士</button><button data-ready="'+i+'" class="'+(ready?'':'gold')+'" aria-pressed="'+ready+'">'+(ready?'取消准备':'准备！')+'</button></div>'+
   '<small class="seat-hint">'+keys[0]+' / '+keys[1]+' 选人 · '+keys[4]+' 确认准备</small></section>'
 }).join('')
 show('双人擂台', '<div id="duelRoom"><div class="duel-seats">'+seats+'</div><div class="duel-roster-head"><div class="seat-tabs"><button data-pick-seat="0" aria-pressed="'+(duelSeat===0)+'">为 1P 选人</button><button data-pick-seat="1" aria-pressed="'+(duelSeat===1)+'">为 2P 选人</button></div><button id="duelRandom">'+icon('dice')+'随机斗士</button></div><div id="duelRoster" class="roster">'+roster.map((h,i)=>'<button data-duel-fighter="'+i+'"><img alt=""><span>'+h.name+'</span><span class="seat-markers">'+[player,enemy].map((g,j)=>g===h?'<b class="marker-'+j+'">'+(j+1)+'P</b>':'').join('')+'</span></button>').join('')+'</div><button id="jobStatus" hidden></button><div class="duel-bottom">'+layoutSelect()+'<button id="duelGo" class="gold" '+(duelReady.every(Boolean)?'':'disabled')+'>选择地图 · 三局两胜 '+(duelReady.every(Boolean)?'↵':'('+duelReady.filter(Boolean).length+'/2)')+'</button></div></div>',lobby)
 document.querySelectorAll('.seat-portrait img').forEach((im,i)=>setPortrait(im,seatHero(i),i))
 document.querySelectorAll('.seat-portrait small').forEach((el,i)=>el.textContent=seatHero(i).look)
 document.querySelectorAll('[data-duel-fighter] img').forEach((im,i)=>setPortrait(im,roster[i]))
 document.querySelectorAll('[data-duel-fighter]').forEach((b,i)=>b.onclick=()=>{setSeatHero(duelSeat,roster[i]);duelRoom()})
 document.querySelectorAll('[data-pick-seat]').forEach((b,i)=>b.onclick=()=>{duelSeat=i;duelRoom()})
 document.querySelectorAll('[data-inspect]').forEach((b,i)=>b.onclick=()=>details(seatHero(i),i))
 document.querySelectorAll('[data-draw]').forEach((b,i)=>b.onclick=()=>upload(false,i))
 document.querySelectorAll('[data-ready]').forEach((b,i)=>b.onclick=()=>toggleReady(i))
 $('#duelRandom').onclick=()=>{
  const pool=roster.filter(h=>h!==seatHero(duelSeat))
  setSeatHero(duelSeat,pool[Math.floor(Math.random()*pool.length)]);duelRoom()
 }
 $('#duelGo').onclick=()=>{duelScore=[0,0];chooseStage(duelRoom)}
 bindLayoutSelect(duelRoom)
 workshop.update()
}
function toggleReady(side){
 duelReady[side]=!duelReady[side]
 if(duelReady[side])music.effect('ready',side?.5:-.5)
 duelRoom()
}
function duelSelectKey(e){
 if(!localDuel||!modal.open||!$('#duelRoom')||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select,input,textarea')||e.repeat)return false
 if(e.key==='Enter'&&duelReady.every(Boolean)){$('#duelGo').click();return true}
 const k=e.key.length===1?e.key.toLowerCase():e.key
 for(let i=0;i<2;i++){
  const keys=seatKeys(i),index=keys.indexOf(k)
  if(index===4){toggleReady(i);return true}
  if(index===0||index===1){
   if(!duelReady[i]){
    const roster=duelRoster(),next=roster.indexOf(seatHero(i))+(index===0?-1:1)
    setSeatHero(i,roster[(next+roster.length)%roster.length]);duelSeat=i;duelRoom()
   }
   return true
  }
 }
 return false
}
const roundNumber=()=>duelScore[0]+duelScore[1]+1
function updateRoundScore(round=roundNumber()){
 const el=$('#roundScore');el.hidden=!localDuel
 if(localDuel)el.innerHTML='<span class="marker-0">'+duelScore[0]+'</span><small>第 '+round+' 局</small><span class="marker-1">'+duelScore[1]+'</span>'
}
function duelResult(){
 const draw=units.every(u=>!u.stock),winner=units[0].stock?0:1
 const round=roundNumber()
 if(!draw)duelScore[winner]++
 updateRoundScore(round)
 const finished=duelScore.some(s=>s>=2)
 const title=draw?'双方淘汰 · 平局':(winner+1)+'P '+(finished?'赢下对决！':'赢下本局！')
 const stats=units.map((u,i)=>'<div class="result-seat marker-'+i+(!draw&&i===winner?' winner':'')+'"><b>'+(i+1)+'P · '+u.name+'</b><img alt=""><span>有效伤害 <strong>'+u.damageDone+'</strong></span><span>击倒 <strong>'+u.knockouts+'</strong></span><span>最高连击 <strong>'+u.bestHits+'</strong></span>'+(partyActive?'<span>彩墨星 <strong>'+u.starsTaken+'</strong></span><span>极限闪避 <strong>'+u.perfectDodges+'</strong></span>':'')+'</div>').join('')
 function result(){
  show(title,'<div id="duelResult"><div class="result-score"><span class="marker-0">'+duelScore[0]+'</span><b>:</b><span class="marker-1">'+duelScore[1]+'</span></div><small>本局 '+Math.ceil(time)+' 秒 · '+(draw?'本局重赛':finished?'三局两胜 · 对决结束':'三局两胜')+'</small><div class="result-stats">'+stats+'</div><button class="gold" id="nextRound">'+(finished?'再打一场':draw?'重赛':'下一局')+' · '+maps[stage].name+'</button><div class="row"><button id="changeStage">换地图</button><button id="changeFighters">重新选角</button></div><button id="back">返回大厅</button></div>',lobby)
  document.querySelectorAll('.result-seat img').forEach((im,i)=>setPortrait(im,seatHero(i),i))
  $('#nextRound').onclick=()=>{if(finished)duelScore=[0,0];start()}
  $('#changeStage').onclick=()=>chooseStage(result,()=>{if(finished)duelScore=[0,0]},finished)
  $('#changeFighters').onclick=()=>{lobby();duelRoom()}
  $('#back').onclick=lobby
 }
 result()
 music.switchTo('result');music.effect(draw?'ready':finished?'win':'roundWin')
}
