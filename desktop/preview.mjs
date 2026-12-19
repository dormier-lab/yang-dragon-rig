// Render the desktop character in a seamless 4.5-second loop.
import {writeFileSync} from 'node:fs'
import {Resvg} from '@resvg/resvg-js'
import gif from 'gifenc'
import {pose,svg,follow} from './rig.mjs'

const width=400, height=450, fps=20, duration=4.5
const frameCount=Math.round(fps*duration)
const ramp=(t,a,b)=>{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return .5-.5*Math.cos(Math.PI*u)
}
const pulse=(t,a,b,c,d)=>ramp(t,a,b)-ramp(t,c,d)
function mix(a,b,k){
  const result={...a}
  for(const key in a){
    if(Number.isFinite(a[key]) && Number.isFinite(b[key])) result[key]+=k*(b[key]-a[key])
  }
  return result
}

function framePose(t) {
  const wink=pulse(t,.96,1.14,1.40,1.63)
  const smile=pulse(t,2.52,2.90,3.35,3.76)
  const glance=pulse(t,.10,.46,.74,1.19)
  const shift=pulse(t,1.46,1.97,2.38,2.85)
  const x=.56*glance-.37*shift
  const y=-.30*glance+.19*shift

  function sample(s){
    const idle=pose(s,x,y,'idle')
    const one=pose(s,x,y,'wink')
    const code=pose(s,x,y,'read')
    code.opennessL=code.opennessR=.81
    const joy=pose(s,x,y,'smile')
    // Override the rig's autonomous blink so it never conflicts with a wink.
    idle.opennessL=idle.opennessR=1
    one.opennessL=0
    one.opennessR=1
    joy.opennessL=joy.opennessR=0
    return mix(mix(mix(idle,one,wink),code,shift),joy,smile)
  }
  // Match the exact initial parameter values and velocities at the loop seam.
  const lead=.78
  const now=sample(t+lead)
  const p=t<=duration-lead ? now :
    mix(now,sample(t+lead-duration),ramp(t,duration-lead,duration))
  const blink=pulse(t,1.96,2.05,2.08,2.22)
  p.opennessL*=1-blink
  p.opennessR*=1-blink
  return p
}

const stars=[
  [88,115,19,'#63c7b1',.46], [127,88,7,'#e5af59',1.8],
  [710,128,12,'#dcac62',3.65], [754,185,6,'#61b8a5',.84],
  [40,391,10,'#edc576',3.33], [762,478,16,'#7bd2bd',1.46],
  [58,736,15,'#74cbb8',2.92], [106,770,6,'#e8b761',1.22],
  [744,791,9,'#d7ad65',.18]
]
function background(t){
  return '<g stroke="none"><rect width="800" height="900" fill="#fff9ee"/>'+
    stars.map(([x,y,r,color,offset])=>{
      const shimmer=Math.cos(2*Math.PI*(t-offset)/duration)
      const scale=(1+.14*shimmer)*r/10
      return '<path transform="translate('+x+' '+y+') scale('+scale+')" fill="'+color+
        '" d="M0 -14Q1 -1 10 0Q1 1 0 14Q-1 1 -10 0Q-1 -1 0 -14Z"/>'
    }).join('')+'</g>'
}

// Warm up a periodic loop before capturing it. Preserve the keyed
// eyelid timing and let the shoulders, wrists and plait follow the head.
const sequence=[]
const state=framePose(0)
for(let i=0;i<2*frameCount;i++){
  const target=framePose((i%frameCount)/fps)
  follow(state,target,1/fps)
  if(i>=frameCount)sequence.push({...state,opennessL:target.opennessL,opennessR:target.opennessR})
}
function raster(t){
  const source=svg(sequence[Math.round(t*fps)%frameCount]).replace(/<svg\b[^>]*>/,tag=>tag+background(t))
  const pixels=new Resvg(source,{
    font:{loadSystemFonts:false},fitTo:{mode:'width',value:2*width}
  }).render().pixels
  if(pixels.length!==width*height*16) throw Error('Unexpected image dimensions')
  // Two-by-two supersampling softens the subpixel movement of fine outlines.
  const buf=new Uint8Array(width*height*4), stride=width*8
  for(let y=0,d=0;y<height;y++){
    for(let x=0,s=2*y*stride;x<width;x++,s+=8,d+=4){
      for(let c=s;c<s+3;c++){
        buf[d+c-s]=(pixels[c]+pixels[c+4]+pixels[c+stride]+pixels[c+stride+4]+2)>>2
      }
      buf[d+3]=255
    }
  }
  return buf
}

// Use a single palette throughout and reserve zero for unchanged pixels.
const samples=new Uint8Array(8*width*height*4)
for(let i=0;i<8;i++) samples.set(raster(i*duration/8),4*width*height*i)
const palette=gif.quantize(samples,255)
const nearest=new Uint8Array(1<<24)
const previous=new Uint8Array(width*height), delta=new Uint8Array(width*height)
const stream=gif.GIFEncoder()
for(let i=0;i<frameCount;i++){
  const bytes=raster(i/fps)
  for(let j=0;j<delta.length;j++){
    const r=bytes[4*j],g=bytes[4*j+1],b=bytes[4*j+2],key=(r<<16)|(g<<8)|b
    const color=nearest[key] ||= 1+gif.nearestColorIndex(palette,[r,g,b])
    delta[j]=previous[j]===color ? 0 : color
    previous[j]=color
  }
  stream.writeFrame(delta,width,height,{
    palette:i===0 ? [[0,0,0],...palette] : undefined, transparent:i>0, transparentIndex:0,
    delay:1000/fps,dispose:1,repeat:0
  })
}
stream.finish()
writeFileSync(new URL('./preview.gif',import.meta.url),stream.bytesView())
console.log('preview.gif',width+' x '+height,frameCount+' frames',duration+'s',stream.bytesView().length+' bytes')
