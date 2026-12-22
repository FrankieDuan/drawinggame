const $=s=>document.querySelector(s),modal=$('dialog'),art=$('article')
const icons={pad:'M3 5h18v3h2v12h-5l-3-4H9l-3 4H1V8h2zm3 3v2H4v2h2v2h2v-2h2v-2H8V8zm9 3v2h2v-2zm3-3v2h2V8z',up:'M2 3h20v18H2zm3 3v11l5-6 4 5 2-2 3 3V6zm9 2h3v3h-3z',play:'M5 2v20l16-10z',pen:'M2 17v5h5L18 11l-5-5zm13-13 5 5 3-3-5-5z',dice:'M2 2h20v20H2zm3 3v4h4V5zm10 0v4h4V5zm-5 5v4h4v-4zm-5 5v4h4v-4zm10 0v4h4v-4z',sound:'M1 9h5l7-6v18l-7-6H1zm15-2 2 2v6l-2 2zm4-4 3 4v10l-3 4z',mute:'M1 9h5l7-6v18l-7-6H1zm15-1 3 3 3-3 2 2-3 3 3 3-2 2-3-3-3 3-2-2 3-3-3-3z'}
const icon=k=>'<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="'+icons[k]+'"/></svg>'
document.querySelectorAll('i').forEach(i=>i.innerHTML=icon(i.dataset.i))
music.init()
function show(title,body,close=()=>modal.close()){
 $('h2').textContent=title;art.innerHTML=body;$('#close').onclick=close
 modal.oncancel=e=>{e.preventDefault();close()}
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
function make(name,src,color,stats,moves,look=''){
 let [h,a,d,s]=stats
 return {name,src,color,stats,moves,look,hp:80+h*8,power:.7+.06*a,armor:.04*d,speed:175+s*21}
}
const heroes=[
 ...[oddities[1],oddities[2],oddities[0]].map(o=>make(o.name,o.src,o.color,o.stats,o.moves,o.desc)),
 make('芽芽史莱姆','slime.png','#27ffac',[5,4,4,7],[['弹弹撞','hit'],['回旋飞叶','shot'],['果冻跃','rise'],['荆棘巡游','garden']]),
 make('烈角牛头人','bull.png','#ff7530',[6,7,5,2],[['铁拳','hit'],['潜岩突袭','burrow'],['金角反震','guard'],['群兽奔腾','stampede']]),
 make('雷尾猫','cat.png','#52deff',[3,8,2,7],[['电爪','hit'],['雷影替身','blink'],['雷光绊线','silk'],['三重落雷','storm']],'牵着电线跑，绊住对手后召来落雷。'),
 make('紫电牛王','bull.png','#ae71fd',[4,5,4,7],[['雷拳','hit'],['霜角','frost'],['电光冲撞','dash'],['极寒漩涡','vortex']])]
let player=heroes[0],enemy=heroes[1],localDuel=false
function setMode(){
 $('#mode').innerHTML=icon('pad')+(localDuel?'双人同屏':'人机对战')+' ⇄'
 $('#mode').title='切换人机 / 双人模式'
 $('#two strong').textContent=localDuel?'2P':'CPU'
 $('#two img').alt=localDuel?'第二位玩家角色':'电脑角色'
 $('#start').innerHTML=icon('play')+(localDuel?'双人擂台':'开始对战')
 $('#upload').innerHTML=icon('pen')+(localDuel?'双人选角':'画个斗士')
}
$('#mode').onclick=()=>{localDuel=!localDuel;resetDuel();setMode()}
setMode()
function setPortrait(im,h,side){
 im.src=h.src
 im.style.scale=side!=null&&h.orig&&!!h.left!==!!side?'-1 1':''
 const tint=heroes.indexOf(h)===6?'hue-rotate(122deg)':''
 im.style.filter=tint
}
function updateActors(){
 for(let [i,h] of [player,enemy].entries()){
  const id=i?'#two':'#one'
  $(id+' span').textContent=h.name;setPortrait($(id+' img'),h,i)
 }
}
function lobby(){
 music.switchTo('lobby')
 resetDuel()
 modal.close();$('#home').hidden=false;$('#fight').hidden=true
 updateActors()
}
$('#help').onclick=()=>show('玩法说明','<p>每人 3 条命，出界、坠落或血量归零丢 1 条。血量越低，被击飞越远！</p><p><b>彩墨乱斗</b> · 抢彩墨星强化下一击；攻击接触前精准闪避可获得短暂反击机会。选地图时也可选择经典对战。</p><div class="list"><kbd>移动</kbd>左右移动，自动朝向对手<kbd>跳跃</kbd>跳跃 / 二段跳<kbd>下落</kbd>穿过小平台，空中快速下落<kbd>闪避</kbd>可配合方向键，躲开攻击<kbd>回场</kbd>向场内飞跃回场，落地后重置<kbd>普攻</kbd>按住三连击，第三段击飞<kbd>招式</kbd>两招角色技能与必杀技<kbd>Esc</kbd>暂停</div><p>1P · '+keySummary(0)+'</p>'+(localDuel?'<p>2P · '+keySummary(1)+'</p><small>双方准备后开始三局两胜对决，按键方案可在选角时切换。</small>':'<small>点右上角模式按钮可切换双人同屏。</small>')+'<button class="gold" onclick="modal.close()">知道了</button>')
function details(h,side=0){
 workshop.opened(h)
 const roster=Array.from(new Set([...collection,...heroes,player,enemy,h]))
 const who=i=>i?(localDuel?'2P':'CPU'):'1P'
 const slots=[player,enemy].map((f,i)=>'<button data-slot="'+i+'" aria-pressed="'+(side===i)+'"><b>'+who(i)+'</b>'+f.name+'</button>').join('')
 const tabs='<div class="roster">'+roster.map((g,i)=>'<button data-fighter="'+i+'" class="'+(g===h?'active':'')+'"><img alt="">'+g.name+'</button>').join('')+'<button id="random">'+icon('dice')+'随机</button></div>'
 const stats=['生命 ','攻击 ','防御 ','速度 '].map((s,i)=>'<span>'+s+[h.hp,h.stats[1],h.stats[2],h.stats[3]][i]+'</span>').join('')
 show('画个斗士','<div id="slots">'+slots+'<button id="newArt">'+icon('pen')+'画画 / 上传</button></div>'+tabs+'<button id="jobStatus" hidden></button><div id="profile"><div class="portrait"><h3>'+h.name+'</h3><img id="portrait"><small class="story"></small><div class="stats">'+stats+'</div><div id="memory"></div></div><div>'+guide(h,skillKeys(localDuel?side:0))+'</div></div><div class="row"><button id="change">更换画作</button><button class="gold" id="use"></button></div>',localDuel?duelRoom:lobby)
 workshop.update()
 document.querySelectorAll('[data-slot]').forEach((b,i)=>b.onclick=()=>details(i?enemy:player,i))
 const filter=g=>heroes.indexOf(g)===6?'hue-rotate(122deg)':''
 document.querySelectorAll('[data-fighter] img').forEach((im,i)=>{im.src=roster[i].src;im.style.filter=filter(roster[i])})
 $('#newArt').onclick=()=>upload(false,side)
 $('#random').onclick=()=>{
  const pool=roster.filter(g=>g!==h&&g!==(side?player:enemy))
  details(pool[Math.floor(Math.random()*pool.length)],side)
 }
  const sketch=oddities.find(g=>g.src===h.src)?.sketch
 if(h.orig||sketch){
   $('#portrait').outerHTML='<div class="compare"><div><img id="original"><small>手绘原稿</small></div>➜<div><img id="final"><small>角色造型</small></div></div>'
   $('#original').src=h.orig||sketch;$('#final').src=h.src
   $('#final+small').textContent=h.finish||(h.seen?h.name:h.orig?'收藏造型':h.src==='starcat.png'?'AI 重绘':'示例造型')
   if(h.alternate?.startsWith('data:image/png;base64,')){
    const choices=h.finish==='AI 重绘'?[h.alternate,h.src]:[h.src,h.alternate]
    $('.compare').insertAdjacentHTML('afterend','<div class="versions"><button>原画精修</button><button>AI 重绘</button></div>')
    const tabs=[...document.querySelectorAll('.versions button')]
    function choose(i){
     if(h.src!==choices[i]&&localDuel){if(player===h)duelReady[0]=false;if(enemy===h)duelReady[1]=false}
     h.src=choices[i];h.alternate=choices[1-i];h.finish=tabs[i].textContent
     $('#final').src=h.src
     $('#final+small').textContent=h.name
     tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
    }
    tabs.forEach((b,j)=>b.onclick=()=>{
     choose(j)
     document.querySelector('.roster .active img').src=h.src
     if(collection.includes(h)&&!remember(h))$('#memory small').textContent='本机空间不足，造型选择仅本局有效'
    })
    choose(h.finish==='AI 重绘'?1:0)
   }
  }else $('#portrait').src=h.src
 $('.story').textContent=h.look
 if(h.seen){
  $('.story').outerHTML='<div class="reading"><p><b>原画识别</b><span></span></p><p><b>角色设计</b><span></span></p></div>'
  $('.reading p span').textContent=h.seen
  $('.reading p+p span').textContent=h.look
 }
 document.querySelectorAll('[data-fighter]').forEach(b=>b.onclick=()=>details(roster[b.dataset.fighter],side))
 if(!h.orig&&!sketch)$('#portrait').style.filter=filter(h)
 if(h.orig){
  $('#memory').innerHTML='<small></small><button id="forget">移出收藏</button>'
  $('#memory small').textContent=collection.includes(h)?'已自动收藏在本机 · 保留最近 6 个斗士':'本次创作未保存'
  $('#forget').hidden=!collection.includes(h)
  $('#forget').onclick=()=>{
   if(forget(h)){if(player===h)setSeatHero(0,heroes[0]);if(enemy===h)setSeatHero(1,heroes[1]);details(side?enemy:player,side)}
   else $('#memory small').textContent='无法更新本机收藏'
  }
 }
 if(h.orig)$('#change').onclick=()=>upload(false,side,h)
 $('#use').onclick=()=>{
  if(localDuel){setSeatHero(side,h);duelRoom();return}
  if(side){enemy=h;lobby()}
  else {player=h;details(enemy,1)}
 }
 $('#use').textContent=localDuel?'选为 '+(side+1)+'P':side?'确认阵容 ✓':'选为 1P · 选对手 →'
 $('#change').textContent=h.orig?'修改草图与设定':localDuel?'返回双人选角':side?'返回选 1P':'仅替换 1P'
 if(!h.orig)$('#change').onclick=()=>{if(localDuel)return duelRoom();if(side)return details(player);player=h;lobby()}
}
$('#upload').onclick=()=>localDuel?duelRoom():details(player)
lobby()

function pixels(img){
 const canvas=n=>{let c=document.createElement('canvas');c.width=c.height=n;return c.getContext('2d')}
 let a=canvas(512),s=496/Math.max(img.width,img.height),w=Math.round(img.width*s),h=Math.round(img.height*s)
 a.fillStyle='white';a.fillRect(0,0,512,512);a.drawImage(img,(512-w)/2,(512-h)/2,w,h)
 const rgba=a.getImageData(0,0,512,512).data
 let ink=0
 for(let j=0;j<rgba.length&&ink<32;j+=4){
  if(Math.min(rgba[j],rgba[j+1],rgba[j+2])<222)ink++
 }
 if(ink<32)throw Error('blank')
 return {img:a.canvas.toDataURL()}
}
function buildHero(desc,data){
 let clean=s=>String(s||'').replace(/[^一-龥a-zA-Z0-9]/g,'').slice(0,5)
 let stats=[0,1,2,3].map(i=>Math.min(9,Math.max(1,Math.round(Number(data?.stats?.[i]))||5)))
 if(/高攻|攻击力强|攻击高|爆发/.test(desc))stats[1]=9
 if(/低防|脆皮|防御低/.test(desc))stats[2]=1
 if(/血厚|血多|高血|血量.{0,3}(多|高)|肉盾/.test(desc))stats[0]=9
 if(/低攻|攻击.{0,3}(弱|低)/.test(desc))stats[1]=1
 if(/高速|敏捷|跑得快/.test(desc))stats[3]=9
 let sum=()=>stats.reduce((a,b)=>a+b)
 while(sum()!==20){
  let sign=sum()>20?-1:1
  let i=stats.indexOf((sign===1?Math.min:Math.max)(...stats))
  stats[i]+=sign
 }
 let options=[['星环','orbit',/环绕|绕身/],['绊线','silk',/绊线|拉丝/],['影偶','echo',/模仿|同步攻击/],['潜地','burrow',/钻地|潜行/],['退回原址','post',/寄回|回溯|邮戳/],['泡泡航线','tide',/泡泡|气泡/],['拉面套索','noodle',/面条|拉过来|拉人/],['辣椒跳豆','pepper',/辣椒|跳弹/],['幻影替身','blink',/分身|瞬移/],['弹簧花','spring',/陷阱|蹦床/],['寒冰弹','frost',/冰|减速/],['治愈','heal',/回(复|血)|治疗/],['护盾','guard',/盾|无敌/],['冲撞','dash',/冲|突进/],['飞弹','shot',/火球|射击|远程/],['升龙跃','rise',/飞踢|上勾拳/]]
 let chosen=[]
 function add(n,k){
  if(!options.some(o=>o[1]===k)||chosen.some(o=>o[1]===k))return
  chosen.push([clean(n)||options.find(o=>o[1]===k)[0],k])
 }
 const raw=Array.isArray(data?.moves)?data.moves:[]
 for(let m of raw.slice(1,3))add(m?.[0],m?.[1])
 for(let [n,k,re] of options)if(re.test(desc))add(n,k)
 add('星星弹','shot');add('冲撞','dash')
 const ults={loom:'星网囚笼',stampede:'群兽奔腾',parcel:'快递空投',broth:'全场开锅',storm:'雷云点名',nova:'彩墨爆发',garden:'荆棘花径',vortex:'星际漩涡'}
 let ult=Object.hasOwn(ults,raw[3]?.[1])?raw[3][1]:/囚笼|织网/.test(desc)?'loom':/兽群|奔腾/.test(desc)?'stampede':/漩涡|黑洞|吸引/.test(desc)?'vortex':/雷|闪电/.test(desc)?'storm':/花|荆棘/.test(desc)?'garden':'nova'
 return make(clean(data?.name)||'涂鸦勇士',data.sprite,/^#[0-9a-f]{6}$/i.test(data?.color)?data.color:'#ffbb27',stats,[[clean(raw[0]?.[0])||'涂鸦拳','hit'],...chosen.slice(0,2),[clean(raw[3]?.[0])||ults[ult],ult]],data.look)
}
const demos=[...oddities,
 {title:'嫩芽史莱姆',sketch:'drawing.png',src:'slime.png',desc:'高攻低防，冰弹冻住敌人后跳起碎冰，大招召唤荆棘。',name:'霜芽团子',color:'#59efff',stats:[5,9,1,5],moves:[['果冻撞','hit'],['冰芽弹','frost'],['弹跳碎冰','rise'],['荆棘花径','garden']]},
 {title:'牛头人',sketch:'bull-sketch.png',src:'bull.png',desc:'血厚攻击低，能格挡反击、冲撞，还能震地把人弹飞。',name:'铜角大王',color:'#ffaf38',stats:[9,1,7,3],moves:[['牛蹄拳','hit'],['铜角反震','guard'],['蛮牛冲锋','dash'],['裂地怒吼','nova']]},
 {title:'闪电猫',sketch:'cat-sketch.png',src:'cat.png',desc:'跑得快，会瞬移留下爆炸分身，扔回旋镖，再召唤三道落雷。',name:'霹雳喵',color:'#dd99ff',stats:[3,6,2,9],moves:[['猫爪连拍','hit'],['闪影替身','blink'],['回旋电爪','shot'],['雷云点名','storm']]}
]
const drafts=[null,null]
function upload(sample=false,side=0,previous=null){
 let pic,preset,serial=0
 previous=previous||drafts[side]
 const cards=demos.map((d,i)=>'<button class="sketch" data-id="'+i+'"><img src="'+d.sketch+'">'+d.title+'</button>').join('')
 show('画个斗士 · '+(side?(localDuel?'2P':'CPU'):'1P'),'<button id="toRoster">‹ 选人</button>'+easel+'<div class="divider">或试试投稿草图</div><div class="samples">'+cards+'</div><label class="sentence">角色设定（选填）<textarea maxlength="180" rows="3" placeholder="例如：一只会瞬移的小猫，留下分身爆炸。"></textarea></label><small id="status"></small><button class="gold" id="create" disabled>后台生成斗士</button></div></div>')
 const input=$('#file'),status=$('#status'),go=$('#create'),field=$('textarea'),buttons=[...document.querySelectorAll('.sketch')]
 function saveDraft(){
  drafts[side]=pic||field.value?{orig:pic?.img,desc:field.value,retry:$('#easel').retryOf}:null
 }
 $('#toRoster').onclick=()=>{saveDraft();details(side?enemy:player,side)}
 $('#close').onclick=()=>{saveDraft();if(localDuel)duelRoom();else lobby()}
 modal.oncancel=e=>{e.preventDefault();$('#close').click()}
 function note(){
  status.textContent='生成时会将草图和描述发送给 AI。作品收藏在本机浏览器，可先选人对战。'
 }
 function pick(image,example){
  pic=pixels(image);preset=example
  if(image!==$('#board'))renderBoard(image)
  go.disabled=false
  buttons.forEach((b,i)=>b.classList.toggle('selected',demos[i]===preset))
  note()
 }
 const renderBoard=mountBoard((board)=>{serial++;pick(board,null)},()=>{
  pic=preset=null;go.disabled=true;status.textContent='画出一个主角，或点选示例开始创作'
  buttons.forEach(b=>b.classList.remove('selected'))
 })
 input.onchange=async()=>{
  if(!input.files.length)return
  const id=++serial
  go.disabled=true
  try{
   const img=await createImageBitmap(input.files[0])
   if(id===serial&&go.isConnected){
    if(preset&&field.value===preset.desc)field.value=''
    pick(img,null)
   }
   img.close()
  }catch{status.textContent='没有读到画作，请换一张清晰的 PNG 或 JPG'}
 }
 buttons.forEach((b,i)=>b.onclick=async()=>{
  const id=++serial,img=b.querySelector('img')
  await img.decode()
  if(id!==serial||!go.isConnected)return
  field.value=demos[i].desc;pick(img,demos[i])
 })
 field.oninput=note;note()
 if(sample)buttons[0].click()
 if(previous){
  field.value=previous.desc||'';$('#easel').retryOf=previous.retry
 }
 if(previous?.orig){
  const img=new Image()
  img.onload=()=>{if(go.isConnected&&!serial){field.value=previous.desc||'';pick(img,null)}}
  img.src=previous.orig
 }
 go.onclick=()=>workshop.submit(pic.img,field.value.trim(),side)
}
if(['#demo','#draw'].includes(location.hash))upload(location.hash==='#demo')
