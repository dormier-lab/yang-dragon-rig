(()=>{
const $=id=>document.getElementById(id)
const shapes={
  idle:'M2 12 Q12 -2 22 12 Q12 26 2 12 Z M15 12 A3 3 0 1 1 9 12 A3 3 0 1 1 15 12',
  read:'M4 5H20V16H4Z M2 19H22 M10 8L7 10.5L10 13 M14 8L17 10.5L14 13',
  wink:'M21 12A9 9 0 1 1 3 12A9 9 0 0 1 21 12 M6 11Q8 8 10 11 M15.5 9v2M8 15Q12 19 16 15',
  smile:'M21 12A9 9 0 1 1 3 12A9 9 0 0 1 21 12 M6 11Q8 8 10 11M14 11Q16 8 18 11 M8 14Q12 21 16 14Z',
  talk:'M7 18Q2 16 2 11Q2 3 12 3T22 11Q22 19 12 19L6 22Z M7 11h.5M11 11h.5M15 11h.5',
  pause:'M8 5H6V19H8ZM18 5H16V19H18Z',resume:'M6 4V20L19 12Z',
  sun:'M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12 M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5',
  moon:'M19 16A9 9 0 0 1 9 3A9 9 0 1 0 21 16Z',
  layers:'M2 7L12 2L22 7L12 12Z M2 12L12 17L22 12 M2 17L12 22L22 17',
  hidden:'M3 3L21 21M3 12Q12 -1 21 12Q12 25 3 12Z'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+shapes[k]+'"/></svg>'
let seed=1730
const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
$('sky').innerHTML=rep(125,i=>'<i class="'+(i%8===0?'big':'')+'" style="left:'+rnd()*100+'%;top:'+rnd()*100+'%;--r:'+(i%8===0?6+12*rnd():.6+1.9*rnd())+'px;--alpha:'+(.24+.67*rnd())+';--lag:-'+rnd()*4+'s"></i>')
$('map').innerHTML='<svg viewBox="-500 -500 1000 1000" fill="none" stroke="currentColor"><g opacity=".32">'+
 [338,389,399,451].map(r=>'<circle r="'+r+'"/>').join('')+
 '<circle r="429" stroke-dasharray="1 9" stroke-linecap="round" stroke-width="2"/>'+
 rep(8,i=>tr('rotate('+45*i+')', '<path d="M-25 -397Q-4 -403 0 -427Q4 -403 25 -397Q4 -393 0 -368Q-4 -393 -25 -397Z"/>'+star(0,-397,11,'currentColor')))+
 '</g></svg>'
const stage=$('model')
const labels={idle:'注视',read:'看屏幕',wink:'眨眼',smile:'笑脸',talk:'说话'}
let mode='idle',t=0,px=0,py=0,x=0,y=0,clock=0,held=0,active=false
let pause=matchMedia('(prefers-reduced-motion: reduce)').matches
let p=pose(0,0,0,'still')
stage.innerHTML=svg(p)
const nodes=parts.map(a=>$(a.name)), cache=[]
const run=(dt,force=false)=>{
  if(pause&&!force)return
  t+=dt
  const soft=1-Math.exp(-dt*7)
  const tx=active?px:.21*Math.sin(t*.9), ty=active?py:Math.sin(t*1.1)*.08
  x+=(tx-x)*soft;y+=(ty-y)*soft
  const target=pose(t,x,y,t<held?'wink':mode)
  const ease=force?1:1-Math.exp(-dt*11)
  for(const key in p){
    const instant=key.startsWith('openness')&&target[key]<.95&&t>=held&&mode!=='wink'&&mode!=='smile'&&mode!=='read'
    p[key]+=(target[key]-p[key])*(instant?1:ease)
    if(Math.abs(p[key]-target[key])<.001)p[key]=target[key]
  }
  for(const [i,part] of frame(p).entries()){
    const n=nodes[i]
    n.setAttribute('transform',part.transform)
    if(part.content!==cache[i]){n.innerHTML=part.content;cache[i]=part.content}
  }
}
function tick(ms){
 if(!pause&&document.visibilityState==='visible'&&ms-clock>=1000/48){
  run(Math.min(.06,(ms-clock)/1000));clock=ms
 }
 requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
const controls=$('controls')
function choose(id){
  mode=id;held=0
  for(const btn of controls.children)btn.setAttribute('aria-pressed',String(btn.dataset.mode===id))
  if(pause)run(0,true)
}
for(const [id,title] of Object.entries(labels)){
 const btn=document.createElement('button')
 btn.innerHTML=icon(id)+'<span>'+title+'</span>';btn.dataset.mode=id;btn.onclick=()=>choose(id)
 controls.append(btn)
}
choose(mode)
function showPlay(){
 document.body.classList.toggle('paused',pause)
 $('play').innerHTML=icon(pause?'resume':'pause')
 $('play').title=pause?'播放':'暂停';$('play').setAttribute('aria-label',$('play').title)
}
showPlay()
$('play').onclick=()=>{pause=!pause;showPlay()}
$('theme').innerHTML=icon('sun')
$('theme').onclick=()=>{$('theme').innerHTML=icon(document.body.classList.toggle('day')?'moon':'sun')}
const clamp=v=>Math.min(1,Math.max(-1,v))
function track(e){
 if(!e.target.closest('#model'))return
 let rect=stage.firstElementChild.getBoundingClientRect()
 px=clamp(2.4*((e.clientX-rect.x)/rect.width-.5));py=clamp(2.5*((e.clientY-rect.y)/rect.height-.42));active=true
}
stage.addEventListener('pointermove',track)
stage.addEventListener('pointerdown',track)
stage.addEventListener('pointerleave',()=>active=false)
stage.addEventListener('click',()=>{if(!pause)held=t+.48})
const names={
 "Hair_Back": "后发底色",
 "Outer_Curl": "外侧卷发",
 "Lower_Curl": "发尾卷",
 "Inner_Curl": "内侧卷发",
 "Ribbon_Long": "缎带飘尾",
 "Boot": "短靴",
 "Petticoat": "衬裙",
 "Skirt": "百褶裙",
 "Neck": "颈部",
 "Bodice": "上衣",
 "Belt": "腰带",
 "Cape": "披肩",
 "Collar": "衣领",
 "Tie": "领结",
 "Brooch": "胸针",
 "Embroidery": "裙摆刺绣",
 "Face": "脸部底色",
 "Blush": "腮红",
 "Nose": "鼻尖",
 "Mouth_Inside": "口腔",
 "Tongue": "舌头",
 "Smile": "唇线",
 "Eye_White": "眼白",
 "Iris": "虹膜",
 "Pupil": "瞳孔",
 "Catchlight": "眼部高光",
 "Lid": "眼皮",
 "Lower_Lash": "下睫毛",
 "Upper_Lash": "上睫毛",
 "Eyebrow": "眉毛",
 "Crown": "头顶",
 "Lock_Outer": "外发束",
 "Lock_Cheek": "脸侧发束",
 "Bangs_Left": "左侧刘海",
 "Bangs_Right": "右侧刘海",
 "Bangs_Center": "中间刘海",
 "Wisps": "细碎发丝",
 "Ahoge": "呆毛",
 "Hair_Loop": "外卷发丝",
 "Braid_Tail": "辫梢",
 "Plait_1": "侧辫第一节",
 "Plait_2": "侧辫第二节",
 "Plait_3": "侧辫第三节",
 "Plait_4": "侧辫第四节",
 "Plait_5": "侧辫第五节",
 "Braid_Tie": "发圈",
 "Bow_Loops": "发带",
 "Rosette": "缎带花",
 "Star_Gem": "薄荷星",
 "Keyboard": "键盘",
 "Laptop": "上盖",
 "Code": "代码标记",
 "Sleeve": "衣袖",
 "Cuff": "袖口",
 "Palm": "手掌",
 "Point": "点脸的手"
}
const group=$('group'),list=$('list'),hidden=new Set()
let focus=''
group.add(new Option('全部部件',''))
for(let g of new Set(parts.map(x=>x.group)))group.add(new Option(g,g))
function update(){
 parts.forEach(({name,group:g},i)=>{
  nodes[i].classList.toggle('off',hidden.has(name))
  nodes[i].classList.toggle('muted',focus?name!==focus:group.value!==''&&group.value!==g)
 })
 $('count').textContent=(parts.length-hidden.size)+' / '+parts.length
 for(let row of list.children){
  const name=row.dataset.name,off=hidden.has(name)
  row.children[0].innerHTML=icon(off?'hidden':'idle')
  row.children[0].setAttribute('aria-label',(off?'显示 ':'隐藏 ')+name)
  row.children[1].setAttribute('aria-pressed',String(name===focus))
 }
}
function showRows(){
 list.replaceChildren()
 for(let item of [...parts].reverse()){
  if(group.value&&item.group!==group.value)continue
  let name=item.name,row=document.createElement('div')
  const label=names[name.replace(/_[LR]$/,'')]+(name.endsWith('_L')?' · 左':name.endsWith('_R')?' · 右':'')
  row.innerHTML='<button></button><button>'+label+'<code>'+name+'</code></button>'
  row.dataset.name=name;list.append(row)
  row.children[0].onclick=()=>{if(focus===name)focus='';if(!hidden.delete(name))hidden.add(name);update()}
  row.children[1].onclick=()=>{focus=name===focus?'':name;hidden.delete(name);update()}
 }
 list.scrollTop=0;update()
}
group.onchange=()=>{focus='';showRows()}
$('reset').onclick=()=>{hidden.clear();group.value='';focus='';showRows()}
$('open').innerHTML=icon('layers')+'<span>图层</span>'
$('open').onclick=()=>{
 const on=$('panel').hidden
 $('panel').hidden=!on;document.body.classList.toggle('inspection',on)
 $('open').setAttribute('aria-expanded',String(on))
 if(on)showRows()
 else{hidden.clear();group.value='';focus='';update();$('open').focus()}
}
$('close').onclick=()=>$('open').click()
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('panel').hidden)$('close').click()
 if(e.target.closest('button,select'))return
 if(e.key===' '){e.preventDefault();$('play').click()}
 if(/^[1-5]$/.test(e.key))choose(Object.keys(labels)[Number(e.key)-1])
})
})()
