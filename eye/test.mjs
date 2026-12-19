import assert from 'node:assert/strict'
import {makeRig,neutral,sequence,eyes,section,W,H,detail} from './rig.mjs'
import {textures} from './render.mjs'
import {readFileSync} from 'node:fs'
const maps=textures(),reference=maps[0]
const rig=makeRig(...maps)
assert.deepEqual(Buffer.from(rig.render(neutral)),Buffer.from(reference))
assert.deepEqual(Buffer.from(rig.draw(0)),Buffer.from(rig.draw(5.4)))
const page=readFileSync(new URL('./index.html',import.meta.url),'utf8')
for(const d of maps)assert(page.includes(Buffer.from(d).toString('base64')))
assert(!/\b(?:src|href)\s*=\s*["'](?:https?:)?\/\//i.test(page))
const clip=makeRig(...maps,detail[2],detail)
let worst=0,full=0
for(let n=0;n<135;n++){
 const p=sequence(n/25)
 const fullFrame=rig.render(p)
 const close=clip.render(p)
 for(let row=0;row<detail[3];row++){
  const ix=4*((row+detail[1])*W+detail[0]),stride=detail[2]*4
  assert(Buffer.from(fullFrame.buffer,ix,stride).equals(Buffer.from(close.buffer,row*stride,stride)))
 }
 if(p.blink===1)full++
 for(let i=3;i<W*H*4;i+=4)assert.equal(fullFrame[i],reference[i])
 for(const eye of eyes)for(let x=eye.xmin;x<=eye.xmax;x++){
  const {pos}=section(eye,x,p)
  assert(Number.isFinite(pos.u)&&pos.u<=pos.d)
  if(p.blink===1)worst=Math.max(worst,pos.d-pos.u)
 }
}
assert(full>0&&worst===0)
for(const which of ['left','right']){
 const out=rig.render({[which]:1})
 let changed=0
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=4*(y*W+x)
  if(out[i]!==reference[i]){
   assert.equal(x<W/2,which==='left')
   changed++
  }
 }
 assert(changed>2000)
}
console.log('PASS: neutral RGBA, 135 frames, reference alpha, single-eye crop, seamless endpoints, isolated winks, offline textures.',{full,worst})
