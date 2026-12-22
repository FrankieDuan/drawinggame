// A submitted drawing belongs to a player slot, never to the active dialog or match.
const workshop=(()=>{
 const key='doodle-pending-v1'
 let jobs=[],timer
 const dock=$('#workshop')
 const label=j=>j.side?(localDuel?'2P':'CPU'):'1P'
 const elapsed=j=>Math.max(0,Math.round(((j.finished||Date.now())-j.start)/1000))+' 秒'
 const waiting=j=>!j.error&&!j.hero
 function save(){
  try{sessionStorage.setItem(key,JSON.stringify(jobs.filter(j=>!j.hero).map(({orig,desc,side,id,start,error})=>({orig,desc,side,id,start,error}))))}catch{}
 }
 function title(j){
  if(j.error)return '需要重试'
  if(j.hero)return j.hero.name+' 已就绪'
  return '正在生成 · '+elapsed(j)
 }
 function update(){
  clearInterval(timer)
  const btn=$('#jobStatus')
  if(btn){
   btn.hidden=!jobs.length
   btn.textContent=jobs.some(j=>j.error)?'生成失败 · 查看草稿':jobs.some(j=>j.hero)?'新斗士已就绪 ›':'创作中 · 查看进度 ›'
   btn.onclick=showList
  }
  dock.hidden=!jobs.length
  const current=jobs.find(j=>j.hero)||jobs.find(j=>j.error)||jobs[0]
  if(!current)return
  dock.dataset.state=current.hero?'ready':current.error?'failed':'working'
  dock.querySelector('img').src=current.hero?.src||current.orig
  dock.querySelector('small').textContent=jobs.length>1?'查看全部 '+jobs.length+' 个任务 ›':current.hero?'查看新斗士 ›':current.error?'修改草图或重试 ›':'可以先选人开战 ›'
  function tick(){
   dock.querySelector('b').textContent=title(current)
   document.querySelectorAll('.taskTime').forEach((el,i)=>{if(jobs[i])el.textContent=title(jobs[i])})
  }
  tick()
  if(jobs.some(waiting))timer=setInterval(tick,1000)
  if($('#taskList'))drawList()
 }
 function remove(j){
  jobs=jobs.filter(t=>t!==j)
  save();update()
 }
 function inspect(j){
  if(j.hero){remove(j);details(j.hero,j.side)}
  else if(j.error){upload(false,j.side,j);$('#easel').retryOf=j}
  else details(j.side?enemy:player,j.side)
 }
 function drawList(){
  const list=$('#taskList')
  list.replaceChildren()
  jobs.forEach(j=>{
   const line=document.createElement('div')
   line.className='task'
   line.innerHTML='<img alt=""><div><b class="taskTime"></b><small></small></div><button class="gold"></button>'
   line.querySelector('img').src=j.hero?.src||j.orig
   line.querySelector('b').textContent=title(j)
   line.querySelector('small').textContent=label(j)+' · '+(j.error||(j.hero?'用时 '+elapsed(j):'完成后自动收藏'))
   const action=line.querySelector('button')
   action.textContent=j.hero?'查看':j.error?'修改':'先选人'
   action.onclick=()=>inspect(j)
   if(j.error){
    const retry=document.createElement('button')
    retry.textContent='重试';retry.onclick=()=>submit(j.orig,j.desc,j.side)
    const del=document.createElement('button')
    del.textContent='×';del.title='移除草稿';del.onclick=()=>{remove(j);if(!jobs.length)modal.close()}
    line.append(retry,del)
   }
   list.append(line)
  })
 }
 function showList(){
  const back=localDuel?duelRoom:()=>modal.close()
  show('创作进度','<div id="taskList"></div><button id="keepPlaying">'+(localDuel?'返回双人选角':'返回大厅')+'</button>',back)
  $('#keepPlaying').onclick=back
  drawList()
 }
 dock.onclick=()=>jobs.length===1&&jobs[0].hero?inspect(jobs[0]):showList()
 function notify(msg){
  const el=$('#notice')
  clearTimeout(el.timer)
  el.textContent=msg
  el.timer=setTimeout(()=>el.textContent='',3400)
 }
 async function post(path,body){
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),path==='/tasks'?30000:25000)
  try{return await fetch(path.slice(1),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal})}
  finally{clearTimeout(timer)}
 }
 async function track(j){
  let message='草图已保留，可重试'
  let confirmed=false,posting=false,attempts=0,submissionError=''
  function submitKnown(){
   posting=true;attempts++
   post('/tasks',{id:j.id,img:j.orig,desc:j.desc}).then(async res=>{
    if(res.ok){confirmed=true;return}
    if(res.status===503){
     const failure=await res.json().catch(()=>({}))
     if(failure.error==='unconfigured')submissionError='AI 创作服务尚未配置，草图已保留'
     if(failure.error==='busy')submissionError='生成繁忙，请稍后重试'
    }else if(res.status===400||res.status===413)submissionError='画作提交失败，请检查草图'
   }).catch(()=>{}).finally(()=>{posting=false})
  }
  try{
   if(!j.id){
    j.id='c_'+Array.from(crypto.getRandomValues(new Uint8Array(20)),n=>n.toString(16).padStart(2,'0')).join('')
    save();submitKnown()
    // Poll independently: the server may receive the job even if the tunnel delays its acknowledgement.
    await new Promise(resolve=>setTimeout(resolve,1500))
   }
   let misses=0
   for(;;){
    if(Date.now()-j.start>180000)throw Error()
    if(submissionError&&!confirmed){message=submissionError;throw Error()}
    let res
    try{res=await post('/result',{id:j.id})}
    catch(e){if(++misses>=3)throw e}
    if(res?.status===404&&!confirmed&&j.id.startsWith('c_')){
     if(!posting){if(attempts>=3)throw Error();submitKnown()}
     await new Promise(resolve=>setTimeout(resolve,1800));continue
    }
    if(res?.status===202||res?.status===200){confirmed=true;misses=0}
    if(!res||res.status===202){
     await new Promise(resolve=>setTimeout(resolve,1200))
     continue
    }
    if(res.status===503||res.status===502&&res.headers.get('Content-Type')?.includes('text/html')){
     if(++misses>=3)throw Error()
     await new Promise(resolve=>setTimeout(resolve,2000));continue
    }
    if(!res.ok)throw Error()
    const data=await res.json()
    if(data.empty){message='没看清主角，请加深轮廓';throw Error()}
    if(!data.sprite?.startsWith('data:image/png;base64,'))throw Error()
    const img=new Image();img.src=data.sprite;await img.decode()
    const h=buildHero(j.desc,data)
    Object.assign(h,{orig:j.orig,desc:j.desc,seen:data.seen,alternate:data.alternate,finish:data.finish,left:data.left})
    j.hero=h;j.finished=Date.now()
    const stored=remember(h)
    if($('#home').hidden)notify(h.name+' 已就绪 · 赛后可用')
    if(modal.open&&$('#duelRoom')&&stored)duelRoom()
    else if($('#use')&&stored){
     const btn=document.createElement('button')
     btn.className='newChoice';btn.textContent='★ '+h.name
     btn.onclick=()=>inspect(j)
     $('.roster').prepend(btn)
    }
    break
   }
  }catch{
   j.error=message
   if($('#home').hidden)notify('生成未完成 · 草图已保留')
  }
  save();update()
 }
 function submit(orig,desc,side){
  const duplicate=jobs.find(j=>j.side===side&&j.orig===orig&&j.desc===desc)
  if(duplicate&&!duplicate.error){
   modal.close()
   if(duplicate.hero)inspect(duplicate)
   else showList()
   return
  }
  if(jobs.filter(waiting).length>=3){
   const el=$('#status')
   if(el)el.textContent='已有 3 张在生成，请稍后提交。'
   return
  }
  if(duplicate)remove(duplicate)
  if($('#easel')&&$('#easel').retryOf)remove($('#easel').retryOf)
  const j={orig,desc,side,start:Date.now()}
  drafts[side]=null
  jobs.unshift(j)
  const old=jobs.filter(j=>j.hero)
  if(old.length>=6)jobs=jobs.filter(j=>j!==old.at(-1))
  modal.close()
  if(location.hash==='#draw'||location.hash==='#demo')history.replaceState(null,'',location.pathname+location.search)
  save();update();track(j)
  if(localDuel)duelRoom();else details(side?enemy:player,side)
 }
 try{
  const saved=JSON.parse(sessionStorage.getItem(key)||'[]')
  jobs=saved.filter(j=>j.orig?.startsWith('data:image/png;base64,')&&typeof j.desc==='string')
 }catch{}
 for(const j of jobs){
  if(j.error)continue
  if(j.id)track(j)
  else j.error='提交被中断，可重试'
 }
 update()
 return {submit,update,opened(hero){const j=jobs.find(t=>t.hero===hero);if(j)remove(j)}}
})()
