// node actions/preview.mjs  (optional environment: GIF_WIDTH, GIF_FPS)
import {writeFileSync} from 'node:fs'
import gif from 'gifenc'
import {createRenderer} from './render.mjs'

import {clips,motion,napPose,nap as timing} from './motion.mjs'
const grid=process.argv.includes('--grid'),wake=process.argv.includes('--wake')
const detail=process.argv.includes('--nap-close')
const settle=process.argv.includes('--settle')
const nap=process.argv.includes('--nap')||detail||settle,walk=process.argv.includes('--walk')
if([grid,wake,nap,walk].filter(Boolean).length>1)throw Error('Choose a single preview')
const file=settle?'settle.gif':walk?'walk.gif':grid?'nine.gif':wake?'wake.gif':detail?'nap-close.gif':nap?'nap.gif':'preview.gif'
const width=Number(process.env.GIF_WIDTH??(settle?392:walk?448:grid?648:detail?544:wake?512:nap?440:408))
const fps=Number(process.env.GIF_FPS??(settle?16:grid||wake||nap||walk?20:16))
if(!Number.isInteger(width)||width<4||width>65535) throw Error('Invalid GIF_WIDTH')
if(!Number.isInteger(fps)||fps<1||fps>50) throw Error('GIF_FPS must be an integer from 1 to 50')
const duration=settle?timing.enter+timing.period+timing.exit:walk?clips.find(c=>c[0]==='walk')[2]:grid?3.2:wake||nap?clips.find(c=>c[0]===(nap?'nap':'sleep'))[2]:8,count=Math.round(duration*fps),budget=8_900_000
function mosaic(){
 if(width%3)throw Error('Use a multiple of three for the contact sheet')
 const tile=width/3,stage=createRenderer(2*tile,'portrait')
 const board=new Uint8ClampedArray(width*width*4)
 return {height:width,draw(t){
  for(let n=0;n<9;n++){
   const [key,,period]=clips[n+1]
   const time=period*Math.min(1,t/(.70*duration+.30*period))
   const a=stage.render(motion(key,time))
   for(let j=0;j<tile;j++)for(let i=0;i<tile;i++){
    const u=(2*j*stage.width+2*i)*4,v=((Math.floor(n/3)*tile+j)*width+(n%3)*tile+i)*4
    for(let k=0;k<3;k++){
     const l=u+k,r=l+stage.width*4
     board[v+k]=(a[l]+a[l+4]+a[r]+a[r+4])/4
     if((i===0&&n%3)||(j===0&&n>=3))board[v+k]=[197,212,198][k]
    }
    board[v+3]=255
   }
  }
  return board
 }}
}
const scene=grid?mosaic():createRenderer(width,wake?'face':detail?'dozing':nap||walk?'portrait':'stage')
const {height}=scene,draw=settle?t=>scene.render(napPose(t,true)):walk?t=>scene.draw(t,'walk'):wake||nap?t=>scene.draw(t,nap?'nap':'sleep'):scene.draw
if(!Number.isInteger(height)||height<1||height>65535) throw Error('Invalid renderer height')
const size=width*height

// Draw only once. The renderer can reuse its buffer, so keep our own copies.
// Stagger the sampling lattice across the whole loop to include short gestures.
const frames=[]
const stride=Math.max(1,Math.floor(size*count/1_600_000))
const sampleCount=Math.floor(size/stride)
const sample=new Uint8Array(sampleCount*count*4)
for(let i=0,k=0;i<count;i++){
  const rgba=draw(i/fps)
  if(rgba.length!==4*size) throw Error('Unexpected pixel count at frame '+i)
  frames.push(new Uint8Array(rgba))
  for(let n=0,j=4*(i%stride);n<sampleCount;n++,j+=4*stride){
    sample[k++]=rgba[j];sample[k++]=rgba[j+1];sample[k++]=rgba[j+2];sample[k++]=255
  }
}

