import {makeRig} from '../eye/rig.mjs'
import {motion,rest} from './motion.mjs'
import {stance,groundLayer} from './stride.mjs'
import {clothAt,coatUV,drawSkirt} from './cloth.mjs'

export const cameras={desk:[-263,-458,1780,1780],portrait:[-64,-64,1382,1382],stage:[92,98,1084,813],face:[237,230,800,600],dozing:[284,262,752,564]}
const unit=x=>Math.max(0,Math.min(1,x))
const soft=x=>(x=unit(x),x*x*(3-2*x))
const fade=(lo,hi,x)=>soft((x-lo)/(hi-lo))
const blend=(a,b,q)=>a+(b-a)*q
const radians=Math.PI/180
// Sample painted textures using material-space coordinates.
function sample(img,x,y,out){
 const w=img.width,h=img.height
 if(x<0||y<0||x>=w-1||y>=h-1){out.fill(0);return}
 const a=x|0,b=y|0,u=x-a,v=y-b,n=4*w,i=n*b+4*a,data=img.data
 for(let c=0;c<4;c++){
  const m=c+i
  out[c]=blend(blend(data[m],data[m+4],u),blend(data[m+n],data[m+n+4],u),v)
 }
}
function stamp(target,i,src,w){
 for(let c=0;c<3;c++)target[i+c]=blend(target[i+c],src[c],w)
}
const rgb=(r,g,b)=>[r,g,b,255]
const coffee=rgb(89,42,37),lip=rgb(127,43,36)
function brows(sheet,p){
 const pixels=sheet.data
 // Keep eyebrow roots attached to the eye sockets, with independent tails.
 for(const side of [0,1]){
  const x0=Math.round(blend(side?607:411,side?634:411,p.drowsy))
  const span=Math.round(blend(side?111:94,side?122:98,p.drowsy))
  for(let n=0;n<span;n++){
   const t=n/span,s=Math.sin(Math.PI*t)
   const curve=side?385-55*t-14*s:405+5*t-12*s
   const relaxed=side?424-10*t-9*s:482-36*t-6*s
   const y=blend(curve+(side?p.browR:p.browL)+p.bend*(side?.5-t:t-.5),relaxed,p.drowsy)
   const radius=(side?1.88:2.5)*Math.pow(s,.76)+.13
   for(let j=Math.floor(y-4);j<y+4;j++){
    const m=fade(radius+1,radius-.6,Math.abs(j-y))*.92
    if(m>0)stamp(pixels,4*(j*sheet.width+x0+n),coffee,m)
   }
  }
 }
}
function speak(sheet,art,p,color){
 const pixels=sheet.data
 const jaw=unit(p.jaw),quiet=unit(p.quiet)
 // The small opening has its own painted mouth. Change shape between
 // syllables, while the lips are together, instead of squeezing the smile.
 const half=blend(blend(36.8*(1+.12*p.grin),24,quiet),12.2,p.drowsy)
 const angle=blend(-19.5+quiet*3,-11,p.drowsy)*radians,c=Math.cos(angle),s=Math.sin(angle)
 const small=fade(.26,.78,quiet)
 const depth=blend(jaw*51,Math.min(18,jaw*30),small)
 const open=fade(.015,.16,jaw)
 for(let y=546;y<=645;y++)for(let x=565;x<699;x++){
  const dx=x-629+8*p.drowsy,dy=y-581-10*p.drowsy
  const u=(dx*c+dy*s)/half,v=dy*c-dx*s
  if(Math.abs(u)>1.12)continue
  const a=Math.max(0,1-u*u)
  const smile=(1-jaw)*10.4*a+(1.6-2.7*p.grin)*u-1.6*jaw
  const seam=blend(blend(smile,7.3-2.4*a+.6*u,quiet),-.42*a,p.drowsy)
  const cap=seam-.31*depth*small*a
  const i=4*(y*sheet.width+x)
  if(open>0&&small<1){
   const z=(v-cap)/Math.max(.5,depth)
   const mx=37.6*u,my=52*z-3.1
   const yy=my+Math.min(Math.max(0,my),10)*.24*(1-jaw)*fade(36,12,my)
   sample(art.voice,56+.95*mx+.309*yy,31-.309*mx+.95*yy,color)
   const inside=fade(1.055,.99,Math.abs(u))*fade(-.11,.02,z)*fade(1.08,.98,z)
   const ink=fade(225,200,color[1])
   if(inside>0&&ink>0)stamp(pixels,i,color,inside*ink*open*(1-small))
  }
  if(open>0&&small>0){
   // Anchor both corners at the lip seam as the lower jaw opens.
   sample(art.quiet,519+506*u,64+166*(v-seam)/Math.max(.5,depth),color)
   if(color[3]>0)stamp(pixels,i,color,small*open*color[3]/255)
  }
  const thick=blend(1.16+.86*Math.pow(Math.abs(u),3),1.27-.47*u*u,quiet)
  const line=fade(1.038,.97,Math.abs(u))*fade(thick+.65,thick-.75,Math.abs(v-cap))
  if(line>0)stamp(pixels,i,lip,line*(1-.15*jaw))
 }
}
// Displacement of the painted lash centre line from the blink to the
// sleeping pose, sampled at ten-pixel intervals in the 512 x 256 crop.
const leftLid=[0,0,0,0,0,0,0,4,6,9,14,16,16,15,8,1,-7,-10,0]
const rightLid=[0,-9,-4,3,9,15,18,18,16,15,9,8,1,-1,-9,-9,0,0]
function napTransition(u,v){
 const right=u>256,rail=right?rightLid:leftLid
 const t=(u-(right?300:40))/10
 if(t<0||t>=rail.length-1)return 0
 const i=t|0
 const axis=right?129-.12*(u-370):180-.18*(u-150)
 return blend(rail[i],rail[i+1],t-i)*fade(45,16,Math.abs(v-axis))
}
function faceRig(art){
 const figure=art.figure,buf=figure.data,W=figure.width
 const sheet={width:W,height:figure.height,data:new Uint8ClampedArray(buf)},temp=new Float32Array(4)
 const eyes=makeRig(art.open.data,art.closed.data,art.skin.data)
 const coverage=new Float32Array(512*256),cheek=new Float32Array(coverage.length)
 const shift=new Float32Array(coverage.length),matte=new Float32Array(coverage.length)
 for(let v=0;v<256;v++)for(let u=0;u<512;u++){
  const i=v*512+u
  let w=fade(5,32,u)*fade(502,480,u)*fade(9,24,v)*fade(249,231,v)
  if(u<224)w*=fade(59,76,v)
  if(u>245&&u<393)w*=fade(37,54,v)
  if(u>237&&u<356)w*=fade(209,191,v)
  if(u>348)w*=fade(224,205,v)
  coverage[i]=w
  const dx=(u<240?u-164:u-390)/50,dy=(u<240?v-239:v-179)/21
  cheek[i]=.33*Math.max(0,1-dx*dx-dy*dy)*fade(255,244,v)
  shift[i]=napTransition(u,v)
  const lip=fade(42,22,Math.abs(u-281))
  // The reference crop includes a fingertip. Leave the rigged hand in front.
  const finger=fade(52,26,Math.abs(u-387))*fade(202,223,v)
  matte[i]=fade(6,42,u)*fade(504,460,u)*fade(3,27,v)*fade(255,222+21*lip,v)*(1-finger)
 }
 const dst=sheet.data,paint=art.slumber.data
 // Keep a clean copy of the closing eyes while sampling neighbouring rows.
 const blink=new Uint8ClampedArray(4*coverage.length)
 function settle(f){
  if(f<1)for(let v=0;v<256;v++){
   const k=((v+354)*W+340)*4
   blink.set(dst.subarray(k,k+2048),2048*v)
  }
  for(let v=0;v<256;v++)for(let u=0;u<512;u++){
   const j=v*512+u,i=4*((v+354)*W+u+340),w=matte[j]
   if(!w)continue
   if(f===1){
    for(let k=0;k<3;k++)dst[i+k]=blend(buf[i+k],paint[4*j+k],w)
    continue
   }
   const yA=v-f*shift[j],yB=v+(1-f)*shift[j]
   const a=4*((yA|0)*512+u),b=4*((yB|0)*512+u)
   for(let k=0;k<3;k++){
    const current=blend(blink[a+k],blink[a+2048+k],yA-(yA|0))
    const target=blend(paint[b+k],paint[b+2048+k],yB-(yB|0))
    dst[i+k]=blend(current,blend(buf[i+k],target,w),f)
   }
  }
 }
 return function update(p){
  for(let v=307;v<=651;v++){
   const start=(W*v+334)*4
   dst.set(buf.subarray(start,start+524*4),start)
  }
  // The new sleeping drawing includes both brows, lashes, cheeks and lips.
  // Never draw the procedural smile or a second set of lashes on top.
  if(p.asleep===1){settle(1);return sheet}
  const patch=eyes.render(p)
  for(let v=0;v<256;v++)for(let u=0;u<512;u++){
   const j=v*512+u,i=4*((v+354)*W+u+340),w=coverage[j]
   const b=cheek[j]*p.blush
   if(w>0)for(let k=0;k<3;k++)dst[i+k]=blend(buf[i+k],patch[4*j+k],w)
   if(b>0){
    dst[i]=blend(dst[i],255,b);dst[i+1]=blend(dst[i+1],94,b);dst[i+2]=blend(dst[i+2],99,b)
   }
  }
  brows(sheet,p);speak(sheet,art,p,temp)
  if(p.asleep>0)settle(p.asleep)
  return sheet
 }
}

