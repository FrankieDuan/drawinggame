// Original score: "Crayon Rush". The Web Audio clock keeps notes independent of the frame rate.
const music=(()=>{
 let ac,master,songs,fx,audition,noise,analyser,meterSamples,audioTimer,scene='lobby',step=0,next=0,previewUntil=0,failed=false
 const defaults={bgm:60,sfx:82},levels={...defaults}
 try{
  for(const k of Object.keys(levels)){
   const saved=localStorage.getItem('brawl-'+k)
   if(saved!==null&&Number.isFinite(+saved))levels[k]=Math.max(0,Math.min(100,+saved))
  }
 }catch{}
 const hz=midi=>440*2**((midi-69)/12)
 function mix(){
  if(!ac)return
  const audible=document.hidden?0:1
  const level=previewUntil>ac.currentTime?0:({lobby:.8,fight:1,final:1,pause:.42,result:0}[scene]||0)
  songs.gain.setTargetAtTime(audible*level*levels.bgm*.012,ac.currentTime,.042)
  fx.gain.setTargetAtTime(audible*levels.sfx*.012,ac.currentTime,.015)
  audition.gain.setTargetAtTime(audible*levels.bgm*.011,ac.currentTime,.015)
 }
 const AudioEngine=window.AudioContext||window.webkitAudioContext
 function statusText(){
  if(!AudioEngine)return '此浏览器不支持游戏音频'
  if(failed)return '音频启动失败，请重新启用'
  if(!ac||ac.state!=='running')return '声音未启用 · 点击启用声音'
  return levels.bgm||levels.sfx?'声音已启用 · 输出电平':'声音已启用 · 当前静音'
 }
 function syncStatus(){
  syncIcon()
  const status=$('#audioStatus'),button=$('#enableAudio')
  if(status)status.textContent=statusText()
  if(button)button.hidden=!!ac&&ac.state==='running'&&!failed
 }
 async function unlock(){
  if(!AudioEngine){syncStatus();return false}
  try{
   if(ac?.state==='closed'){ac=null;clearInterval(audioTimer);audioTimer=null;previewUntil=0}
   if(!ac){
    ac=new AudioEngine()
    master=ac.createDynamicsCompressor()
    master.threshold.value=-14;master.ratio.value=4;master.attack.value=.004;master.release.value=.18
    analyser=ac.createAnalyser();analyser.fftSize=512;meterSamples=new Float32Array(analyser.fftSize)
    master.connect(analyser).connect(ac.destination)
    songs=ac.createGain();fx=ac.createGain();audition=ac.createGain();songs.gain.value=fx.gain.value=audition.gain.value=0
    let lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=4400
    songs.connect(lp).connect(master);fx.connect(master);audition.connect(master)
    noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate)
    const samples=noise.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
    ac.addEventListener('statechange',()=>{if(ac?.state==='running')failed=false;syncStatus()})
    next=ac.currentTime+.04;mix();audioTimer=setInterval(audioTick,36)
   }
   if(ac.state==='running'){if(failed){failed=false;syncStatus()}return true}
   syncStatus()
   await ac.resume()
   failed=false;syncStatus();return ac.state==='running'
  }catch{
   if(ac&&!audioTimer){ac.close().catch(()=>{});ac=null}
   failed=true;syncStatus();return false
  }
 }
 function audioTick(){
  if(previewUntil&&ac.currentTime>=previewUntil){previewUntil=0;mix()}
  const meter=$('#audioMeter')
  if(meter&&modal.open){
   let peak=0
   if(ac.state==='running'&&!document.hidden){
    analyser.getFloatTimeDomainData(meterSamples)
    for(const sample of meterSamples)peak=Math.max(peak,Math.abs(sample))
   }
   meter.value=Math.min(1,peak*1.7)
  }
  schedule()
 }
 function tone(bus,wave,freq,t,len,vol,to=freq,hold=.45,pan=0){
  const osc=ac.createOscillator(),env=ac.createGain()
  osc.type=wave;osc.frequency.setValueAtTime(freq,t)
  if(to!==freq)osc.frequency.exponentialRampToValueAtTime(to,t+len*.88)
  env.gain.setValueAtTime(.00001,t)
  env.gain.linearRampToValueAtTime(vol,t+.005)
  env.gain.setValueAtTime(vol*.82,t+len*hold)
  env.gain.exponentialRampToValueAtTime(.00001,t+len)
  osc.connect(env)
  if(pan&&ac.createStereoPanner){
   let p=ac.createStereoPanner();p.pan.value=pan;env.connect(p).connect(bus)
  }else env.connect(bus)
  osc.start(t);osc.stop(t+len+.01)
 }
 function hiss(bus,t,len,vol,freq){
  let src=ac.createBufferSource(),filter=ac.createBiquadFilter(),env=ac.createGain()
  src.buffer=noise;filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=.75
  env.gain.setValueAtTime(.0001,t);env.gain.linearRampToValueAtTime(vol,t+.003)
  env.gain.exponentialRampToValueAtTime(.0001,t+len)
  src.connect(filter).connect(env).connect(bus);src.start(t,Math.random()*.4,len)
 }
 const chords=[[41,45,48,52],[43,47,50,53],[40,43,47,50],[45,48,52,55],
               [41,45,48,52],[43,47,50,53],[45,48,52,55],[43,47,50,55]]
 // Each phrase spans a measure; rests leave room for combat cues.
 const tune=[
  [76,0,0,72,0,69,0,0,72,0,76,0,79,0,76,0],
  [74,0,0,71,0,67,0,0,71,0,74,0,0,0,0,0],
  [71,0,74,0,76,0,0,0,79,0,0,76,0,74,0,0],
  [72,0,0,0,69,0,0,0,64,0,67,0,69,0,72,0],
  [76,0,0,72,0,69,0,0,77,0,76,0,72,0,69,0],
  [71,0,0,74,0,79,0,0,77,0,74,0,71,0,0,0],
  [72,0,76,0,81,0,0,0,79,0,76,0,72,0,0,0],
  [74,0,0,0,71,0,67,0,0,0,0,0,67,0,71,0]
 ]
 function schedule(){
  if(ac.state!=='running'||scene==='result'||document.hidden)return
  if(next<ac.currentTime)next=ac.currentTime+.02
  while(next<ac.currentTime+.14){
   const soft=scene==='lobby'||scene==='pause',last=scene==='final'
   let beat=15/(soft?105:last?164:143)
   const t=next,n=step%16,bar=(step>>4)%8,part=step%256>=128
   const c=chords[bar],root=c[0],note=tune[bar][n]
   if(levels.bgm){
    if(n%4===2||(!soft&&n===13)){
     c.slice(1).forEach((f,j)=>tone(songs,'triangle',hz(f+12),t+j*.009,beat*2,.052,undefined,.36,(j-1)*.48))
    }
    if(soft?n%4===0:[0,3,6,8,10,14].includes(n)){
     let bass=hz(root+(n===6||n===14?12:0))
     tone(songs,'triangle',bass,t,beat*(soft?3.5:2.3),.235)
     tone(songs,'square',bass/2,t,beat*1.55,.042)
    }
    if(note){
     let pitch=hz(note+(part&&n>=8&&bar%2?12:0))
     tone(songs,soft?'triangle':'square',pitch,t,beat*(tune[bar][n+2]?1.95:3.1),soft?.14:.063,undefined,.52,-.13)
     tone(songs,'triangle',pitch,t+beat*3,beat*2,.042,undefined,.32,.48)
    }
    if(!soft&&(part||last)&&n%2){
     tone(songs,'triangle',hz(c[(n>>1)%4]+24),t,beat*.96,.068,undefined,.15,.36)
    }
    if(n===0||n===8||!soft&&[6,11].includes(n))tone(songs,'sine',150,t,.16,.35,43,.08)
    if(n%8===4){
     hiss(songs,t,.15,soft?.065:.2,1800)
     tone(songs,'triangle',235,t,.09,soft?.055:.14,134,.08)
    }
    if(n%2===0||last||!soft&&bar%4===3&&n>=12)hiss(songs,t,n%4===2?.082:.045,n%4===2?.10:.059,7600)
   }
   next+=beat;step++
  }
 }
 function switchTo(s){
  if(s===scene)return
  if(scene==='result'||scene==='lobby'||s==='lobby'){step=0;next=(ac?.currentTime||0)+.03}
  scene=s;mix()
 }
 function effect(name,x=0,chain=1){
  if(!ac||ac.state!=='running'||!levels.sfx||document.hidden)return
  let t=ac.currentTime,pan=Math.max(-.65,Math.min(.65,x))
  const voice=(wave,f,to,d,v,delay=0)=>tone(fx,wave,f,t+delay,d,v,to,.09,pan)
  const dust=(d,v,f,delay=0)=>hiss(fx,t+delay,d,v,f)
  function arp(ns,s=.055,v=.13,d=.18){
   ns.forEach((n,i)=>voice('triangle',hz(n),hz(n),d,v,i*s))
  }
  switch(name){
   case 'start':arp([60,64,67,72,79],.056,.24,.3);break
   case 'win':arp([60,64,67,72,76,79,84],.105,.3,.52);arp([48,55,60,64],.208,.16,.6);break
   case 'loss':arp([69,67,64,60,57],.13,.24,.42);break
   case 'parry':voice('square',1046,1046,.17,.105);arp([88,95,100],.038,.2,.38);dust(.09,.18,5500);break
   case 'shatter':dust(.31,.32,5700);arp([99,91,95,84,88,76],.031,.22,.26);break
   case 'heavy':voice('sine',205,36,.34,.56);dust(.23,.43,630);voice('triangle',660,70,.12,.23);break
   case 'light':voice('triangle',306*2**(Math.min(5,chain-1)/12)*(.97+Math.random()*.06),64,.14,.35);dust(.075,.32,1520);break
   case 'storm':dust(.42,.42,830);voice('sawtooth',420,44,.17,.095);voice('sine',135,39,.39,.37);break
   case 'guard':arp([64,71,76],.028,.15);break
   case 'shot':voice('triangle',530,1180,.17,.2);voice('triangle',1120,560,.14,.13,.11);break
   case 'frost':arp([84,91,96],.046,.19,.29);dust(.18,.085,6700);break
   case 'rise':case 'spring':voice('triangle',164,1000,.25,.24);voice('square',328,1630,.17,.044);break
   case 'garden':case 'heal':arp([67,72,76,83],.06,.18,.25);break
   case 'blink':voice('sine',1318,165,.17,.29);voice('triangle',330,1320,.15,.18,.08);break
   case 'vortex':case 'nova':voice('triangle',70,330,.41,.28);voice('sawtooth',83,185,.28,.05);dust(.38,.11,640);break
   case 'dash':case 'rush':dust(.21,.32,930);voice('sine',326,62,.25,.31);break
   case 'hit':dust(.09,.14,2200);break
   case 'ready':arp([84,91],.045,.16,.17);break
   case 'skillReady':voice('triangle',988,1318,.11,.075);break
   case 'warning':arp([72,69,72],.09,.12,.13);break
   case 'count':voice('square',392,392,.14,.1);break
   case 'roundWin':arp([67,72,76,79],.08,.22,.28);break
   case 'inkSpawn':arp([72,79,84],.07,.17,.25);break
   case 'inkPickup':arp([76,81,88,93],.052,.24,.35);voice('triangle',440,880,.25,.22);break
   case 'inkHit':voice('sine',235,42,.38,.57);dust(.24,.42,1100);arp([72,79,84],.045,.2,.17);break
   case 'perfectDodge':voice('triangle',1100,1800,.13,.25);arp([86,91,98],.045,.18,.22);break
   case 'counterHit':voice('square',880,110,.18,.14);dust(.1,.32,2200);break
   case 'ultimate':voice('sine',85,275,.34,.37);arp([48,55,60,67],.055,.16,.24);break
   case 'finalClash':arp([55,55,62,67],.12,.26,.28);voice('sine',190,45,.32,.35);break
   case 'knockout':voice('sine',165,31,.5,.63);dust(.35,.42,700);arp([60,67,72],.12,.24,.42);break
   case 'click':arp([76,83],.032,.125,.11);break
  }
 }
 function beep(f,d,to){
  if(ac?.state==='running'&&levels.sfx&&!document.hidden)tone(fx,'triangle',f,ac.currentTime,d,.2,to,.15)
 }
 function controls(){
  return '<div class="sound-panel"><div class="sound-status"><span id="audioStatus" role="status">'+statusText()+'</span><meter id="audioMeter" min="0" max="1" value="0" aria-label="声音输出电平"></meter></div><button id="enableAudio" '+(ac?.state==='running'&&!failed?'hidden':'')+'>启用声音</button><div class="mixer">'+['bgm','sfx'].map(k=>'<label>'+(k==='bgm'?'音乐':'音效')+'<input aria-label="'+(k==='bgm'?'背景音乐':'战斗音效')+'" type="range" min="0" max="100" data-volume="'+k+'" value="'+levels[k]+'"><output>'+levels[k]+'</output></label>').join('')+'</div><div class="sound-actions"><button id="listenMusic">试听音乐</button><button id="listen">试听音效</button><button id="resetSound">恢复音量</button></div><small id="audioHint">电平跳动但仍听不到时，请检查浏览器标签页静音及系统输出设备。</small></div>'
 }
 function saveLevel(k,value){
  levels[k]=value
  try{localStorage.setItem('brawl-'+k,value)}catch{}
  const input=$('[data-volume="'+k+'"]')
  if(input){input.value=value;input.nextElementSibling.textContent=value}
  mix();syncStatus()
 }
 async function previewMusic(){
  if(!await unlock())return
  if(previewUntil>ac.currentTime)return
  if(!levels.bgm)saveLevel('bgm',defaults.bgm)
  const t=ac.currentTime+.03
  previewUntil=t+1.55;mix()
  ;[76,72,69,72,76,79].forEach((n,i)=>{
   tone(audition,'triangle',hz(n),t+i*.23,.36,.23)
   tone(audition,'square',hz(n-12),t+i*.23,.22,.045)
  })
  tone(audition,'triangle',hz(48),t,1.3,.16)
 }
 async function previewEffect(){
  if(!await unlock())return
  if(!levels.sfx)saveLevel('sfx',defaults.sfx)
  effect('parry');effect('heavy')
 }
 document.addEventListener('input',e=>{
  const k=e.target.dataset.volume
  if(!k)return
  saveLevel(k,+e.target.value)
 })
 document.addEventListener('change',e=>{if(e.target.dataset.volume==='sfx')effect('parry')})
 document.addEventListener('pointerdown',unlock,true)
 document.addEventListener('pointerup',unlock,true)
 document.addEventListener('keydown',unlock,true)
 document.addEventListener('visibilitychange',()=>{
  if(!ac)return
  mix();if(!document.hidden)unlock()
 })
 function syncIcon(){
  const button=$('#audio')
  const symbol=levels.bgm||levels.sfx?'sound':'mute'
  if(button.dataset.icon!==symbol){button.innerHTML=icon(symbol);button.dataset.icon=symbol}
  button.dataset.state=ac?.state==='running'&&!failed?'enabled':'waiting'
  button.title=statusText();button.setAttribute('aria-label','音乐和音效设置 · '+statusText())
 }
 function init(){
  syncStatus()
  $('#audio').onclick=()=>{show('声音设置',controls()+'<button class="gold" id="done">完成</button>');unlock()}
  document.addEventListener('click',e=>{
   if(e.target.closest('button'))unlock()
   if(e.target.closest('#done'))modal.close()
   if(e.target.closest('#listen'))previewEffect()
   else if(e.target.closest('#listenMusic'))previewMusic()
   else if(e.target.closest('#resetSound')){saveLevel('bgm',defaults.bgm);saveLevel('sfx',defaults.sfx);previewEffect()}
   else if(e.target.closest('#enableAudio'))unlock()
   else if(e.target.closest('button:not([data-key])'))effect('click')
  })
 }
 return {effect,switchTo,controls,init,beep}
})()
const beep=music.beep
