// Run with node eye/preview.mjs. The renderer owns the camera and animation.
import {writeFileSync} from 'node:fs'
import gif from 'gifenc'
import {createRenderer} from './render.mjs'

const width=576, fps=25, duration=5.4
const total=Math.round(duration*fps)
const {height,draw}=await createRenderer(width)
if(!Number.isInteger(height)||height<1) throw Error('Invalid renderer height')
const size=width*height

// Keep a copy of each frame: draw() may recycle its buffer. Sample the whole
// loop, including brief eyelid poses, with a different pixel offset per frame.
const frames=[]
const stride=17, samplesPerFrame=Math.floor(size/stride)
const sample=new Uint8Array(4*samplesPerFrame*total)
for(let i=0,k=0;i<total;i++){
  const rgba=draw(i/fps)
  if(rgba.length!==4*size) throw Error('Unexpected pixel count in frame '+i)
  frames.push(new Uint8Array(rgba))
  for(let n=0,j=4*((i*7)%stride);n<samplesPerFrame;n++,j+=4*stride){
    sample[k++]=rgba[j];sample[k++]=rgba[j+1];sample[k++]=rgba[j+2];sample[k++]=255
  }
}

// One global palette prevents hue flicker. Keep index 0 for frame differences.
// Refine gifenc's RGB565 clusters against the original 8-bit channels.
const palette=gif.quantize(sample,255)
function nearest(r,g,b){
  let best=Infinity,index=0
  for(let i=0;i<palette.length;i++){
    const c=palette[i],dr=r-c[0],dg=g-c[1],db=b-c[2]
    const error=3*dr*dr+5*dg*dg+2*db*db
    if(error<best){best=error;index=i}
  }
  return index
}
for(let pass=0;pass<2;pass++){
  const sums=palette.map(()=>[0,0,0,0])
  for(let j=pass*4;j<sample.length;j+=4*13){
    const r=sample[j],g=sample[j+1],b=sample[j+2]
    const s=sums[nearest(r,g,b)]
    s[0]+=r;s[1]+=g;s[2]+=b;s[3]++
  }
  for(const [i,s] of sums.entries()){
    if(s[3]) for(let c=0;c<3;c++) palette[i][c]=Math.round(s[c]/s[3])
  }
}

// Mix nearby colors only when the reduction in gradient banding outweighs
// the extra grain. A screen-anchored threshold keeps the pattern still.
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
function pair(r,g,b){
  const i=nearest(r,g,b),c=palette[i]
  const er=r-c[0],eg=g-c[1],eb=b-c[2]
  if(3*er*er+5*eg*eg+2*eb*eb<18) return i+1
  let best=0,other=i,level=0
  for(let j=0;j<palette.length;j++){
    const p=palette[j],dr=p[0]-c[0],dg=p[1]-c[1],db=p[2]-c[2]
    const span=3*dr*dr+5*dg*dg+2*db*db
    if(!span||span>4000) continue
    const mix=(3*er*dr+5*eg*dg+2*eb*db)/span
    if(mix<=0) continue
    const gain=span*mix*(mix-(.12+span/9000)*(1-mix))
    if(gain>best){best=gain;other=j;level=Math.round(16*mix)}
  }
  return (i+1)|((other+1)<<8)|(level<<16)
}

const lookup=new Uint32Array(1<<24)
const previous=new Uint8Array(size),delta=new Uint8Array(size)
const stream=gif.GIFEncoder()
for(const [i,rgba] of frames.entries()){
  for(let y=0,k=0;y<height;y++){
    const row=(y&3)<<2
    for(let x=0;x<width;x++,k++){
      const r=rgba[k*4],g=rgba[k*4+1],b=rgba[k*4+2]
      const colors=lookup[(r<<16)|(g<<8)|b] ||= pair(r,g,b)
      const index=bayer[row+(x&3)]<(colors>>16)?(colors>>8)&255:colors&255
      delta[k]=index===previous[k]?0:index
      previous[k]=index
    }
  }
  stream.writeFrame(delta,width,height,{
    palette:i===0?[[0,0,0],...palette]:undefined,
    transparent:i>0,transparentIndex:0,dispose:1,delay:1000/fps,repeat:0
  })
}
stream.finish()
const bytes=stream.bytesView()
writeFileSync(new URL('./preview.gif',import.meta.url),bytes)
console.log('preview.gif',width+'×'+height,total+' frames',duration+'s',bytes.length+' bytes')
