import {walkTime,walk} from './motion.mjs'
// Ground coordinates in the 1382-unit portrait viewport. A planted
// foot stays in world space while the pelvis passes over it.
const unit=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,t)=>a+(b-a)*t
const ramp=(t,a,b)=>{const u=unit((t-a)/(b-a));return u*u*(3-2*u)}
const hump=(t,a,b,c)=>ramp(t,a,b)-ramp(t,b,c)
// Painted leg cels. Each entry gives ankle x/y, knee x/y, then the sole.
const keys=[
 [165,301,163,144,446],[150,302,159,143,444],
 [143,300,165,145,434],[140,262,178,151,429],
 [133,288,211,160,435],[129,266,207,189,409],
 [158,310,141,170,423],[147,320,148,165,430]
]
// Difference in height of the lowest point of each painted sole after
// rotating at the ankle. Measured from the silhouette at 0.1 rad intervals.
const offsets=[
 [-4,-2,-1,0,0,1,2,1,1],[-10,-7,-4,-2,0,3,5,7,8],
 [-2,0,1,1,0,0,-1,2,4],[-15,-9,-5,-2,0,1,1,0,-3],
 [-14,-9,-5,-2,0,2,2,2,1],[-2,0,2,1,0,-2,-5,-9,-15],
 [-9,-5,-3,-1,0,0,0,-1,-2],[-11,-10,-9,-4,0,6,11,16,20]
]
const pitches=[0,0,-.20,.26,.56,.77,-.48,0]
// Accelerate briefly, sustain the push, and brake into the new height.
// Compared with a smoothstep, this spends more time in the middle poses.
function pushOff(t,a,b){
 const v=unit((t-a)/(b-a)),k=.19
 if(v<k)return v*v/(2*k*(1-k))
 if(v>1-k)return 1-(1-v)**2/(2*k*(1-k))
 return (v-k/2)/(1-k)
}
export function stance(seconds,onDesk=false,close=false){
 const t=walkTime(seconds)
 const camera=onDesk?0:.31*ramp(t,0,.29)+.69*ramp(t,.29,.95)-ramp(t,4.15,5.2)
 const rise=pushOff(t,.295,.955)-pushOff(t,4.12,4.89)
 const clock=seconds-walk.start
 const advance=ramp(clock,0,walk.advanceDuration)
 // Let the pelvis keep travelling over the supporting shoe, including
 // the double-support interval. Only the camera uses the window easing.
 const passing=ramp(t,.96,2.59)
 // Pan before the knees extend, and back while she finishes the wave.
 // Keep the frame centred on the planted feet during the actual lift.
 const crop=ramp(t,0,.295)-ramp(t,3.18,3.995)
 const settle=ramp(t,3.18,3.995)
 const s=1-.25*camera,distance=walk.distance*s
 const truck=onDesk?distance*advance:distance*settle+92*crop+36*(1-s)
 const center=627-truck
 const ground=1248-44*camera
 const bend=hump(t,.04,.31,.52)+.62*hump(t,4.63,4.87,5.2)
 const push=hump(t,.53,.9,1.14)-.5*hump(t,.91,1.07,1.29)
 const swingA=hump(t,1.23,1.53,1.79),swingB=hump(t,1.81,2.10,2.38)
 const landA=hump(t,1.59,1.80,2.04),landB=hump(t,2.17,2.4,2.63)
 const yaw=ramp(t,.93,1.36)-ramp(t,2.36,2.8)
 // Load the supporting leg just before toe-off. A short recoil runs
 // through the hips as she catches the weight of the book and waves.
 const wave=hump(t,2.53,3.04,3.67)+.45*hump(t,3.32,3.57,3.99)
 const balance=-2*bend+1.5*hump(t,.31,.57,.97)-1.4*push
   +18*wave-2.8*hump(t,4.07,4.56,4.98)
 const bodyX=center+distance*passing+s*balance
 const high=314*rise-8*bend+13*push+5*hump(t,4.92,5.035,5.18)+19*swingA+16*swingB-22*landA-18*landB
   +14*hump(t,2.55,2.89,3.22)-8*hump(t,3.02,3.27,3.49)+8*hump(t,3.26,3.5,3.96)
 const bodyY=ground-s*(1248+high)
 // The close camera follows the face. The full view stays fixed during contact.
 const zoom=close?1/s:1
 const projectX=x=>close?627+(x-bodyX)*zoom:x
 const projectY=y=>close?(y-bodyY)*zoom:y
 function foot(near){
  const [a,b]=walk.steps[near?1:0]
  const phase=unit((clock-a)/(b-a))
  // Lead with a flexed knee, let the ankle trail behind it and extend
  // only just before contact. The closing step stays closer to the floor.
  const q=near?ramp(phase,.069,.947):ramp(phase,.045,.90)
  const air=hump(phase,.035,.42,1)
  const drive=hump(phase,0,.32,.88)
  const load=near?landA:landB
  const side=near?-1:1
  const depth=s*zoom*(near?1:.966)
  const base=center+s*(-36+side*69)
  const floor=ground+s*(near?14:-15)
  const x=projectX(base+distance*q),y=projectY(floor-air*s*(near?79:49))
  // Paint changes happen at toe-off, passing and heel strike. Roll the
  // rigid foot between those keys, then place the lowest part of its sole.
  const key=near
   ? phase<.12?0:phase<.21?3:phase<.33?4:phase<.43?5:phase<.53?4:phase<.69?7:phase<.94?6:7
   : phase<.19?7:phase<.34?4:phase<.46?5:phase<.56?4:phase<.69?7:phase<.91?2:1
  const [u,v,ku,kv,sole]=keys[key]
  // The heel of the trailing shoe peels up after the other foot has
  // landed. Rotate about the toe first, then free the whole foot.
  const peel=near?0:.26*hump(clock,.516,.614,.713)
  const pitch=peel+(near?.62:.55)*hump(phase,0,.34,.64)-(near?.35:.22)*hump(phase,.60,.805,1)
  const roll=Math.max(-.4,Math.min(.4,pitch-pitches[key]))
  const z=4+10*roll,k=Math.min(7,Math.floor(z))
  const ankleX=x+depth*(77*(1-Math.cos(peel))+107*Math.sin(peel))
  const ankleY=y-(sole-v+mix(offsets[key][k],offsets[key][k+1],z-k))*depth
  const hipX=projectX(bodyX+s*(-36+side*(64-36*yaw)))
  const hipY=projectY(bodyY+1113*s)
  const brace=hump(t,.24,.53,.9)+hump(t,4.12,4.62,4.93)
  const kneeX=ankleX+(hipX-ankleX)*.43+depth*(-5*side+14*yaw+62*drive+(near?0:16*air)+39*load+brace*(3+41*side))
  const shinLength=depth*(151-12*air)
  const kneeY=ankleY-Math.sqrt(Math.max((95*depth)**2,shinLength**2-(kneeX-ankleX)**2))
  const angle=Math.atan2(kneeX-ankleX,ankleY-kneeY)-Math.atan2(ku-u,v-kv)
  return {x,y,side,air,depth,key,peel,ankleX,ankleY,hipX,hipY,kneeX,kneeY,
   ground:projectY(floor),u,v,ku,kv,rc:Math.cos(roll),rs:Math.sin(roll),c:Math.cos(angle),sn:Math.sin(angle),
   length:Math.hypot(ku-u,v-kv)/Math.hypot(kneeX-ankleX,kneeY-ankleY)}
 }
 // The screen-left foot crosses in front of the planted right foot.
 const feet=[foot(false),foot(true)]
 return {x:projectX(bodyX),y:projectY(bodyY),scale:s*zoom,feet,rise,
  shade:ramp(rise,0,.13),ground:projectY(ground)}
}
// Lock the shoe below the cuff. The shin pivots around the ankle and
// the upper leg meets the torso under the skirt.
function shoeAt(leg,x,y,art,sample,out){
 const d=leg.depth,dx=x-leg.ankleX,dy=y-leg.ankleY
 if(Math.abs(dx)>260*d||y>leg.y+6*d)return false
 const w=ramp(dy/d,16,-55)
 let u=leg.u+mix((leg.rc*dx+leg.rs*dy)/d,(leg.c*dx+leg.sn*dy)/d,w)
 let v=leg.v+mix((-leg.rs*dx+leg.rc*dy)/d,(-leg.sn*dx+leg.c*dy)*leg.length,w)
 const top=ramp((y-leg.kneeY)/d,18,-65)
 if(top){
  const f=unit((leg.kneeY-y)/Math.max(38*d,leg.kneeY-leg.hipY))
  const axis=mix(leg.kneeX,leg.hipX,f)
  u=mix(u,leg.ku+(x-axis)/d,top)
  v=mix(v,leg.kv+(y-leg.kneeY)/d,top)
 }
 if(u<1||u>=322||v<1||v>=470)return false
 sample(art.legs,(leg.key%4)*324+u,(leg.key>>2)*472+v,out)
 return out[3]>=3
}
// Composite into the empty area behind the skirt using straight alpha.
export function groundLayer(w,x,y,art,sample,out,tmp){
 if(!w.shade||out[3]>=1||y<w.y+1110*w.scale)return
 const transparency=1-out[3]
 let a=0
 if(y>w.ground-150*w.scale&&y<w.ground+150*w.scale){
  const u=(x-w.x+33*w.scale)/(335*w.scale),v=(y-w.ground+17*w.scale)/(60*w.scale)
  a=.15*Math.max(0,1-u*u-v*v)**2
  for(const foot of w.feet){
   const b=(x-foot.x)/(93*foot.depth),c=(y-foot.ground+6*foot.depth)/(19*foot.depth)
   a+=.37*Math.max(0,1-b*b-c*c)**2*(1-.82*foot.air)
  }
 }
 let r=47,g=53,b=44
 for(const leg of w.feet){
  if(!shoeAt(leg,x,y,art,sample,tmp))continue
  const shadow=ramp((y-w.y)/w.scale,1380,1210)
  const overlap=ramp(Math.abs(w.feet[0].x-w.feet[1].x)/w.scale,135,45)
  const light=1-.20*shadow-(leg.side>0 ? .06+.2*overlap : 0)
  for(let i=0;i<3;i++)tmp[i]*=light
  const weight=unit(tmp[3]/248),sum=weight+(1-weight)*a
  r=mix(r,tmp[0],weight/sum);g=mix(g,tmp[1],weight/sum);b=mix(b,tmp[2],weight/sum)
  a=sum
 }
 if(a>0){
  a*=w.shade
  const opacity=out[3]+a*transparency
  const t=a*transparency/opacity
  out[0]=mix(out[0],r,t);out[1]=mix(out[1],g,t);out[2]=mix(out[2],b,t)
  out[3]=opacity
 }
}
