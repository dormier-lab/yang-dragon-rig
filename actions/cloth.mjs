// Pin the pleats at the waistband. The free ends lose their support as
// the seated thighs rotate down. A knee in front pushes up one region,
// while tension between adjacent panels carries part of the lift sideways.
import {stance} from './stride.mjs'
import {walk,walkPose} from './motion.mjs'
const unit=x=>Math.max(0,Math.min(1,x))
const ramp=(t,a,b)=>{const u=unit((t-a)/(b-a));return u*u*(3-2*u)}
const mix=(a,b,t)=>a+(b-a)*t
const rate=120,step=1/rate,panels=32,centre=574,span=800
const state=()=>new Float64Array(panels+1)
const bell=(x,width)=>Math.exp(-.5*x*x/(width*width))
const frames=[]
function simulate(){
 const height=state(),speed=state(),acc=state()
 let drift=0,vx=0,fall=0,vh=0,lastX=627,lastV=0,lastY=0,lastYV=0,flare=0,spreadV=0
 for(let k=0;k<=Math.ceil(rate*walk.cycle);k++){
  const t=k*step,w=stance(t,true)
  const p=walkPose(t)
  const pos=w.x+walk.distance*ramp(t,walk.start,walk.start+walk.advanceDuration)+.29*(p.bendX||0)+1.55*(p.roll||0)
  const v=(pos-lastX)/step,vy=(w.y-lastY)/step
  const sideAcceleration=(v-lastV)/step,upAcceleration=(lastYV-vy)/step
  lastX=pos;lastV=v;lastY=w.y;lastYV=vy
  const clearance=Math.max(0,w.ground-w.y-1248)
  // 365 units of cloth, foreshortened over the lap. Drop measured
  // relative to the seated edge, with the bottom constrained by the floor.
  const hang=365*(Math.cos(.83-.69*w.rise)-Math.cos(.83))
  vh+=step*(22*22*(hang-fall)-2*.60*22*vh)
  fall+=step*vh
  if(fall<0){fall=0;vh=Math.max(0,vh)}
  if(fall>clearance){fall=clearance;vh=Math.min(0,vh)}
  vx+=step*(-.94*sideAcceleration-3.1*v-10*10*drift-2*.45*10*vx)
  drift+=step*vx
  // The outer folds flare on deceleration. A separate, slower mode
  // lets their width recover after the first vertical bounce.
  const energy=Math.min(1,Math.abs(v)/620+.7*Math.abs(vy)/720)
  spreadV+=step*(14*14*(energy-flare)-2*.47*14*spreadV)
  flare+=step*spreadV
  for(let i=0;i<=panels;i++){
   const x=centre+span*(i/panels-.5)
   let lift=0
   for(const leg of w.feet){
    const knee=627+leg.kneeX-w.x
    const front=leg.side<0
    const heightAboveRest=unit((1270+w.y-leg.kneeY)/83)
    const pressure=leg.air*(front?75:57)*(.78+.22*heightAboveRest)
    lift+=pressure*bell(x-knee,front?107:99)
   }
   const pull=height[Math.max(0,i-1)]+height[Math.min(panels,i+1)]-2*height[i]
   const offset=(x-centre)/400,outer=offset*offset
   const response=26-8*outer
   const roll=offset*18*Math.tanh(vx/330)
   const billow=(roll-outer*27*flare)*w.rise
   const inertia=2300*Math.tanh(upAcceleration/5000)*w.rise*(.75+outer)
   acc[i]=response**2*(hang-lift+billow-height[i])+inertia-1.04*response*speed[i]+32*32*pull
  }
  for(let i=0;i<=panels;i++){
   speed[i]+=step*acc[i];height[i]+=step*speed[i]
   if(height[i]<0){height[i]=0;speed[i]=Math.max(0,speed[i])}
   if(height[i]>clearance){height[i]=clearance;speed[i]=Math.min(0,speed[i])}
  }
  frames.push({height:height.slice(),fall,drift:49*Math.tanh(drift/42),flare})
 }
}
export function clothAt(t,p={}){
 if(!frames.length)simulate()
 const k=Math.max(0,Math.min(t*rate,frames.length-1)),i=Math.min(Math.floor(k),frames.length-2)
 const a=frames[i],b=frames[i+1],f=k-i
 const drop=mix(a.fall,b.fall,f),drape=unit(drop/115)
 const sway=mix(a.drift,b.drift,f)*drape+((p.shoulder||0)*.54-(p.tilt||0)*.9)*drape
 const hem=state()
 for(let n=0;n<=panels;n++)hem[n]=mix(a.height[n],b.height[n],f)
 const flare=mix(a.flare,b.flare,f)*drape
 const hairX=.56*(p.lagX||0)-.36*(p.tail||0)+.33*sway
 const hairY=.52*(p.bounce||0)+.32*(p.lagY||0)
 return {drop,drape,sway,hem,flare,hairX,hairY}
}
export function hemAt(cloth,x){
 const u=unit(.5+(x-centre)/span)*panels,n=Math.min(panels-1,Math.floor(u))
 return mix(cloth.hem[n],cloth.hem[n+1],u-n)
}
// The short tails of the coat hang outside the skirt. The attachment at
// the upper edge is stationary, and the two tails follow the weight shift.
export function coatUV(x,y,c){
 const d=x-centre,b=Math.abs(d)
 const local=hemAt(c,x)
 const edge=ramp(b,120,315)
 const root=1065-98*edge
 const scale=1+mix(local*.0048,(c.drop*.64+local*.36)*.0038,edge)
 const v=y>root?root+(y-root)/scale:y
 const amount=ramp(v,root-4,1205)
 const u=x+amount*(d*(.465*c.drape-.118*c.flare)-.78*c.sway)
 return [u,v]
}
// The silhouettes separating the two tails from the rear hair in the
// source drawing, sampled every eight pixels beginning at y=940.
const left=[219,215,210,207,204,201,199,197,196,196,192,184,175,167,159,151,144,137,130,124,118,113,109,105,103,105,109,119,128,124,135,150,155,158,168,190,224,297,355,500]
const right=[864,870,875,881,887,893,900,906,912,918,924,931,937,943,949,955,961,966,972,977,983,987,992,996,998,997,993,988,982,981,982,982,979,968,951,935,914,875,757,599]
function garment(x,y){
 if(y>=1252)return 0
 const f=(Math.max(y,940)-940)/8,i=Math.floor(f),p=f-i
 return ramp(x,mix(left[i],left[i+1],p)-1.5,mix(left[i],left[i+1],p)+1)*
  ramp(x,mix(right[i],right[i+1],p)+1.5,mix(right[i],right[i+1],p)-1)
}
function hair(c,x,y,sx,sy,tex,sample,col,tmp){
 if(y<955||!c.drape)return
 const replace=ramp(y,955,1000)*ramp(c.drape,0,.22)
 const mask=garment(sx,sy)
 if(mask>=1||!replace)return
 const tip=ramp(y,952,1180)
 sample(tex,x-c.hairX*tip,y-912-c.hairY*tip,tmp)
 const a=unit(col[3]/249)*(1-replace*(1-mask))
 const b=unit(tmp[3]/249)*replace*(1-mask)
 if(a+b)for(let k=0;k<3;k++)col[k]=mix(col[k],tmp[k],b/(a+b))
 col[3]=255*unit(a+b)
}
// Follow the original two cream ruffles and the lower point of the corset.
const seam=[[146,1214],[241,1196],[276,1178],[326,1117],[390,1068],[423,1054],
 [448,1075],[493,1094],[516,1071],[535,1045],[570,1064],[595,1048],
 [608,1114],[645,1094],[672,1094],[698,1085],[721,1091],[744,1084],
 [766,1074],[792,1091],[830,1130],[850,1164],[890,1152],[1000,1135]]
