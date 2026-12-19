// node pet/preview.mjs [--detail] [--out path.gif]
// Reproduce the desktop motion against a stationary twilight backdrop.
import {writeFileSync} from 'node:fs'
import gif from 'gifenc'
import {createRenderer} from '../actions/render.mjs'
import {motion,walk} from '../actions/motion.mjs'

const detail=process.argv.includes('--detail'),out=process.argv.indexOf('--out')
const file=out>0?process.argv[out+1]:new URL(detail?'walk-detail.gif':'walk.gif',import.meta.url)
const width=520,height=detail?320:420,n=width*height
const travel=walk.distance/walk.deskWidth
const side=detail?800:420,aa=detail?1:2,source=side*aa
const frameCount=Math.round(24*walk.cycle)
const first=detail?3:0,end=detail?Math.ceil(24*(walk.start+1.66)):frameCount
const ticks=i=>Math.round((detail?250:100)*walk.cycle*i/frameCount)
const unit=x=>Math.min(1,Math.max(0,x))
const mix=(x,y,t)=>x+(y-x)*unit(t)
const light=(x,y,r)=>unit(1-Math.hypot(x,y)/r)**2

// Draw this only once, including the small glints. The actor is the only
// moving element so that a planted shoe can be checked against the ground.
function sky(){
  const stars=[[36,49,6],[59,86,2],[325,57,3],[351,93,6],[78,36,2],[311,24,1.9],
    [30,147,2],[362,161,1.7],[218,26,2],[339,214,3],[72,201,4],[178,69,3],
    [299,142,2],[106,110,2]]
  const frame=new Uint8ClampedArray(n*4)
  for(let j=0,k=0;j<height;j++)for(let i=0;i<width;i++,k+=4){
    const x=i*390/width,y=detail?200+106*j/height:j*306/height
    const q=y/306,halo=light(x-177,y-153,276),rim=light(x-382,y-248,244)
    const col=[39+70*q+49*halo+63*rim,67+93*q+40*halo+19*rim,80+84*q+22*halo-28*rim]
    let glow=0
    for(const [u,v,r] of stars){
      const dx=Math.abs(x-u),dy=Math.abs(y-v)
      if(dx<r*3&&dy<r*3)glow+=.4*light(dx,dy,r*2.7)+.75*unit(1-(Math.sqrt(dx)+Math.sqrt(dy))**2/(r*1.35))**.45
    }
    const far=247+12*Math.sin(x/61+1.5)-x*.036,near=254+9*Math.cos(x/54)
    for(let c=0;c<3;c++){
      let a=mix(col[c],[255,231,184][c],glow)
      a=mix(a,[131,158,153][c],.55*(y-far))
      a=mix(a,[98,141,137][c],.61*(y-near))
      a=mix(a,[139,170,155][c],.8*(y-267))
      frame[k+c]=mix(a,[210,213,181][c],.3*(y-268)/37)
    }
    frame[k+3]=255
  }
  return frame
}

const background=sky(),player=createRenderer(source,'desk')
function draw(i){
  const time=walk.cycle*i/frameCount
  const s=unit((time-walk.start)/walk.advanceDuration)
  const offset=Math.round(side*travel*s*s*(3-2*s))
  const left=Math.round((width-side*(1+travel))/2)+offset,top=height-side
  const image=player.render({...motion('walk',time),onDesk:true},true)
  const frame=background.slice()
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const k=4*(y*width+x)
    const u=(x-left-side/2)/(.39*side),v=(y-top-.957*side)/(.058*side)
    const shadow=.28*unit(1-u*u-v*v)**2
    if(shadow)for(let c=0;c<3;c++)frame[k+c]=mix(frame[k+c],[24,56,51][c],shadow)
    if(x<left||x>=left+side)continue
    const a=4*aa*((y-top)*source+x-left)
    if(aa===1){
      const opacity=image[a+3]/255
      for(let c=0;c<3;c++)frame[k+c]=mix(frame[k+c],image[a+c],opacity)
    }else{
      // Resolve 2x2 subpixels with premultiplied weights to keep fine dark
      // outlines, the inside of the hair, and the ankle bows clean.
      const b=a+4*source,A=image[a+3],B=image[a+7],C=image[b+3],D=image[b+7]
      const sum=A+B+C+D
      if(sum)for(let c=0;c<3;c++)frame[k+c]=((1020-sum)*frame[k+c]+A*image[a+c]
        +B*image[a+4+c]+C*image[b+c]+D*image[b+4+c])/1020
    }
  }
  return frame
}

