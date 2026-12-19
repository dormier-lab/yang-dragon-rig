(async()=>{
const $=id=>document.getElementById(id)
const data=/* IMAGE_DATA */
const art={}
await Promise.all(Object.entries(data).map(async([name,src])=>{
 const image=new Image()
 image.src='data:image/png;base64,'+src
 await image.decode()
 const c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true})
 c.width=image.naturalWidth;c.height=image.naturalHeight
 ctx.drawImage(image,0,0)
 art[name]=ctx.getImageData(0,0,c.width,c.height)
}))
const stage=$('canvas'),ctx=stage.getContext('2d')
const profiles=clips.slice(1),mid=[1.14,.63,.94,1.05,1.28,.97,.94,.62,1.68,.22,3.21]
const wide=makePlayer(art,640,cameras.portrait),close=makePlayer(art,640,[171,138,932,932])
const thumb=makePlayer(art,238,cameras.stage)
const press=(id,on)=>$(id).setAttribute('aria-pressed',String(on))
const format=n=>('0'+n).slice(-2)
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,all=true,follow=false,zoom=false
let index=0,clock=0,previous=0,speed=1,dirty=true,px=0,py=0,x=0,y=0,lastPose=rest
function showPlay(){
 $('play').setAttribute('aria-label',playing?'暂停':'播放')
 $('play').innerHTML='<svg viewBox="0 0 24 24"><path d="'+(playing?'M5 4H10V20H5ZM14 4H19V20H14Z':'M6 3L21 12L6 21Z')+'"/></svg>'
}
function lengthOfClip(){
 const [key,,duration]=profiles[index]
 if(key==='walk'&&!all)return walk.stand+walk.hold
 return key==='nap'?nap.enter+nap.period+(all?nap.exit:0):duration
}
function updateLabels(){
 const [key,name]=profiles[index],dt=lengthOfClip()
 $('title').classList.toggle('sleeping',key==='nap')
 if(!$('anim').disabled)$('hint').textContent=key==='nap'
  ?'动图只导出熟睡的呼吸循环，不会反复睁眼。'
  :key==='walk'?'单独播放时会保持站姿。连播和导出时走完会坐下。':'动图会保存当前动作的完整一轮，包含透明背景。'
 $('title').innerHTML='<b>'+format(index+1)+'</b>'+name
 $('seek').max=Math.round(dt*1000)
 press('all',all)
 for(let i=0;i<profiles.length;i++)press('item'+i,index===i)
 showPlay()
}
function choose(i){
 index=i;clock=0;all=false;playing=true;dirty=true;updateLabels()
}
for(const [i,[key,label]] of profiles.entries()){
 const b=document.createElement('button')
 b.id='item'+i;b.className='card';b.setAttribute('aria-label',label)
 b.innerHTML='<small>'+format(i+1)+'</small><canvas aria-hidden="true" width="'+thumb.width+'" height="'+thumb.height+'"></canvas><span>'+label+'</span>'
 if(key==='nap'){
  b.classList.add('nap')
  b.insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z"/><path d="M17 3v5m-2.5-2.5h5"/></svg><kbd>0</kbd>')
 }
 if(key==='walk'){
  b.classList.add('nap','walk')
  b.insertAdjacentHTML('beforeend','<kbd>W</kbd>')
 }
 b.querySelector('canvas').getContext('2d').putImageData(new ImageData(thumb.draw(mid[i],key),thumb.width,thumb.height),0,0)
 b.onclick=()=>choose(i)
 $('actions').append(b)
}
function draw(){
 const [key]=profiles[index],duration=lengthOfClip()
 let p=key==='nap'?napPose(clock,all):key==='walk'?walkPose(clock,!all):motion(key,clock)
 if(follow&&key!=='nap')p={...p,x:.86*x+.14*p.x,y:.86*y+.14*p.y}
 const renderer=zoom?close:wide
 ctx.putImageData(new ImageData(renderer.render(p,true),stage.width,stage.height),0,0)
 lastPose=p
 $('seek').value=Math.round(clock*1000)
 $('clock').textContent=clock.toFixed(2)+' / '+duration.toFixed(2)
 dirty=false
}
function frame(ms){
 const dt=previous?Math.min(.125,(ms-previous)/1000):0
 if(previous&&dt<1/36&&!dirty){requestAnimationFrame(frame);return}
 previous=ms
 if(playing){
  clock+=dt*speed
  const d=lengthOfClip()
  if(clock>=d){
   const key=profiles[index][0]
   clock-=!all&&key==='nap'?nap.period:!all&&key==='walk'?walk.hold:d
   if(all){index=(index+1)%profiles.length;updateLabels()}
  }
  dirty=true
 }
 if(follow){
  const k=1-Math.exp(-dt*15)
  if(Math.abs(x-px)+Math.abs(y-py)>.001)dirty=true
  x+=(px-x)*k;y+=(py-y)*k
 }
 if(dirty)draw()
 requestAnimationFrame(frame)
}
function seek(t){
 clock=Math.max(0,Math.min(lengthOfClip(),t))
 playing=false;dirty=true;showPlay()
}
$('seek').oninput=e=>seek(Number(e.target.value)/1000)
$('all').onclick=()=>{
 all=!all
 if(profiles[index][0]==='walk'&&clock>walk.stand)clock=walk.stand
 if(clock>lengthOfClip())clock=0
 playing=true;dirty=true;updateLabels()
}
$('play').onclick=()=>{playing=!playing;showPlay()}
$('rate').onclick=()=>{
 speed=speed===1?.5:speed===.5?.25:1
 $('rate').textContent=speed===1?'1×':speed===.5?'½×':'¼×'
}
function camera(z){
 zoom=z;press('wide',!z);press('close',z);dirty=true
}
$('wide').onclick=()=>camera(false)
$('close').onclick=()=>camera(true)
$('follow').onclick=()=>{follow=!follow;press('follow',follow);dirty=true}
function point(e){
 const b=stage.getBoundingClientRect()
 px=Math.max(-1,Math.min(1,2.4*((e.clientX-b.left)/b.width-.5)))
 py=Math.max(-1,Math.min(1,2.4*((e.clientY-b.top)/b.height-.39)))
}
stage.onpointerdown=point;stage.onpointermove=point
stage.onpointerleave=()=>{px=py=0}
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(e.key.toLowerCase()==='w'){choose(10);return}
 if(/^[0-9]$/.test(e.key)){choose(e.key==='0'?9:Number(e.key)-1);return}
 if(e.target.tagName==='INPUT')return
 if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();$('play').click()}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();seek(clock+(e.key==='ArrowRight'?.05:-.05))}
})
function download(blob,name){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob);link.download=name;document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
$('still').onclick=()=>{
 const file='Yang-'+profiles[index][0]+'-'+Math.round(clock*1000)+'.png'
 const size=zoom?932:1382,shot=makePlayer(art,size,zoom?[171,138,932,932]:cameras.portrait)
 const c=document.createElement('canvas');c.width=c.height=size
 c.getContext('2d').putImageData(new ImageData(shot.render(lastPose,true),size,size),0,0)
 c.toBlob(b=>download(b,file),'image/png')
}
$('anim').onclick=async()=>{
 const [key,label,duration]=profiles[index]
 $('anim').disabled=true
 const go=playing;playing=false;showPlay()
 try{
  const size=360,shot=makePlayer(art,size,cameras.portrait)
  const blob=await makeAnimation(size,duration,t=>shot.render(motion(key,t),true),f=>{
   $('hint').textContent='正在导出「'+label+'」　'+Math.round(100*f)+'%'
  })
  download(blob,'Yang-'+key+'.apng')
  $('hint').textContent='已生成「'+label+'」的透明动图。用浏览器打开 APNG 即可查看。'
 }catch(err){
  $('hint').textContent='导出失败。请在支持 CompressionStream 的浏览器中打开。'
 }finally{
  $('anim').disabled=false
  if(go&&profiles[index][0]===key){playing=true;showPlay()}
 }
}
$('loading').hidden=true
updateLabels();draw();requestAnimationFrame(frame)
})().catch(err=>{document.getElementById('loading').textContent='画稿载入失败，请重新打开完整版网页。';console.error(err)})