// Share one palette between frames to avoid flicker. Refine the RGB565 clusters
// with the original 8-bit colors, giving extra weight to luminance differences.
let palette
const norm=(r,g,b)=>3*r*r+5*g*g+2*b*b
function nearest(r,g,b){
  let best=Infinity,index=0
  for(let i=0;i<palette.length;i++){
    const c=palette[i],error=norm(r-c[0],g-c[1],b-c[2])
    if(error<best){best=error;index=i}
  }
  return index
}
function fitPalette(colors){
  palette=gif.quantize(sample,colors)
  for(let pass=0;pass<3;pass++){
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
}

// Near a gradient boundary, find a second nearby color that improves the
// local average. Penalize noisy, high-contrast pairs and anchor dithering
// to screen coordinates so the texture stays steady between frames.
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
function pair(r,g,b){
  const i=nearest(r,g,b),c=palette[i]
  const er=r-c[0],eg=g-c[1],eb=b-c[2]
  if(norm(er,eg,eb)<18) return i+1
  let best=0,other=i,level=0
  for(let j=0;j<palette.length;j++){
    const p=palette[j],dr=p[0]-c[0],dg=p[1]-c[1],db=p[2]-c[2]
    const span=norm(dr,dg,db)
    if(!span||span>4000) continue
    const mix=(3*er*dr+5*eg*dg+2*eb*db)/span
    if(mix<=0) continue
    const gain=span*mix*(mix-(.12+span/9000)*(1-mix))
    if(gain>best){best=gain;other=j;level=Math.round(16*mix)}
  }
  return (i+1)|((other+1)<<8)|(level<<16)
}
function indexFrames(){
  const lookup=new Uint32Array(1<<24)
  for(const rgba of frames){
    for(let y=0,k=0;y<height;y++){
      const row=(y&3)<<2
      for(let x=0;x<width;x++,k+=4){
        const r=rgba[k],g=rgba[k+1],b=rgba[k+2]
        const colors=lookup[(r<<16)|(g<<8)|b] ||= pair(r,g,b)
        // The source is opaque. Reuse its alpha byte for the palette index.
        rgba[k+3]=bayer[row+(x&3)]<(colors>>16)?(colors>>8)&255:colors&255
      }
    }
  }
}
const ticks=i=>Math.round(100*i/fps)
function encode(tolerance){
  const table=[[0,0,0],...palette]
  const stream=gif.GIFEncoder()
  const previous=new Uint8Array(size),delta=new Uint8Array(size)
  for(const [i,rgba] of frames.entries()){
    // Compare to the color actually on screen. Small changes must not accumulate
    // into ghosting. Release this threshold near the seam to match frame zero.
    const limit=10*(tolerance*Math.min(1,(count-1-i)/(.25*fps)))**2
    for(let k=0,j=0;k<size;k++,j+=4){
      const prev=previous[k],next=rgba[j+3],c=table[prev]
      if(prev===next || (prev && norm(rgba[j]-c[0],rgba[j+1]-c[1],rgba[j+2]-c[2])<=limit)){
        delta[k]=0
      }else{
        previous[k]=delta[k]=next
      }
    }
    stream.writeFrame(delta,width,height,{
      palette:i===0?table:undefined,transparent:i>0,transparentIndex:0,
      colorDepth:table.length<=128?7:8,dispose:1,delay:10*(ticks(i+1)-ticks(i)),repeat:0
    })
  }
  stream.finish()
  return stream.bytesView()
}

// For particularly busy shots, try a 7-bit palette before raising the temporal
// threshold further. Neither pass changes the requested dimensions or timing.
let bytes
for(const [colors,levels] of [[255,[2,4,5.5,7]],[127,[6.5,8,9.5]]]){
  fitPalette(colors)
  indexFrames()
  for(const tolerance of levels){
    bytes=encode(tolerance)
    console.log(palette.length,'colors, tolerance',tolerance,'—',bytes.length,'bytes')
    if(bytes.length<=budget) break
  }
  if(bytes.length<=budget) break
}
if(bytes.length>budget) console.warn('Above target size. Try GIF_WIDTH=464 or GIF_FPS=16.')
writeFileSync(new URL(file,import.meta.url),bytes)
console.log(file,width+'×'+height,count+' frames',duration+'s')
