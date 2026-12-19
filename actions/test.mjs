// Run from the repository root with Node 24. Decode every exported frame.
import assert from 'node:assert/strict'
import {inflateSync,crc32} from 'node:zlib'
import {clips,motion,rest,nap,napPose,walk,walkPose} from './motion.mjs'
import {createRenderer} from './render.mjs'
import {stance} from './stride.mjs'
import {clothAt,hemAt,coatUV} from './cloth.mjs'
import {makeAnimation} from './apng.mjs'

const size=360, stride=4*size
const {render}=createRenderer(size,'portrait')
const neutral=Buffer.from(render(rest,true))
const signatures=new Set()
function checkFrame(image,id){
 let solid=0
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const a=image[(y*size+x)*4+3]
  if(x===0||x===size-1||y===0||y===size-1)assert.equal(a,0,id+' touches the border')
  if(a===255)solid++
 }
 assert.ok(solid>size*size*.14,id+' has no subject')
}
function checkFile(buf,hashes,duration){
 assert.equal(buf.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
 let at=8,seq=0,frame=0,controls=0,time=0
 const types=[]
 while(at<buf.length){
  const n=buf.readUInt32BE(at),end=at+8+n
  const type=buf.toString('ascii',at+4,at+8),data=buf.subarray(at+8,end)
  types.push(type)
  assert.equal(crc32(buf.subarray(at+4,end)),buf.readUInt32BE(end))
  at=end+4
  if(type==='IHDR'){
   assert.equal(data.readUInt32BE(0),size)
   assert.equal(data.readUInt32BE(4),size)
   assert.equal(data[9],6)
  }
  if(type==='acTL'){
   assert.equal(data.readUInt32BE(0),hashes.length)
   assert.equal(data.readUInt32BE(4),0)
  }
  if(type==='fcTL'||type==='fdAT')assert.equal(data.readUInt32BE(0),seq++)
  if(type==='fcTL'){
   assert.equal(data.readUInt32BE(4),size)
   assert.equal(data.readUInt32BE(8),size)
   assert.equal(data.readUInt16BE(24),0)
   time+=data.readUInt16BE(20)/data.readUInt16BE(22)
   controls++
  }
  if(type==='IDAT'||type==='fdAT'){
   assert.equal(controls,frame+1)
   assert.equal(type,frame===0?'IDAT':'fdAT')
   const rows=inflateSync(data.subarray(frame===0?0:4))
   assert.equal(rows.length,(stride+1)*size)
   const image=Buffer.alloc(size*stride)
   for(let y=0;y<size;y++){
    const start=y*(stride+1)
    assert.equal(rows[start],1)
    for(let i=0;i<stride;i++){
     const index=y*stride+i
     image[index]=rows[start+1+i]+(i<4?0:image[index-4])
    }
   }
   assert.equal(crc32(image),hashes[frame++])
  }
 }
 assert.equal(at,buf.length)
 assert.deepEqual(types.slice(0,3),['IHDR','acTL','fcTL'])
 assert.equal(types.at(-1),'IEND')
 assert.equal(frame,hashes.length)
 assert.equal(controls,frame)
 assert.ok(Math.abs(time-duration)<.03)
}
// The quiet gestures keep their lips closed. The short intake of breath
// follows the head lift, with a much smaller opening than the smiling mouth.
for(const key of ['think','no','sleep']){
 const duration=key==='sleep'?2.1:clips.find(c=>c[0]===key)[2]
 for(let j=0;j<=120;j++)assert.equal(motion(key,duration*j/120).jaw,0)
}
for(const [key,t] of [['sleep',2.26],['debug',.95],['talk',.56],['talk',1.46]]){
 const pose=motion(key,t)
 assert.ok(pose.quiet>.95 && pose.jaw>.2 && pose.jaw<=.55)
}
assert.equal(motion('sleep',2.52).jaw,0)
// In the short nod the fingers slide down and curl. They take longer
// than the head to recover and never fully release the computer.
const droop=motion('sleep',1.95),jolt=motion('sleep',2.22)
assert.ok(droop.slide>.95 && droop.curl>.9 && droop.point>12)
assert.ok(droop.lap>.5 && droop.fold>.25 && droop.fold<.6 && !droop.loose)
assert.ok(jolt.nod<0 && jolt.slide>.75 && jolt.lap>.5,'hand jumped with the head')
for(const key of ['slide','curl','lap','fold'])assert.equal(motion('sleep',2.9)[key],0)
// The nap plays its lead-in only once. The repeating section and APNG
// must never pass through an awake pose, even with a long running clock.
const sleeping=Buffer.from(render(motion('nap',0),true))
assert.ok(!neutral.equals(sleeping))
const finish=nap.enter+nap.period
for(const t of [0,finish+nap.exit])assert.ok(neutral.equals(Buffer.from(render(napPose(t,true),true))))
for(const t of [nap.enter,finish])assert.ok(sleeping.equals(Buffer.from(render(napPose(t,true),true))))
for(let j=0;j<=256;j++){
 const t=nap.period*j/256
 const p=motion('nap',t)
 assert.equal(p.left,1)
 assert.equal(p.right,1)
 assert.equal(p.jaw,0)
 assert.equal(p.curl,1)
 assert.equal(p.lap,1)
 assert.equal(p.fold,1)
 assert.equal(p.loose,1)
 assert.equal(p.asleep,1)
 assert.equal(p.drowsy,1)
 assert.equal(p.blush,0)
 const next=napPose(nap.enter+t+8*nap.period)
 for(const k of Object.keys(p)){
  if(k!=='phase')assert.ok(Math.abs(next[k]-p[k])<1e-8,'nonperiodic '+k)
 }
}
for(let j=0;j<=100;j++){
 const p=napPose(nap.enter*j/100,true)
 assert.equal(p.jaw,0)
 if(j>0){
  const before=napPose(nap.enter*(j-1)/100,true)
  assert.ok(p.left>=before.left)
  assert.ok(p.asleep>=before.asleep)
  for(const key of ['lap','fold','loose'])assert.ok(p[key]>=before[key] && p[key]-before[key]<.06,key+' jumped')
 }
 // The base reaches the lap first. Keep a grip until it is supported.
 assert.ok(p.lap>=p.fold && p.fold>=p.loose)
 if(p.loose>.1)assert.ok(p.lap>.97 && p.fold>.75)
 if(p.asleep===1)assert.equal(p.left,1)
 if(p.asleep>0)assert.ok(p.left>.8)
 const awake=napPose(finish+(1-j/100)*nap.exit,true)
 for(const key of ['asleep','lap','fold','loose'])assert.ok(Math.abs(awake[key]-p[key])<1e-8)
}
assert.ok(!sleeping.equals(Buffer.from(render(motion('nap',1.8),true))))
// Measure the middle 80% of the actual rise and descent in seconds.
// Extending the lead-in alone should not pass this pacing check.
function transfer(start,end,direction){
 let previous=0,first,last
 for(let i=0;i<=Math.ceil((end-start)*120);i++){
  const t=Math.min(start+i/120,end),{rise}=stance(t,true)
  const progress=direction==='up'?rise:1-rise
  assert.ok(progress>=previous && progress-previous<.015,'abrupt weight transfer at '+t)
  if(progress>=.1 && first===undefined)first=t
  if(progress>=.9 && last===undefined)last=t
  previous=progress
 }
 assert.equal(previous,1)
 return last-first
}
assert.ok(transfer(0,walk.start,'up')>.55)
assert.ok(transfer(walk.stand,walk.cycle,'down')>.7)
const seated=stance(0,true),lean=stance(.38,true)
const gather=walkPose(.38)
assert.ok(lean.rise===0 && lean.y>seated.y+4 && gather.bow>.9 && gather.nod>24 && gather.compress>40,'missing forward anticipation')
for(const t of [.78,5.43]){
 const w=stance(t,true),leg=w.feet[0]
 assert.ok(leg.kneeX-leg.x>25 && w.rise>.2 && w.rise<.6,'knee did not bend at '+t)
 assert.ok(w.feet[1].kneeX<w.feet[1].x-23,'both knees leaned to the same side')
 if(t>walk.stand)assert.ok(walkPose(t).bow>.85 && walkPose(t).compress>35,'missing forward hinge before sitting')
}
// The two cameras can have different framing but neither should pan
// during the vertical weight transfer. Test the waist against the
// actual ankle midpoint, also when the eyes are shut.
for(const desk of [true,false])for(const [a,b] of [[.42,1.345],[4.70,5.93]]){
 const mid=w=>(w.feet[0].x+w.feet[1].x)/2
 const base=mid(stance(a,desk))
 for(let i=0;i<=(b-a)*120;i++){
  const t=a+i/120,p=walkPose(t),w=stance(t,desk)
  assert.ok(Math.abs(mid(w)-base)<.01,'camera drift at '+t)
  assert.ok(Math.abs((w.x-mid(w))/w.scale-36)<4,'pelvis missed ankle midpoint at '+t)
  assert.ok(p.level>.99 && Math.abs(p.bendX)<4 && Math.abs(p.roll)<1,'lateral bend at '+t)
 }
}
// Measure both green irises on the actual unmirrored desktop render.
const side=420,deskPlayer=createRenderer(side,'desk'),pitch=1780/side
function eyeCentres(t){
 const w=stance(t,true),p=walkPose(t),img=deskPlayer.render({...p,onDesk:true},true)
 const centre=(w.feet[0].x+w.feet[1].x)/2
 const sockets=[[0,0,0],[0,0,0]]
 for(let j=0;j<side;j++){
  const y=(j+.5)*pitch-458-w.y
  if(y<402||y>645)continue
  for(let i=0;i<side;i++){
   const x=(i+.5)*pitch-263-centre
   if(Math.abs(x)>189||Math.abs(x)<22)continue
   const k=4*(j*side+i),r=img[k],g=img[k+1],b=img[k+2]
   if(g-r<26||g<b||g<72||img[k+3]<205)continue
   const a=sockets[+(x>0)]
   a[0]+=x;a[1]+=y;a[2]++
  }
 }
 return sockets.map(([x,y,n])=>[x/n,y/n,n])
}
for(const t of [.65,.78,.96,1.12,1.23,1.26,1.33,4.7,4.94,5.15,5.33,5.91,6]){
 const [[l,y,n],[r,v,m]]=eyeCentres(t)
 assert.ok(n>90 && m>90 && r-l>174,'missing iris at '+t)
 assert.ok(Math.abs((r+l)/2)<12 && Math.abs(y-v)<10,'off-axis face at '+t)
}
// Seated support, waistband pin, clearance and local lift over a raised knee.
assert.equal(clothAt(0).drop,0)
assert.equal(clothAt(walk.cycle).drop,0)
const settledCloth=clothAt(walk.stand)
assert.ok(settledCloth.drop>100 && settledCloth.drop<130)
assert.ok(coatUV(850,1220,settledCloth)[0]>930,'coat did not draw inward')
for(let i=0;i<=Math.round(walk.cycle*120);i++){
 const t=i/120,w=stance(t,true),c=clothAt(t)
 assert.deepEqual(coatUV(574,1027,c),[574,1027])
 assert.ok(Number.isFinite(c.sway))
 const clearance=Math.max(0,w.ground-w.y-1248)
 for(const h of [c.drop,...c.hem])assert.ok(h>=-1e-6 && h<=clearance+1e-6,'skirt clearance at '+t)
}
// Sample the spring response just after the knee passes its high point.
const passing=[...walk.steps].reverse().map(([a,b])=>walk.start+a+(b-a)*.53)
for(const t of passing){
 const c=clothAt(t)
 assert.ok(hemAt(c,650)<hemAt(c,335)-30,'skirt should lift locally over the knee')
 // The knee is down by heel strike. Allow a short secondary bounce as
 // the weight transfers, then check that the panel is back at rest.
 assert.ok(Math.abs(hemAt(clothAt(t+.25),650)-settledCloth.drop)<2,'lift persisted after landing')
 assert.ok(Math.abs(hemAt(clothAt(t+.34),650)-settledCloth.drop)<5,'excessive rebound')
}
assert.ok(Math.abs(hemAt(clothAt(walk.start+walk.advanceDuration+.4),650)-settledCloth.drop)<2)
for(const [a,b] of [[.44,.95],[5.43,5.86]]){
 const first=walkPose(a),last=walkPose(b)
 assert.ok(Math.abs(first.nod-last.nod)>7,'no change of pitch '+a)
 assert.ok(Math.abs(first.lagY)+Math.abs(last.lagY)>15,'missing vertical follow through '+a)
}
for(const [a,b] of [[2.04,2.66],[3.5,3.74]]){
 const first=walkPose(a),last=walkPose(b)
 assert.ok(Math.abs(first.roll-last.roll)>2,'rib cage held still '+a)
 assert.ok(Math.abs(first.lagX)+Math.abs(last.lagX)>2,'missing follow through '+a)
}
for(const t of passing){
 const p=walkPose(t)
 assert.ok(p.roll*p.hip<0,'shoulders and hips must counter-rotate')
 assert.ok(p.view===3 && p.hug===1 && p.fold===1 && !p.wave,'both arms must brace the closed computer while walking')
}
assert.ok(walkPose(3.78).wave>.97&&walkPose(3.78).left>.85)
assert.equal(walkPose(walk.stand).armArc,0)
// An animated channel that the renderer ignores still passes pose tests.
// Isolate each one and require a visible change, excluding transparent RGB.
for(const [pose,keys] of [[motion('nap',0),['lap','fold','loose']],[droop,['slide']],[walkPose(.78),['level','bow']],[walkPose(passing[0]),['tuck','view','hip','roll']]]){
 const frame=Buffer.from(render(pose,true))
 for(const key of keys){
  const other=render({...pose,[key]:0},true)
  let changed=0
  for(let i=0;i<frame.length;i+=4){
   if(Math.max(frame[i+3],other[i+3])<128)continue
   for(let j=i;j<i+4;j++)if(Math.abs(frame[j]-other[j])>18){changed++;break}
  }
  assert.ok(changed>500,key+' had no visible effect on the pose')
 }
}
// Check the complete entrance and exit of the turn, including the blink.
for(const fps of [24,60,120]){
 const angles=[]
 for(let i=0;i<walk.cycle*fps;i++){
  const p=walkPose(i/fps),angle=p.view||0
  if(angles.at(-1)!==angle)angles.push(angle)
  if(angle)assert.ok(p.book===1 && p.hug>.97 && p.wave<.06,'hand changed during pivot')
 }
 assert.deepEqual(angles,[0,1,2,3,2,1,0])
}
// The nearer leg passes in front on the first step, then the farther
// one passes behind. Test contact in screen space, including window travel.
for(const desk of [true,false]){
 const screenFoot=(i,t)=>{
  const u=Math.max(0,Math.min(1,(t-walk.start)/walk.advanceDuration))
  return stance(t,desk).feet[i].x+(desk?walk.distance*u*u*(3-2*u):0)
 }
 const restX=[screenFoot(0,walk.start),screenFoot(1,walk.start)]
 const step=walk.distance*(desk?1:.75)
 assert.ok(restX[1]<restX[0])
 const seen=new Set(),crossings=[]
 let prev=-1,lastHip=-Infinity
 for(let i=0;i<=Math.round(100*walk.advanceDuration);i++){
  const t=walk.start+i/100,{feet}=stance(t,desk)
  const p=walkPose(t)
  assert.ok(p.tuck>.95 && p.fold===1 && p.hug===1 && !p.loose,'the computer left the chest')
  assert.ok(feet[0].air*feet[1].air<1e-10)
  const hip=stance(t,desk).x+screenFoot(0,t)-feet[0].x
  assert.ok(hip>lastHip && (lastHip===-Infinity||hip-lastHip<4),'pelvis halted, reversed or snapped')
  lastHip=hip
  assert.ok(p.wave===0 && (p.view===3||p.view===2),'waved before regaining balance')
  if(feet.some(f=>f.air>.001))assert.equal(p.view,3,'changed angle in midair')
  const order=Math.sign(feet[1].x-feet[0].x)
  if(order!==prev)crossings.push(t)
  prev=order
  for(const [j,f] of feet.entries()){
   seen.add(f.key)
   assert.ok(f.kneeY<f.ankleY && f.ankleY<f.y)
   assert.ok(f.y<=f.ground+1e-7)
   const start=walk.start+walk.steps[j][0],end=walk.start+walk.steps[j][1]
   if(t>start&&t<end)continue
   const target=restX[j]+(t>=end?step:0)
   assert.ok(Math.abs(screenFoot(j,t)-target)<1e-7,'support foot slips')
   assert.ok(Math.abs(f.y-f.ground)<1e-7,'sole misses ground')
  }
 }
 assert.equal(seen.size,8)
 assert.equal(crossings.length,2)
 assert.ok(crossings[0]<walk.start+walk.steps[1][1]&&crossings[1]>walk.start+walk.steps[0][0])
 const transfer=stance(walk.start+.565,desk).feet
 assert.ok(!transfer[0].air&&!transfer[1].air)
 assert.ok(transfer[0].ankleX>transfer[0].x+8,'heel did not lift while the toe stayed planted')
}
const standing=Buffer.from(render(walkPose(walk.stand,true),true))
assert.ok(!neutral.equals(standing))
assert.ok(standing.equals(Buffer.from(render(walkPose(walk.stand+walk.hold,true),true))))
for(const [key,,duration] of clips.slice(1)){
 const hashes=[]
 for(const t of [0,duration]){
  const pose=motion(key,t)
  const first=key==='nap'?sleeping:neutral
  assert.ok(first.equals(Buffer.from(render(pose,true))),key+' must loop without a jump')
 }
 const blob=await makeAnimation(size,duration,t=>{
  const pose=motion(key,t)
  assert.ok(Object.values(pose).every(Number.isFinite))
  const image=Buffer.from(render(pose,true))
  checkFrame(image,key+' @ '+t)
  hashes.push(crc32(image))
  return image
 })
 assert.equal(hashes.length,Math.round(duration*16))
 assert.ok(new Set(hashes).size>hashes.length/2)
 signatures.add(hashes.join(','))
 checkFile(Buffer.from(await blob.arrayBuffer()),hashes,duration)
 console.log(key,hashes.length,'frames OK,',blob.size,'bytes')
}
assert.equal(signatures.size,11)