const frames=[]
for(let i=first;i<end;i++)frames.push(draw(i))
// Use a single palette for the entire clip. Sample all poses and refine
// each RGB565 centroid with original full-depth pixels.
const perFrame=12000,sample=new Uint8Array(perFrame*frames.length*4)
for(const [i,frame] of frames.entries())for(let j=0;j<perFrame;j++){
  const k=4*Math.floor(n*(j+(i*.618034)%1)/perFrame)
  sample.set(frame.subarray(k,k+4),4*(i*perFrame+j))
}
const palette=gif.quantize(sample,255)
const norm=(r,g,b)=>3*r*r+5*g*g+2*b*b
function nearest(r,g,b){
  let best=Infinity,index=0
  for(let i=0;i<palette.length;i++){
    const p=palette[i],error=norm(r-p[0],g-p[1],b-p[2])
    if(error<best){best=error;index=i}
  }
  return index
}
for(let pass=0;pass<3;pass++){
  const sums=palette.map(()=>[0,0,0,0])
  for(let k=pass*4;k<sample.length;k+=44){
    const r=sample[k],g=sample[k+1],b=sample[k+2],s=sums[nearest(r,g,b)]
    s[0]+=r;s[1]+=g;s[2]+=b;s[3]++
  }
  for(const [i,s] of sums.entries())if(s[3])for(let c=0;c<3;c++)palette[i][c]=Math.round(s[c]/s[3])
}
// Screen-anchored ordered dithering for smooth gradients. Only pair
// similar colors, so a fringe pixel cannot become a flashing dark speck.
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
function pair(r,g,b){
  const i=nearest(r,g,b),c=palette[i]
  const er=r-c[0],eg=g-c[1],eb=b-c[2]
  let score=0,other=i,level=0
  for(let j=0;j<palette.length;j++){
    const p=palette[j],dr=p[0]-c[0],dg=p[1]-c[1],db=p[2]-c[2]
    const span=norm(dr,dg,db)
    if(!span||span>4500)continue
    const t=(3*er*dr+5*eg*dg+2*eb*db)/span
    if(t<=0)continue
    const gain=span*t*(t-(.025+span/10000)*(1-t))
    if(gain>score){score=gain;other=j;level=Math.round(t*16)}
  }
  return (i+1)|((other+1)<<8)|(level<<16)
}
const lut=new Uint32Array(1<<24)
for(const frame of frames){
  for(let y=0,k=0;y<height;y++)for(let x=0;x<width;x++,k+=4){
    const r=frame[k],g=frame[k+1],b=frame[k+2]
    const v=lut[(r<<16)|(g<<8)|b] ||= pair(r,g,b)
    frame[k+3]=bayer[(y&3)*4+(x&3)]<(v>>>16)?(v>>>8)&255:v&255
  }
}
function encode(tolerance){
  const table=[[0,0,0],...palette],stream=gif.GIFEncoder()
  const display=new Uint8Array(n),delta=new Uint8Array(n)
  for(const [i,f] of frames.entries()){
    // Measure against what a decoder is actually displaying. This also
    // restores uncovered background at the tail of the step.
    const cutoff=10*(tolerance*Math.min(1,(frames.length-i-1)/5))**2
    for(let j=0,k=0;j<n;j++,k+=4){
      const old=display[j],next=f[k+3],p=table[old]
      if(next===old||(old&&norm(p[0]-f[k],p[1]-f[k+1],p[2]-f[k+2])<=cutoff))delta[j]=0
      else display[j]=delta[j]=next
    }
    const id=i+first,pause=id===end-1?65:id===first?18:0
    stream.writeFrame(delta,width,height,{palette:i===0?table:undefined,
      transparent:i>0,transparentIndex:0,dispose:1,repeat:0,
      delay:10*(ticks(id+1)-ticks(id)+pause)})
  }
  stream.finish()
  return stream.bytesView()
}
let bytes
for(const tolerance of [0,2,4,5.5,7]){
  bytes=encode(tolerance)
  if(bytes.length<=8_900_000)break
}
writeFileSync(file,bytes)
console.log(String(file),width+'x'+height,frames.length+' frames',bytes.length+' bytes')
