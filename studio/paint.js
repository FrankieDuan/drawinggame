function mountBoard(choose,reset){
 const board=$('#board'),g=board.getContext('2d'),tools=$('.tools')
 let color='#221e39',pen=null,history=[],size=11
 const palette=['#221e39','#ed4054','#ff932e','#ffd53f','#32cc86','#47adff','#9450d7','#ff89b9','#ffffff']
 function fill(){g.fillStyle='white';g.fillRect(0,0,440,440)}
 fill()
 function save(){
  history.push(g.getImageData(0,0,440,440));if(history.length>25)history.shift()
  $('#undo').disabled=false
 }
 function sync(){
  try{choose(board,null)}catch{reset()}
 }
 tools.innerHTML=palette.map((c,i)=>'<button aria-label="'+['墨黑','草莓','橙色','柠黄','薄荷','蓝色','紫色','粉色','橡皮擦'][i]+'" style="background:'+c+'" data-ink="'+c+'">'+(i===8?'擦':'')+'</button>').join('')
 tools.children[0].classList.add('on')
 tools.onclick=e=>{
  if(!e.target.dataset.ink)return
  color=e.target.dataset.ink
  Array.from(tools.children).forEach(b=>b.classList.toggle('on',b===e.target))
 }
 function point(e){
  const r=board.getBoundingClientRect()
  return [(e.clientX-r.left)*440/r.width,(e.clientY-r.top)*440/r.height]
 }
 function ink(e){
  if(e.pointerId!==pen)return
  const [x,y]=point(e)
  g.lineTo(x,y);g.stroke();g.beginPath();g.moveTo(x,y)
 }
 board.onpointerdown=e=>{
  if(pen!==null||e.button!==0)return
  pen=e.pointerId;board.setPointerCapture(pen);save()
  const [x,y]=point(e)
  g.lineWidth=color==='#ffffff'?Math.max(28,size):size;g.strokeStyle=color;g.lineJoin=g.lineCap='round'
  g.beginPath();g.moveTo(x-.05,y);ink(e)
 }
 board.onpointermove=ink
 board.onlostpointercapture=e=>{if(e.pointerId===pen){pen=null;sync()}}
 $('#brush').oninput=e=>size=Number(e.target.value)
 $('#undo').onclick=()=>{if(history.length)g.putImageData(history.pop(),0,0);$('#undo').disabled=!history.length;sync()}
 $('#wipe').onclick=()=>{save();fill();sync()}
 return img=>{
  save();fill()
  const scale=Math.min(430/img.width,430/img.height)
  const w=img.width*scale,h=img.height*scale
  g.drawImage(img,(440-w)/2,(440-h)/2,w,h)
 }
}
const easel='<div id="easel"><div class="left"><canvas id="board" width="440" height="440" aria-label="手绘画板"></canvas><div class="tools"></div><div class="brushes"><label>笔幅 <input id="brush" type="range" min="4" max="55" value="11"></label><button id="undo" disabled>撤销</button><button id="wipe">清空</button></div></div><div class="right"><label id="pick"><input id="file" type="file" accept="image/*" hidden><span>＋ 上传已有画作</span></label>'
const shelfKey='doodle-studio-1'
function loadShelf(){
 try{
  const saved=JSON.parse(localStorage.getItem(shelfKey)||'[]')
  const png=s=>typeof s==='string'&&s.startsWith('data:image/png;base64,')
  const word=s=>typeof s==='string'&&/^[一-龥a-zA-Z0-9]{1,6}$/.test(s)
  return saved.filter(h=>word(h.name)&&png(h.orig)&&(png(h.src)||['whale.png','pot.png','bull.png','slime.png','cat.png'].includes(h.src))&&h.moves.length===4&&h.moves.every(([n,k])=>word(n)&&Object.hasOwn(skills,k)))
 }catch{return []}
}
let collection=loadShelf()
function remember(h){
 const updated=[h,...collection.filter(g=>g.orig!==h.orig||g.desc!==h.desc)].slice(0,6)
 try{localStorage.setItem(shelfKey,JSON.stringify(updated));collection=updated;return true}catch{return false}
}
function forget(h){
 const rest=collection.filter(g=>g!==h)
 try{localStorage.setItem(shelfKey,JSON.stringify(rest));collection=rest;return true}catch{return false}
}
