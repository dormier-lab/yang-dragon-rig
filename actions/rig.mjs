import {makeRig} from '../eye/rig.mjs'
import {motion,rest} from './motion.mjs'
import {stance,groundLayer} from './stride.mjs'
import {clothAt,coatUV,drawSkirt,hemAt} from './cloth.mjs'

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

// Rotations in artwork space. Pelvis, rib cage and skull have their
// own pivots. A single articulated pose drives the hand, the costume,
// and the separately painted laptop, in every camera.
function skeleton(p,w){
 const roll=(p.roll||0)*radians,hip=(p.hip||0)*radians
 const dx=p.bendX||0,dy=p.compress||0
 const c=Math.cos(roll),s=Math.sin(roll)
 // The neck absorbs lateral roll on each step. The head continues
 // forward while the shoulders counter-rotate under the weight.
 const facing=p.facing||0,up=w?.rise||0
 // Stand the seated drawing upright about the waist. The bow and the
 // belt are offset in the illustration. Align their centres first,
 // then articulate the shoulder line and neck from the same spine.
 const level=p.level||0,bow=p.bow||0
 // In the seated art the brooch is at x=624, the belt at 578.
 // Bring both to the midpoint of the planted ankles (x=591).
 const pelvis=blend(22*up,13,level),shoulders=blend(-18*up+12*facing,-33,level)
 const neck=shoulders+dx+343*s*(1-.54*up)
 const nx=neck+44*(c-1)+9*level-4*bow,ny=dy+44*s+343*(1-c)
 // Correct the painted cant about the midpoint of the eyes. Pitch
 // towards the viewer is represented by foreshortening and a small
 // approach to the camera. It must not move the face sideways.
 const correction=15.0*radians*level
 const rc=Math.cos(correction)/(1+.026*bow),rs=Math.sin(correction)/(1+.026*bow)
 const armX=shoulders+.78*dx+172*s,armY=.8*dy+170*s
 const book=(p.laptop*.13+.32*(p.roll||0)+.03*(p.lagY||0))*radians
 return {roll,hip,facing,up,level,bow,rc,rs,pelvis,shoulders,dx,dy,nx,ny,armX,armY,hc:Math.cos(hip),hs:Math.sin(hip),
  bx:231+38*facing+armX+.62*(p.lagX||0)+.24*p.laptop,
  by:898+.78*dy-162*s-p.laptop+.57*(p.lagY||0)-.5*p.shoulder,
  bc:Math.cos(book),bs:Math.sin(book)}
}
// Inverse skinning on a regular control lattice. The spine blends into
// a rotating neck, then into a separate mass for the hair behind the ears.
function bind(tx,ty,p,w,cloth,b){
 const hip=fade(864,1044,ty)
 if(hip&&b.hip){
  const u=tx-574,v=ty-1027
  tx+=hip*((b.hc-1)*u+b.hs*v);ty+=hip*((b.hc-1)*v-b.hs*u)
 }
 const shift=17*b.level*fade(1064,1202,ty)
 if(w&&ty>956&&cloth.drape>0)[tx,ty]=coatUV(tx-shift,ty,cloth)
 else tx-=shift
 const back=fade(252,454,Math.abs(tx-603))*fade(295,651,ty)
 const braid=fade(795,882,tx)*fade(1091,956,tx)*fade(385,578,ty)*fade(968,852,ty)
 const hair=fade(293,502,Math.abs(tx-610))*fade(372,685,ty)
 const root=fade(1237,944,ty),neck=fade(815,564,ty)
 const skull=neck*(1-.59*back)
 const chest=fade(559,739,ty)*fade(1103,871,ty)
 const lock=fade(181,74,ty)*fade(425,517,tx)*fade(710,619,tx)
 const spine=fade(1035,726,ty)*(1-.42*back)
 const turn=b.roll*spine
 const line=blend(b.pelvis,b.shoulders-3*b.bow,spine)*fade(1250,1064,ty)
 const side=tx-574-b.dx*spine-line,high=ty-1027-b.dy*spine
 const ca=Math.cos(turn),sa=Math.sin(turn)
 const bodyX=574+(ca*side+sa*high)*(1-.029*b.bow*chest),bodyY=1027+ca*high-sa*side
 const tilt=-(p.tilt+.26*(p.roll||0))*radians
 const c=Math.cos(tilt),s=Math.sin(tilt)
 const face=fade(285,172,Math.abs(tx-606-b.nx))*fade(668,548,ty-b.ny)*fade(245,400,ty-b.ny)
 const bend=face*(1-(tx-b.nx-615)**2/136900)
 const vx=tx-621-b.nx-p.turn*(.57+.45*bend),vy=ty-670-b.ny-p.nod*(.57+.43*bend)
 // One rigid coordinate frame covers both eyes, cheeks and chin.
 // Give the outer curls parallax without compressing the far eye.
 const jaw=fade(354,237,Math.abs(vx))*fade(132,353,ty)
 const faceDepth=b.facing*(9+19*jaw)*(1-b.level)
 const px=621+c*(vx-faceDepth)-s*vy-615,py=670+s*(vx-faceDepth)+c*vy-495
 // Rigid in the face. Let the crown turn with it, but progressively
 // leave the hanging braid, outer curls and collar free of the roll.
 const follow=fade(773,562,ty-b.ny)*fade(641,258,Math.abs(px))
 const headX=615+px+follow*((b.rc-1)*px+b.rs*py)
 const headY=495+py+follow*((b.rc-1)*py-b.rs*px+6*b.bow)
 const curl=fade(945,795,ty)*hair
 const swing=22*b.facing*curl+p.tail*(curl*.87+braid*1.25+lock)+(p.lagX||0)*(-.63*curl+.18*braid)
 const x=blend(bodyX,headX,skull)+swing
 const y=blend(bodyY,headY,skull)-p.lift*root+p.shoulder*chest*(.52+.22*back)
   -p.bounce*(.87*lock+.66*braid+.72*curl)
 return [x,y]
}
function arm(p,b){
 const arc=p.armArc||0
 const a=(p.wave*39+p.cover*(-7)+p.tap*1.5+arc+p.slide*11)*radians,c=Math.cos(a),s=Math.sin(a)
 const tilt=(p.tilt+.26*(p.roll||0))*radians
 const hold=(1-p.wave)*(1-p.cover)*(1-(p.release||0))
 const dx=49*p.wave-87*p.cover+hold*(p.turn*.78+76*tilt+p.tap*8-18*b.level)
 const dy=-93*p.wave-3*p.cover+hold*(p.nod*.74+114*tilt+p.tap*8+32*b.level)+p.lift-p.shoulder*.44
 const ex=788+dx+31*b.up+p.slide*12-24*p.curl+blend(b.armX,b.nx,hold)+(p.swingX||0)
 const ey=946+dy+p.slide*106-77*p.curl*hold+blend(b.armY,b.ny,hold)+(p.swingY||0)
 const wx=ex-20*c+170*s,wy=ey-20*s-170*c
 const wave=p.wave>=.5
 const unfurl=fade(.49,.89,p.wave)
 const turn=wave?blend(-2,22+p.wrist,unfurl):p.point+p.tap*4+p.tilt*.24-p.cover*1.5+6*p.wave+arc
 const angle=turn*radians
 const narrow=wave?.69+.31*unfurl:1-.09*fade(.29,.49,p.wave)
 // Use the nearest painted pose and rotate only through the residual
 // angle at the elbow. The long cuff swings more slowly than the hand.
 const ax=721+11*b.up+b.armX+46*Math.sin(b.roll),ay=797+.83*b.dy+156*Math.sin(b.roll)-.42*p.shoulder
 const reach=Math.max(55,Math.hypot(ex-ax,ey-ay)),ux=(ex-ax)/reach,uy=(ey-ay)/reach
 const join=fade(.06,.32,(p.release||0)+p.wave)
 const sweep=arc+p.wave*39
 const cel=sweep<53?-1:sweep<99?0:sweep<126?1:sweep<151?2:3
 const hinge=(sweep-[84,114,141,170][Math.max(0,cel)])*radians
 const size=[1.02,1.015,.864,.752][Math.max(0,cel)]
 return {ex,ey,c,s,wx,wy,wave,unfurl,ax,ay,reach,ux,uy,join,wc:Math.cos(angle),ws:Math.sin(angle),narrow,
  cel,size,gc:Math.cos(hinge)/size,gs:Math.sin(hinge)/size}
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
 if(x<350||y<245||y>1380)return
 if(a.join&&x>480&&x<1095&&y>580&&y<1110){
  const u=(x-a.ax)*a.uy-(y-a.ay)*a.ux
  const v=((x-a.ax)*a.ux+(y-a.ay)*a.uy)/a.reach
  sample(art.upper,108+u*1.52,57+267*v,temp)
  over(dest,temp,a.join)
 }
 if(a.cel>=0){
  const rx=x-a.ex,ry=y-a.ey
  if(rx<-225||rx>432||ry< -270||ry>477)return
  let u=a.gc*rx+a.gs*ry,v=-a.gs*rx+a.gc*ry
  // Only the hanging folds trail the elbow. Keep the fist rigid.
  const hang=fade(47,232,ry)*(a.cel===3?.09:fade(168,25,u))
  u=blend(u,rx/a.size+.5*p.fan+.18*p.tail,hang)
  v=blend(v,ry/a.size*(a.cel<2?1.39:1.04)+.45*p.bounce-.23*p.fan,hang)
  const sx=[93,470,860,1303][a.cel]+u,sy=(a.cel?92:143)+v
  if(sx<384*a.cel+1||sx>=384*(a.cel+1)-1)return
  sample(art.swing,sx,sy,temp)
  over(dest,temp)
  return
 }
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
// Two planes share the same hinge. Project the base and the lid separately
// so the raised edge follows a circular arc even as the wrists turn.
function device(p,b){
 const lap=p.lap,tuck=p.tuck,loose=p.loose,book=p.book||0,hug=p.hug||0
 const tilt=Math.atan2(b.bs,b.bc)*(1-lap)-.105*tuck-.074*b.facing-.15*hug
 const c=Math.cos(tilt),s=Math.sin(tilt)
 const x=blend(b.bx-8+156*tuck+266*hug+14*b.level*hug,524,lap)
 const y=blend(b.by-22-12*tuck+84*book+4*hug,1120,lap)
 const width=241+93*lap+51*tuck-23*b.facing-12*hug,rise=32-24*lap-10*tuck
 const X=width*c-rise*s,Y=width*s+rise*c
 const U=blend(148-88*lap-48*tuck,3,book),V=blend(-42-43*lap-18*tuck,-184,book)
 function plane(u,v){
  const A=c*u-s*v,B=c*v+s*u,det=X*B-Y*A
  return {i:B/det,j:-A/det,k:-Y/det,l:X/det}
 }
 const q=1.89*(1-p.fold)
 const base=plane(U,V),lid=plane(U*Math.cos(q),V*Math.cos(q)-213*Math.sin(q))
 // Foreshorten the forearm while the palm turns over the left corner.
 const reach=fade(.15,.95,loose)
 const forearm=.95-.74*reach,elbow=305-10*reach
 const angle=tilt+.55*tuck+.32*b.up-.16*lap-.46*hug
 const hx=x-6-47*tuck-42*hug-105*lap-36*loose,hy=y+22-11*lap
 const brace=Math.atan2(hy-989,hx-elbow)
 const span=Math.max(130,Math.hypot(hx-elbow,hy-989))
 return {x,y,base,lid,lap,tuck,loose,elbow,up:b.up,ax:420+b.armX,ay:788+b.armY,rc:Math.cos(forearm),rs:Math.sin(forearm),
  length:.39+.28*reach,restY:989-.36*p.shoulder+15*reach,
  hx,hy,span,uc:Math.cos(brace),us:Math.sin(brace),hc:Math.cos(angle),hs:Math.sin(angle)}
}
function chassis(plane,x,y,lid,tint,atlas,col,tmp){
 const u=.5+x*plane.i+y*plane.j,v=x*plane.k+y*plane.l
 if(u<0||u>1||v<0||v>1)return
 sample(atlas,4+544*u,lid?332-328*v:340+324*v,tmp)
 if(tint<1)for(let k=0;k<3;k++)tmp[k]*=tint
 over(col,tmp)
}
function carry(x,y,d,p,art,dest,tmp){
 if(x>870||y<398||y>1310||x< -125)return
 const dx=x-d.x,dy=y-d.y,atlas=art.hinge
 // Connect the carrying elbow to the near shoulder behind the laptop.
 if(d.up&&x<595&&x>135&&y>630&&y<1100){
  const v=(y-d.ay)/Math.max(92,d.hy+115-d.ay)
  const u=x-blend(d.ax,d.hx+3,v)
  sample(art.upper,108-1.6*u,57+267*v,tmp)
  over(dest,tmp,d.up)
 }
 if(d.lap>.12&&x<538&&y>668&&y<1110){
  // The upper sleeve stays between the shoulder and the supported elbow.
  const v=(y-791)/205
  const u=x-blend(414,d.elbow,v)
  sample(art.upper,108-1.6*u,57+267*v,tmp)
  over(dest,tmp,fade(.12,.79,d.lap))
 }
 if(d.lap>.49&&d.loose<.245&&y>866){
  // The cuff swings behind the lower rim before the fingers let go.
  const a=x-d.elbow,b=y-d.restY
  const u=(d.uc*a+d.us*b)*335/d.span+72,v=(-d.us*a+d.uc*b)/.69+80
  if(v>0&&v<192&&u<431){
   sample(atlas,u,672+v,tmp)
   over(dest,tmp,fade(.49,.84,d.lap)*(1-fade(.175,.245,d.loose)))
  }
 }
 if(d.lap&&dy> -96){
  const shade=.27*d.lap*fade(1,.38,((dx-30)/219)**2+(dy/66)**2)
  for(let k=0;k<3;k++)dest[k]*=1-shade
 }
 if(dy<82&&dy> -278){
  chassis(d.base,dx,dy-17,false,.27,atlas,dest,tmp)
  chassis(d.base,dx,dy-9,false,.51,atlas,dest,tmp)
  chassis(d.base,dx,dy,false,1,atlas,dest,tmp)
  chassis(d.lid,dx,dy+4,true,1,atlas,dest,tmp)
 }
 // The grip travels with the hinge until the base is supported by her lap.
 // Compress the hanging cuff as it comes to rest on the skirt.
 if(d.loose<.245){
  const a=x-d.hx,b=y-d.hy
  let u=217+d.hc*a+d.hs*b,v=d.hc*b-d.hs*a
  if(v>0){
   v/=1-.71*d.lap-.15*d.tuck-.10*d.up
   const w=fade(22,237,v)
   u+=w*(.47*(p.lagX||0)-.7*p.tail+.31*(p.bendX||0))
   v+=w*(.42*(p.lagY||0)-.4*p.bounce)
  }
  if(v>=-57&&u>=150&&u<=470){
   sample(atlas,u,922+v,tmp)
   over(dest,tmp,(1-fade(.175,.245,d.loose))*(1-fade(.52,.92,d.lap)*fade(22,75,v)))
  }
 }
 if(d.loose>.175){
  const a=x-d.elbow,b=y-d.restY
  const u=(d.rc*a+d.rs*b)/d.length+72,v=(-d.rs*a+d.rc*b)/.71+80
  if(v>0&&v<192){
   sample(atlas,u,672+v,tmp)
   over(dest,tmp,fade(.175,.245,d.loose))
  }
 }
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
// The three walking views are drawn from their own angles. Coordinates
// are (spine x, neck y) in the source cel, then the image scale and crop.
// Knees and shoes remain in the common ground frame across drawing changes.
const views=[
 null,
 {x:341,y:343,s:1.85,lo:0,hi:760,angle:0},
 {x:1285,y:348,s:1.84,lo:787,hi:1499,angle:.51},
 {x:630,y:494,s:1.37,lo:1,hi:929,angle:1}
]
function turnBind(x,y,p,c,b,view){
 // A short spine rotates about the belt, the skull counterbalances at the
 // base of the neck. Use a single transform over the whole face.
 const waist=fade(892,1065,y),skull=fade(782,594,y)
 const side=view.angle
 const turn=p.pivot-side
 const front=b.level*(1-side)
 const drive=b.dx*.55+34*turn-20*front
 const roll=b.roll*.9
 const collarX=600+drive+356*Math.sin(roll)
 const collarY=664+.76*b.dy+356*(1-Math.cos(roll))
 const chestX=x-600-drive,chestY=y-1020-.76*b.dy
 const adjust=front*.186*fade(537,217,Math.abs(x-600))
 const headAngle=(p.tilt-6.6*side)*radians*.83+.24*roll+adjust
 const hx=x-collarX-76*turn+176*Math.sin(adjust),hy=y-collarY-.83*p.nod-p.lift+16*front
 const cx=chestX*Math.cos(roll)+chestY*Math.sin(roll)
 const cy=chestY*Math.cos(roll)-chestX*Math.sin(roll)+356
 const dx=x-600,dy=y-1020
 let u=blend(cx,b.hc*dx+b.hs*dy,waist)
 let v=blend(cy,356+b.hc*dy-b.hs*dx,waist)
 u=blend(u,hx*Math.cos(headAngle)+hy*Math.sin(headAngle),skull)
 v=blend(v,hy*Math.cos(headAngle)-hx*Math.sin(headAngle),skull)
 // The two hands and closed computer share one local frame. Sleeves take
 // up the difference between the moving wrists and the shoulder line.
 // Register the front drawing at the belt and brooch independently.
 // The belt in this cel is 15 texture pixels right of the neck.
 u+=front*(29*fade(758,1036,y)-6*fade(573,713,y)*fade(810,729,y))
 const hold=fade(343,456,x)*fade(963,881,x)*fade(668,806,y)*fade(1076,945,y)
 u+=hold*(.58*p.lagX-86*turn+24*(1-side)+8*(1-p.hug))
 v+=hold*(.74*p.laptop-.52*p.lagY+14*side+39*(1-p.tuck))
 const fringe=fade(347,66,x)*side
 const tips=fade(458,73,x)*fade(282,785,y)
 const curls=fade(248,501,Math.abs(dx))*fade(358,712,y)
 const hair=Math.max(tips,curls)
 const coat=fade(986,1176,y)*fade(472,296,x)
 const hem=fade(1035,1352,y)
 const twist=p.tail+1.3*p.lagX
 const flow=fade(694,1225,y)
 u+=hair*(twist-.53*c.sway)+coat*(.47*p.lagX-.61*c.sway)
 // The outer curls catch up to the turn before the heavier cape.
 const wind=fade(455,56,x)*fade(351,704,y)
 u-=wind*(turn*158+54*side*(1-p.stride))
 v+=hair*(1.21*p.bounce-.68*p.lagY)+fringe*flow*(.55*c.sway-77*(1-p.stride))
 v+=wind*(.5*p.bounce+102*turn-53*side*(1-p.stride))
 // The trailing train can move, but its edge may not leave the canvas.
 u*=1+.181*fade(-292,-764,u)*side
 const pleat=fade(224,420,x)
 u-=hem*pleat*(.56*c.sway+.04*dx*c.flare)
 v+=hem*pleat*(112-hemAt(c,x))*.95-44*(1-side)*hem
 v+=fade(210,46,y)*p.bounce*.63
 return [view.x+u/view.s,view.y+v/view.s]
}
export function makePlayer(art,width,view=cameras.stage){
 const height=Math.round(width*view[3]/view[2]),pitch=view[2]/width
 const output=new Uint8ClampedArray(width*height*4),col=new Float32Array(4),temp=new Float32Array(4)
 const update=faceRig(art)
 const step=8,nx=Math.ceil(width/step)+1,ny=Math.ceil(height/step)+1
 const X=new Float64Array(nx*ny),Y=new Float64Array(nx*ny)
 const originX=view[0]+pitch*.5-.5,originY=view[1]+pitch*.5-.5
 function render(p,transparent=false){
  const w=p.strideTime?stance(p.strideTime,p.onDesk,view[2]<1000):null
  const cel=views[p.view],sheet=cel?(p.view===3?art.profile:art.turn):update(p),b=skeleton(p,w),a=arm(p,b),d=device(p,b),marks=sleepMarks(p)
  const cloth=w?clothAt(p.strideTime,p):null
  const x0=w?627+(originX-w.x)/w.scale:originX,y0=w?(originY-w.y)/w.scale:originY
  const spacing=w?pitch/w.scale:pitch
  for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){
   const tx=x0+i*step*spacing,ty=y0+j*step*spacing
   const xy=cel?turnBind(tx,ty,p,cloth,b,cel):bind(tx,ty,p,w,cloth,b)
   X[k]=xy[0];Y[k]=xy[1]
  }
  for(let j=0,id=0;j<height;j++){
   const ty=y0+j*spacing,v=(j%step)/step,row=(j/step|0)*nx
   for(let i=0;i<width;i++,id+=4){
    const tx=x0+i*spacing,k=row+(i/step|0),u=(i%step)/step
    const sx=blend(blend(X[k],X[k+1],u),blend(X[k+nx],X[k+nx+1],u),v)
    const sy=blend(blend(Y[k],Y[k+1],u),blend(Y[k+nx],Y[k+nx+1],u),v)
    if(cel){
     if(sx<=cel.lo||sx>=cel.hi)col.fill(0)
     else sample(sheet,sx,sy,col)
    }else if(sx>=0&&sx<539&&sy>=620&&sy<1239)sample(art.beneath,sx,sy-570,col)
    else sample(sheet,sx,sy,col)
    if(w&&!cel){
     const u=tx-574,v=ty-1027
     drawSkirt(cloth,574+b.hc*u+b.hs*v-17*b.level,1027+b.hc*v-b.hs*u,sx,sy,art,sample,col,temp)
    }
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
    if(!cel){
     carry(tx,ty,d,p,art,col,temp)
     gesture(tx,ty,a,art,p,col,temp)
    }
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
