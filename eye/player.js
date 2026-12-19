(()=>{
const $=id=>document.getElementById(id)
const planes=/* PLANES */.map(s=>Uint8ClampedArray.from(atob(s),c=>c.charCodeAt(0)))
const canvas=$('model'),ctx=canvas.getContext('2d')
const over=$('guide'),g=over.getContext('2d')
const main=makeRig(...planes,W)
const inspect=makeRig(...planes,628,detail)
const poses={live:'动画',source:'原稿',shut:'闭眼稿',skin:'皮肤底图'}
const knobs=[['x','水平视线',-100,100],['y','垂直视线',-100,100],['blink','闭眼程度',0,100],['smile','笑眼弧度',0,100],['pupil','瞳孔大小',70,130],['light','反光偏移',-100,100]]
let mode='live',single=false,speed=1,ref=false,tracking=false,mesh=false,t=0,last=0,gesture=null
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,pose={...neutral},mx=0,my=0,dirty=true
const press=(id,on)=>$(id).setAttribute('aria-pressed',String(on))
function showPlay(){
 $('play').setAttribute('aria-label',playing?'暂停':'播放')
 $('play').innerHTML='<svg viewBox="0 0 24 24"><path d="'+(playing?'M5 4H10V20H5ZM14 4H19V20H14Z':'M6 3L21 12L6 21Z')+'"/></svg>'
}
function select(key){
 mode=key;ref=false;press('ref',false)
 for(const id in poses)press(id,id===mode)
 dirty=true
}
function follow(on){
 tracking=on;press('track',on);dirty=true
}
function stop(){
 playing=false;gesture=null;follow(false);select('live');showPlay()
}
for(const [id,title,lo,hi] of knobs){
 const c=document.createElement('div')
 c.className='channel'
 c.innerHTML='<div class="row"><label for="p_'+id+'">'+title+'</label><output id="v_'+id+'" for="p_'+id+'"></output></div><input id="p_'+id+'" type="range" min="'+lo+'" max="'+hi+'" step="1">'
 $('knobs').append(c)
 $('p_'+id).oninput=e=>{stop();pose[id]=Number(e.target.value)/100}
}
function toggle(){
 const run=!playing||ref||mode!=='live'
 stop();playing=run;showPlay()
}
function seek(t0){
 stop();t=clamp(t0,0,5.4)
 pose=sequence(t)
}
$('play').onclick=toggle
$('time').oninput=e=>seek(Number(e.target.value)/1000)
$('slow').onclick=()=>{
 speed=speed===1?.25:1
 press('slow',speed!==1);$('slow').textContent=speed===1?'1×':'¼×'
}
for(const id in poses)$(id).onclick=()=>{if(id!=='live')stop();select(id)}
$('one').onclick=()=>{single=true;press('one',true);press('both',false);dirty=true}
$('both').onclick=()=>{single=false;press('one',false);press('both',true);dirty=true}
$('mesh').onclick=()=>{mesh=!mesh;press('mesh',mesh);select('live')}
$('ref').onclick=()=>{ref=!ref;press('ref',ref);dirty=true}
$('reset').onclick=()=>{stop();pose={...neutral};t=0}
$('track').onclick=()=>{
 if(tracking){follow(false);return}
 stop();pose={...neutral};mx=0;my=0;follow(true)
}
function aim(e){
 if(!tracking||ref)return
 const b=canvas.getBoundingClientRect()
 mx=clamp(2.2*((e.clientX-b.left)/b.width-.5),-1,1)
 my=clamp(2.2*((e.clientY-b.top)/b.height-.5),-1,1)
}
canvas.onpointerdown=aim;canvas.onpointermove=aim
canvas.onpointerleave=()=>{mx=my=0}
function act(happy){
 const wasTracking=tracking
 stop();follow(wasTracking)
 gesture={happy,elapsed:0,base:{...pose},duration:happy?1.26:.39}
}
$('blink').onclick=()=>act(false)
$('happy').onclick=()=>act(true)
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='INPUT')return
 if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();seek(t+(e.key==='ArrowRight'?.04:-.04))}
 if(e.key.toLowerCase()==='r'&&!e.repeat)$('ref').click()
})
function guides(view){
 const [x0,y0,vw,vh]=view
 const scale=over.width/vw
 g.setTransform(scale,0,0,scale,-x0*scale,-y0*scale)
 g.clearRect(x0,y0,vw,vh)
 for(const eye of single?[eyes[1]]:eyes){
  g.lineWidth=1.15
  const lines=[]
  for(let x=eye.xmin+3;x<eye.xmax-2;x+=4)lines.push([x,section(eye,x,pose).pos])
  for(const name of ['u','d']){
   g.strokeStyle=name==='u'?'#00ffce':'#f29a4a'
   g.beginPath();for(const [x,p] of lines)g.lineTo(x,p[name]);g.stroke()
   g.fillStyle=g.strokeStyle
   for(let i=0;i<lines.length;i+=4){const [x,p]=lines[i];g.beginPath();g.arc(x,p[name],1.6,0,7);g.fill()}
  }
  const motion=gaze(eye,pose)
  g.setLineDash([3,3]);g.strokeStyle='#006257'
  g.beginPath()
  for(let j=0;j<=1;j++){
   const ya=eye.isR?62:119,yb=eye.isR?165:219
   for(let n=0;n<=50;n++){
    const y=lerp(ya,yb,j?1-n/50:n/50)
    const x=(j?eye.irisR(y):eye.irisL(y))
    g.lineTo(eye.ox+motion.dx+(x-eye.ox-motion.tilt*(y-eye.oy)*motion.sy)*motion.sx,eye.oy+motion.dy+(y-eye.oy)*motion.sy)
   }
  }
  g.closePath();g.stroke();g.setLineDash([])
  const x=eye.ox+motion.dx+(eye.px-eye.ox)*motion.sx,y=eye.oy+motion.dy+(eye.py-eye.oy)*motion.sy
  g.strokeStyle='#f9fff4';g.beginPath();g.moveTo(x-6,y);g.lineTo(x+6,y);g.moveTo(x,y-6);g.lineTo(x,y+6);g.stroke()
 }
}
function paint(){
 const key=ref?'source':mode,view=single?detail:pairView
 const rig=single?inspect:main
 const [x0,y0,vw,vh]=view
 if(canvas.width!==rig.width){
  canvas.width=rig.width;canvas.height=rig.height
  over.width=rig.width*2;over.height=rig.height*2
 }
 if(key==='live'){
  ctx.putImageData(new ImageData(rig.render(pose),rig.width,rig.height),0,0)
 }else{
  const sheet=document.createElement('canvas')
  sheet.width=W;sheet.height=H
  sheet.getContext('2d').putImageData(new ImageData(planes[{source:0,shut:1,skin:2}[key]],W,H),0,0)
  ctx.clearRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(sheet,x0,y0,vw,vh,0,0,canvas.width,canvas.height)
 }
 over.hidden=!mesh||key!=='live'
 if(!over.hidden)guides(view)
 $('label').hidden=key==='live'&&!tracking
 $('label').textContent=key==='live'?'移动指针引导视线':poses[key]
 $('time').value=Math.round(t*1000)
 $('clock').textContent=t.toFixed(2)+' / 5.40'
 for(const [id] of knobs){
  const val=Math.round(100*pose[id])
  $('p_'+id).value=val
  $('v_'+id).textContent=val+'%'
 }
 dirty=false
}
function tick(ms){
 if(ms-last<1000/48&&!dirty){requestAnimationFrame(tick);return}
 const dt=last?Math.min(.066,(ms-last)/1000):0
 last=ms
 if(!ref&&mode==='live'){
  if(playing){
   t=(t+dt*speed)%5.4;pose=sequence(t);dirty=true
  }
  if(gesture){
   gesture.elapsed+=dt*speed
   const {base,duration,happy,elapsed}=gesture
   const a=elapsed/duration
   const w=curve(a,0,.33,happy?.69:.52,1)
   pose={...base,blink:lerp(base.blink,base.blink>.75&&!happy?0:1,w),smile:lerp(base.smile,happy?1:base.smile,w)}
   if(a>=1)gesture=null
   dirty=true
  }
  if(tracking){
   const f=1-Math.exp(-dt*17)
   pose.x=lerp(pose.x,mx,f);pose.y=lerp(pose.y,my,f)
   if(Math.abs(pose.x-mx)+Math.abs(pose.y-my)>.001)dirty=true
  }
 }
 if(dirty)paint()
 requestAnimationFrame(tick)
}
showPlay();paint();requestAnimationFrame(tick)
})()
