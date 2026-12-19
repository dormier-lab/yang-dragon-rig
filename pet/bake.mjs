// Bake small native frames from the same layered rig as the browser.
// The Windows application opens only the current frame, without a web engine.
import {openSync,closeSync,writeSync,renameSync,mkdirSync,statSync} from 'node:fs'
import {deflateRawSync} from 'node:zlib'
import {makePalette} from './indexed.mjs'
import {createRenderer} from '../actions/render.mjs'
import {clips,motion,nap,napPose,rest} from '../actions/motion.mjs'
import assert from 'node:assert/strict'
const root=new URL('dist/',import.meta.url)
mkdirSync(root,{recursive:true})
const small=process.argv.includes('--compact')
const size=small?256:288
// Downsample in premultiplied space to preserve narrow outlines and straps.
const source=createRenderer(size*2,'desk')
const resolved=new Uint8ClampedArray(size*size*4)
function render(p){
 const raw=source.render(p,true),row=size*8
 for(let y=0,k=0;y<size;y++)for(let x=0;x<size;x++,k+=4){
  const i=2*y*row+8*x,j=i+row
  const a=raw[i+3],b=raw[i+7],c=raw[j+3],d=raw[j+7],w=a+b+c+d
  for(let n=0;n<3;n++)resolved[k+n]=w
   ? (raw[i+n]*a+raw[i+n+4]*b+raw[j+n]*c+raw[j+n+4]*d)/w : 0
  resolved[k+3]=w/4
 }
 return resolved
}
const uint=v=>{const b=Buffer.alloc(4);b.writeUInt32LE(v);return b}
function idle(t){
 const phase=t*Math.PI/2.5
 const e=x=>{const k=Math.max(0,Math.min(x,1));return k*k*(3-2*k)}
 const breathe=(1-Math.cos(phase))*.5
 const blink=e((t-2.8)/.15)-e((t-3.01)/.22)
 return {...rest,left:blink,right:blink,lift:-7*breathe,shoulder:5*breathe,
  tilt:breathe*1.35,tail:1.75*Math.sin(phase),laptop:breathe*3,
  x:(e((t-1.1)/.23)-e((t-2.06)/.3))*(-.36),y:breathe*.23}
}
const parts=[['idle',5,12,idle]]
for(const key of ['hello','wink','think','laugh','sleep','walk']){
 const duration=clips.find(c=>c[0]===key)[2]
 parts.push([key,duration,key==='walk'?24:18,t=>motion(key,t)])
}
parts.push(['napIn',nap.enter,18,t=>napPose(t)],['nap',nap.period,12,t=>motion('nap',t)],['napOut',nap.exit,18,t=>napPose(nap.enter+nap.period+t,true)])
const palette=small?makePalette(parts.map(([,time,,pose])=>
 new Uint8Array(render({...pose(time*.42),onDesk:true})))):null
const file=new URL('Yang.tmp',root),out=new URL('Yang.pak',root)
const f=openSync(file,'w')
const write=b=>{for(let p=0;p<b.length;){const n=writeSync(f,b,p,b.length-p);if(!n)throw Error('short write');p+=n}}
const bgra=Buffer.alloc(size*size*4)
try{
 write(Buffer.from(small?'YNG2':'YNG1'));write(uint(size));write(uint(parts.length))
 if(small)write(palette.colors)
 for(const [name,time,fps,pose] of parts){
  const rate=small?(name==='walk'?24:name==='nap'||name==='idle'?10:16):fps
  const n=Math.round(time*rate)
  write(Buffer.from([name.length]));write(Buffer.from(name));write(uint(n));write(uint(Math.round(time*1000)))
  for(let i=0;i<n;i++){
   const pixels=render({...pose(time*i/n),onDesk:true})
   let opaque=0
   for(let j=0;j<pixels.length;j+=4){
    let a=pixels[j+3];if(a<7)a=0
    if(a){
     const x=(j/4)%size,y=Math.floor(j/4/size)
     assert.ok(x>0&&x<size-1&&y>0&&y<size-1,name+' touches frame edge on '+i)
     opaque++
    }
    bgra[j]=Math.round(pixels[j+2]*a/255)
    bgra[j+1]=Math.round(pixels[j+1]*a/255)
    bgra[j+2]=Math.round(pixels[j]*a/255)
    bgra[j+3]=a
   }
   assert.ok(opaque>.14*size*size)
   const frame=deflateRawSync(small?palette.encode(pixels):bgra,{level:small?9:3})
   write(uint(frame.length));write(frame)
  }
  console.log(name,n,time+'s')
 }
}finally{closeSync(f)}
renameSync(file,out)
console.log('Yang.pak',statSync(out).size,'bytes')
