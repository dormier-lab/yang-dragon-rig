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
 }
 if(p.asleep===1)assert.equal(p.left,1)
 if(p.asleep>0)assert.ok(p.left>.8)
 const awake=napPose(finish+(1-j/100)*nap.exit,true)
 assert.ok(Math.abs(awake.asleep-p.asleep)<1e-8)
}
assert.ok(!sleeping.equals(Buffer.from(render(motion('nap',1.8),true))))
// Seated support, waistband pin, clearance and local lift over a raised knee.
assert.equal(clothAt(0).drop,0)
assert.equal(clothAt(walk.cycle).drop,0)
const settledCloth=clothAt(4)
assert.ok(settledCloth.drop>100 && settledCloth.drop<130)
assert.ok(coatUV(850,1220,settledCloth)[0]>930,'coat did not draw inward')
for(let i=0;i<=Math.round(walk.cycle*120);i++){
 const t=i/120,w=stance(t,true),c=clothAt(t)
 assert.deepEqual(coatUV(574,1027,c),[574,1027])
 assert.ok(Number.isFinite(c.sway))
 const clearance=Math.max(0,w.ground-w.y-1248)
 for(const h of [c.drop,...c.hem])assert.ok(h>=-1e-6 && h<=clearance+1e-6,'skirt clearance at '+t)
}
for(const t of [1.52,2.18]){
 const c=clothAt(t)
 assert.ok(hemAt(c,650)<hemAt(c,335)-30,'skirt should lift locally over the knee')
 // The knee is down by heel strike. Allow a short secondary bounce as
 // the weight transfers, then check that the panel is back at rest.
 assert.ok(Math.abs(hemAt(clothAt(t+.25),650)-settledCloth.drop)<2,'lift persisted after landing')
 assert.ok(Math.abs(hemAt(clothAt(t+.34),650)-settledCloth.drop)<5,'excessive rebound')
}
assert.ok(Math.abs(hemAt(clothAt(2.85),650)-settledCloth.drop)<2)
for(const [a,b] of [[.33,.65],[1.54,2.16],[3,3.24],[4.59,4.86]]){
 const first=walkPose(a),last=walkPose(b)
 assert.ok(Math.abs(first.roll-last.roll)>2,'rib cage held still '+a)
 assert.ok(Math.abs(first.lagX)+Math.abs(last.lagX)>2,'missing follow through '+a)
}
for(const t of [1.52,2.18]){
 const p=walkPose(t)
 assert.ok(p.roll*p.hip<0,'shoulders and hips must counter-rotate')
 assert.ok(p.armArc>110&&p.wave===0,'hand stuck to cheek')
}
assert.ok(walkPose(3.28).wave>.97&&walkPose(3.28).left>.85)
assert.equal(walkPose(4).armArc,0)
// The nearer leg passes in front on the first step, then the farther
// one passes behind. Test contact in screen space, including window travel.
for(const desk of [true,false]){
 const screenFoot=(i,t)=>{
  const u=Math.max(0,Math.min(1,(t-1.21)/1.24))
  return stance(t,desk).feet[i].x+(desk?267*u*u*(3-2*u):0)
 }
 const restX=[screenFoot(0,1.21),screenFoot(1,1.21)]
 const step=267*(desk?1:.75)
 assert.ok(restX[1]<restX[0])
 const seen=new Set(),crossings=[]
 let prev=-1
 for(let i=0;i<=124;i++){
  const t=1.21+i/100,{feet}=stance(t,desk)
  assert.ok(feet[0].air*feet[1].air<1e-10)
  const order=Math.sign(feet[1].x-feet[0].x)
  if(order!==prev)crossings.push(t)
  prev=order
  for(const [j,f] of feet.entries()){
   seen.add(f.key)
   assert.ok(f.kneeY<f.ankleY && f.ankleY<f.y)
   assert.ok(f.y<=f.ground+1e-7)
   const start=j===0?1.89:1.21,end=j===0?2.45:1.77
   if(t>start&&t<end)continue
   const target=restX[j]+(t>=end?step:0)
   assert.ok(Math.abs(screenFoot(j,t)-target)<1e-7,'support foot slips')
   assert.ok(Math.abs(f.y-f.ground)<1e-7,'sole misses ground')
  }
 }
 assert.equal(seen.size,8)
 assert.equal(crossings.length,2)
 assert.ok(crossings[0]<1.77&&crossings[1]>1.89)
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