function seamY(x){
 for(let i=1;i<seam.length;i++){
  const [u,v]=seam[i-1],[a,b]=seam[i]
  if(x<=a)return mix(v,b,unit((x-u)/(a-u)))
 }
 return 1135
}
export function drawSkirt(c,x,y,sx,sy,art,sample,col,tmp){
 hair(c,x,y,sx,sy,art.curls,sample,col,tmp)
 if(!c.drape||y<1020||y>1430||x<125||x>1020)return
 if(c.drape<=.15)return
 const lower=ramp(y,990,1350)
 const cx=centre+c.sway*lower
 const drop=hemAt(c,x)
 const length=1250+drop-983
 const t=(y-983)/length
 // The central box pleat opens first. Each outer fold is exposed later,
 // so only one narrow fold changes drawings at a time.
 const delay=.16+.5*unit(Math.abs(x-cx)/365)
 const reveal=ramp(c.drape,delay,delay+.095)
 if(!reveal)return
 const width=1.32-.38*c.drape+lower*.094*c.flare
 const u=384+(x-cx)/width,v=52+416*t
 if(u<0||u>=767||v>=511)return
 const cut=seamY(sx),waist=ramp(sy,cut-1,cut+3)
 if(!waist)return
 // Trim the seated illustration underneath the new lower contour.
 col[3]*=1-waist*reveal*ramp(v,395,428)*ramp(Math.abs(u-384),340,252)
 sample(art.pleats,u,v,tmp)
 if(tmp[3]<2)return
 const a=waist*unit(tmp[3]/249)*mix(ramp(reveal,0,.2),reveal,unit(col[3]/255))
 const coverage=unit(col[3]/255)
 const sum=a+coverage*(1-a)
 const blend=a/sum
 const lighting=(.68+.32*ramp(t,.14,.45))*(1-.18*(1-ramp(sy-cut,0,21)))
 for(let k=0;k<3;k++)col[k]=mix(col[k],tmp[k]*lighting,blend)
 col[3]=255*sum
}