// Inverse skinning on a regular control lattice. The head rotates about the neck,
// with a shorter lever for the hair behind the ears. Arm and wrist are separate.
function bind(tx,ty,p,w,cloth){
 if(w){
  if(ty>956&&cloth.drape>0)[tx,ty]=coatUV(tx,ty,cloth)
  tx-=w.lean*fade(1060,380,ty)*5
 }
 const neck=fade(824,532,ty),root=fade(1237,944,ty)
 const back=fade(252,454,Math.abs(tx-603))*fade(295,651,ty)
 const book=fade(509,335,tx)*fade(565,668,ty)*fade(1080,941,ty)
 const braid=fade(795,882,tx)*fade(1091,956,tx)*fade(385,578,ty)*fade(968,852,ty)
 const hair=fade(293,502,Math.abs(tx-610))*fade(372,685,ty)
 const chest=fade(559,739,ty)*fade(1103,871,ty)
 const lock=fade(181,74,ty)*fade(425,517,tx)*fade(710,619,tx)
 const head=neck*(1-.56*back)*(1-book)
 const tilt=-p.tilt*radians*head
 const c=Math.cos(tilt),s=Math.sin(tilt)
 const face=fade(285,172,Math.abs(tx-606))*fade(668,548,ty)*fade(245,400,ty)
 const bend=face*(1-(tx-615)**2/136900)
 const dx=p.turn*(head*.57+.45*bend)-p.tail*(hair*.85+braid*1.35+lock)
 const dy=p.lift*root+p.nod*(.57*head+.43*bend)+p.bounce*(.83*lock+.55*braid)-p.shoulder*chest*(.52+.22*back)
 const vx=tx-621-dx,vy=ty-670-dy
 let x=621+c*vx-s*vy,y=670+s*vx+c*vy
 const a=p.laptop*.00135*book
 x+=(ty-822)*a
 y+=p.laptop*book-(tx-248)*a
 return [x,y]
}
function arm(p){
 const a=(p.wave*39+p.cover*(-7)+p.tap*1.5)*radians,c=Math.cos(a),s=Math.sin(a)
 const tilt=p.tilt*radians
 // Keep the pointing fingertip close to the moving cheek.
 const hold=(1-p.wave)*(1-p.cover)
 const dx=49*p.wave-87*p.cover+hold*(p.turn*.78+76*tilt+p.tap*8)
 const dy=-93*p.wave-3*p.cover+hold*(p.nod*.74+114*tilt+p.tap*8)+p.lift-p.shoulder*.44
 const ex=788+dx-24*p.curl,ey=946+dy-77*p.curl
 const wx=ex-20*c+170*s,wy=ey-20*s-170*c
 const wave=p.wave>=.5
 const unfurl=fade(.49,.89,p.wave)
 const turn=wave?blend(-2,22+p.wrist,unfurl):p.point+p.tap*4+p.tilt*.24-p.cover*1.5+6*p.wave
 const angle=turn*radians
 const narrow=wave?.69+.31*unfurl:1-.09*fade(.29,.49,p.wave)
 return {ex,ey,c,s,wx,wy,wave,unfurl,wc:Math.cos(angle),ws:Math.sin(angle),narrow}
}
function over(dest,layer,gain=1){
 const strength=unit(layer[3]*gain/249)
 if(strength<=0)return
 for(let k=0;k<3;k++)dest[k]=blend(dest[k],layer[k],strength)
 dest[3]+=strength*(1-dest[3])
}
// The palm turns at the cuff. The front rim of the sleeve always occludes
// the wrist, while the forearm rotates independently around the elbow.
function gesture(x,y,a,art,p,dest,temp){
 if(x<451||y<353||y>1180)return
 const rx=x-a.wx,ry=y-a.wy
 const u=a.wc*rx+a.ws*ry,v=-a.ws*rx+a.wc*ry
 if(v<34&&v>-245&&Math.abs(u)<143){
  if(a.wave){
   const s=.466
   const edge=1-a.unfurl
   const spread=1-edge*.22*fade(260,100,394+v/s)
   const handX=197+(u/s+edge*66*fade(0,-95,v))/(a.narrow*spread)
   // Each fingertip unfolds at a different phase around its own knuckle.
   const finger=handX<118?0:handX<182?1:handX<252?2:3
   const curl=1-fade(.5+(2-finger)*.05,.8+(2-finger)*.055,p.wave)
   const joint=finger===0?222:finger===1?184:finger===2?164:184
   let handY=394+v/s
   if(handY<joint)handY=joint+(handY-joint)/Math.cos(curl*(finger===3?.34:1.32))
   sample(art.palm,handX,handY,temp)
  }else if(p.curl>.65){
   sample(art.resting,107+u/.73,158+v/.73,temp)
  }else{
   const fold=fade(.02,.66,p.curl)
   const tip=Math.min(0,v+103)
   sample(art.point,88+u/a.narrow+tip*.46*fold,206+v+tip*fold*3.1,temp)
  }
  over(dest,temp)
 }
 const du=x-a.ex,dv=y-a.ey
 const h=a.c*du+a.s*dv+126,k=-a.s*du+a.c*dv+221
 const swing=fade(117,371,k)
 sample(art.sleeve,h+swing*(p.wrist*.44-p.bounce*.4),k,temp)
 over(dest,temp)
}
function twinkle(x,y,cx,cy,r,gain,col){
 if(gain<=0||Math.abs(x-cx)>r||Math.abs(y-cy)>r)return
 const dx=Math.abs(x-cx)/r,dy=Math.abs(y-cy)/r
 const shape=Math.sqrt(dx*1.45)+Math.sqrt(dy)
 const w=unit(gain*(.26*fade(.82,0,Math.hypot(dx,dy))+fade(1.11,.78,shape)))
 col[3]+=w*(1-col[3]);col[0]=blend(col[0],255,w);col[1]=blend(col[1],251,w);col[2]=blend(col[2],201,w)
}
// Three staggered sleep marks float into the space above the laptop.
// They share a breathing period and vanish before their trajectories wrap.
function sleepMarks(p){
 if(!p.dream)return []
 return [0,1/3,2/3].map(offset=>{
  const t=(p.phase+offset+.15)%1
  const angle=(-14+12*Math.sin(6.283*t+.45))*radians
  const size=12+26*t
  return {x:265-208*t+12*Math.sin(6.283*t),y:309-203*t-9*Math.sin(12.566*t),
   c:Math.cos(angle),s:Math.sin(angle),size,
   opacity:p.dream*fade(0,.18,t)*fade(1,.74,t)}
 })
}
function drawMark(x,y,m,pitch,col,transparent){
 const dx=x-m.x,dy=y-m.y,r=m.size
 if(Math.abs(dx)>2*r||Math.abs(dy)>2*r)return
 const u=(m.c*dx+m.s*dy)/r,v=(-m.s*dx+m.c*dy)/r
 const edge=Math.hypot(Math.max(0,Math.abs(u)-.83),Math.abs(v)-.86)
 const t=unit(.5+(.86*v-.83*u)/(2*(.86*.86+.83*.83)))
 const d=Math.min(edge,Math.hypot(u-(1-2*t)*.83,v+(1-2*t)*.86))*r
 const aa=pitch*.72
 const alpha=m.opacity*fade(.43*r+aa,.43*r-aa,d)
 if(!alpha)return
 const ink=fade(.235*r+aa,.235*r-aa,d)
 const a=transparent?col[3]:1
 const w=alpha/(alpha+(1-alpha)*a)
 col[0]=blend(col[0],blend(255,43,ink),w)
 col[1]=blend(col[1],blend(250,123+12*v,ink),w)
 col[2]=blend(col[2],blend(225,115+13*v,ink),w)
 col[3]+=alpha*(1-col[3])
}
export function makePlayer(art,width,view=cameras.stage){
 const height=Math.round(width*view[3]/view[2]),pitch=view[2]/width
 const output=new Uint8ClampedArray(width*height*4),col=new Float32Array(4),temp=new Float32Array(4)
 const update=faceRig(art)
 const step=8,nx=Math.ceil(width/step)+1,ny=Math.ceil(height/step)+1
 const X=new Float64Array(nx*ny),Y=new Float64Array(nx*ny)
 const originX=view[0]+pitch*.5-.5,originY=view[1]+pitch*.5-.5
 function render(p,transparent=false){
  const sheet=update(p),a=arm(p),marks=sleepMarks(p)
  const w=p.strideTime?stance(p.strideTime,p.onDesk,view[2]<1000):null
  const cloth=w?clothAt(p.strideTime,p):null
  const x0=w?627+(originX-w.x)/w.scale:originX,y0=w?(originY-w.y)/w.scale:originY
  const spacing=w?pitch/w.scale:pitch
  for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){
   const xy=bind(x0+i*step*spacing,y0+j*step*spacing,p,w,cloth)
   X[k]=xy[0];Y[k]=xy[1]
  }
  for(let j=0,id=0;j<height;j++){
   const ty=y0+j*spacing,v=(j%step)/step,row=(j/step|0)*nx
   for(let i=0;i<width;i++,id+=4){
    const tx=x0+i*spacing,k=row+(i/step|0),u=(i%step)/step
    const sx=blend(blend(X[k],X[k+1],u),blend(X[k+nx],X[k+nx+1],u),v)
    const sy=blend(blend(Y[k],Y[k+1],u),blend(Y[k+nx],Y[k+nx+1],u),v)
    sample(sheet,sx,sy,col)
    if(w)drawSkirt(cloth,tx,ty,sx,sy,art,sample,col,temp)
    let alpha=fade(1,248,col[3])
    if(w){
     col[3]=alpha
     groundLayer(w,originX+i*pitch,originY+j*pitch,art,sample,col,temp)
     alpha=col[3]
    }
    if(!transparent&&alpha<1){
     const shade=unit(((originX+i*pitch-570)**2+(originY+j*pitch-530)**2)/940000)
     col[0]=blend(255-shade*29,col[0],alpha)
     col[1]=blend(250-shade*8,col[1],alpha)
     col[2]=blend(238-shade*6,col[2],alpha)
    }
    col[3]=alpha
    gesture(tx,ty,a,art,p,col,temp)
    if(p.spark>.001){
     twinkle(sx,sy,890,216,47,p.spark,col)
     twinkle(tx,ty,249,354,39,p.spark,col)
     twinkle(tx,ty,215,389,16,p.spark*.9,col)
    }
    if(marks.length&&tx<340&&ty<370){
     for(const m of marks)drawMark(tx,ty,m,pitch,col,transparent)
    }
    output[id]=col[0];output[id+1]=col[1];output[id+2]=col[2];output[id+3]=transparent?Math.round(col[3]*255):255
   }
  }
  return output
 }
 return {width,height,render,draw:(t,key='show')=>render(motion(key,t))}
}
