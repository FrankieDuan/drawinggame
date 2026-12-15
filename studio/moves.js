// Cooldown, base power, and player-facing rules share the same keys as combat.
const skills={
 hit:[.42,8,'连击','按住连打，三拳送客。<strong>从头顶出拳能把对手往下砸</strong>，悬崖边尤其好用。'],
 shot:[3.2,9,'回旋','收不回说过的话，但能收回飞叶。<strong>去一次，回一次</strong>，跳起还能改变回程路线。'],
 frost:[3.4,9,'碎冰','先冻成冰棍，减速 58% 持续 2 秒。再用普攻、升空或冲撞，<strong>碎冰多打 8 点基础伤害并击飞</strong>。'],
 rise:[3.6,15,'升空','贴脸把人顶起来，<strong>顶中送一次空中跳跃</strong>。追上去打还是先坐下来？'],
 dash:[3.5,16,'冲锋','给我留点助跑的地方！冲撞持续 0.42 秒，<strong>后半程撞到多打 40%</strong>。'],
 guard:[5.5,14,'反击','架盾 1.1 秒。前 0.4 秒接住攻击，<strong>隔空反击，还能刷新冲撞</strong>。谁动手谁先飞。'],
 heal:[8,0,'续航','种一棵私房菜，0.8 秒成熟，保鲜 4 秒。<strong>自己吃回 20 血，对手一脚踩烂</strong>。'],
 spring:[4.5,13,'陷阱','脚下种花，0.3 秒开花，4 秒凋谢。<strong>别人踩是陷阱，自己踩是蹦床</strong>，还能补回二段跳。'],
 blink:[4.6,15,'残影','往前闪出最多 210 距离，短暂无敌。<strong>留在原地的你，1 秒后会炸</strong>。'],
 nova:[8,29,'震荡','画个圈，0.62 秒后<strong>圈里的人集体起飞</strong>。范围 250，看到预警可以闪避。'],
 storm:[9,12,'追踪','老天爷点三次名，每次锁定脚下 0.48 秒后落雷。<strong>最后一道把人劈飞</strong>，别停步！'],
 vortex:[10,24,'引力','在前方 175 距离开个小黑洞，<strong>先吸 1.5 秒，再炸飞</strong>中心 155 范围内的对手。闪避可脱身。'],
 garden:[9,14,'封路','沿着对手的逃跑路线种三排刺，每隔 0.24 秒冒出一排。<strong>连踩两排就被挑飞</strong>。']
}
const iconIndex=Object.keys(skills)
Object.assign(skills,oddSkills)
function badge(k){
 return '<i class="badge" style="background-position:'+iconIndex.indexOf(oddArt[k]||k)*100/(iconIndex.length-1)+'% 0"></i>'
}
function guide(h,binds='JKLI'){
 return '<div class="manual">'+h.moves.map(([name,k],i)=>{
  let [cd,base,tag,rule]=skills[k]
  if(tricks[k])rule+='<br><b class="extra">'+binds[i]+' · '+tricks[k][0]+'</b> '+tricks[k][1]
  let power=base?Math.round(base*h.power)+' 伤害':'20 治疗'
  return '<div class="move">'+badge(k)+'<div><div class="mhead"><kbd>'+binds[i]+'</kbd><b>'+name+'</b><span>'+tag+'</span><small>'+power+' · '+cd+'s</small></div><p>'+rule+'</p></div></div>'
 }).join('')+'</div><small>伤害按单次命中、对方减伤前计算。秒数为冷却时间。</small>'
}
