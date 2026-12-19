// Ground coordinates in the 1382-unit portrait viewport. A planted
// foot stays in world space while the pelvis passes over it.
const unit=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,t)=>a+(b-a)*t
const ramp=(t,a,b)=>{const u=unit((t-a)/(b-a));return u*u*(3-2*u)}
const hump=(t,a,b,c)=>ramp(t,a,b)-ramp(t,b,c)
export function stance(t,onDesk=false,close=false){
 const distance=(onDesk?1780:1382)*.15
 const stepA=ramp(t,1.21,1.77),stepB=ramp(t,1.89,2.45)
 const camera=onDesk?0:ramp(t,.04,.88)-ramp(t,4.26,5.2)
 const rise=ramp(t,.29,.93)-ramp(t,4.18,4.91)
 const advance=ramp(t,1.21,2.45)
 const settle=ramp(t,4.2,5.2)
 const truck=onDesk?distance*advance:distance*(.5*camera+settle)
 const center=627-truck
 const ground=1248-77*camera
 const scale=q=>onDesk?1:1-.326*camera+.04*q*(1-settle)
 const floor=q=>ground+(onDesk?27:73)*q*(1-settle)
 const s=scale(advance)
 const bend=hump(t,.04,.31,.52)+.62*hump(t,4.63,4.87,5.2)
 const push=hump(t,.53,.9,1.14)-.5*hump(t,.91,1.07,1.29)
 const swingA=hump(t,1.21,1.48,1.77),swingB=hump(t,1.89,2.16,2.45)
 const landA=hump(t,1.48,1.82,2.13),landB=hump(t,2.27,2.48,2.76)
 const balance=-38*hump(t,.91,1.22,1.61)+43*hump(t,1.54,1.94,2.32)+20*hump(t,2.18,2.43,2.78)
 const bodyX=center+distance*advance+balance+(.6*push+2*bend)
 const high=397*rise-19*bend+19*push+23*(swingA+swingB)-58*landA-24*landB
 const bodyY=floor(advance)-s*(1248+high)
 // The close camera follows the face. The full view stays fixed during contact.
 const zoom=close?1/s:1
 const projectX=x=>close?627+(x-bodyX)*zoom:x
 const projectY=y=>close?(y-bodyY)*zoom:y
 const foot=(side,q,a,b)=>{
  const phase=unit((t-a)/(b-a)),air=Math.sin(Math.PI*phase)**2
  const lift=air*(side===1?101:95)
  const roll=air*(.34-.72*phase)
  const x=projectX(center+side*99*scale(q)+distance*q),y=projectY(floor(q)-lift)
  const depth=scale(q)*zoom
  const ankle=146*depth
  const hipX=projectX(bodyX+side*91*s)
  const hipY=projectY(bodyY+1044*s)
  const length=Math.max(68*depth,y-ankle-hipY)
  // Two articulated links meet at a forward-bending knee. The shoe rotates
  // separately around the ankle. Shorten the visible shin as the knee rises.
  const kneeX=mix(hipX,x,.52)+depth*(air*(54-22*phase)+side*13*(1-rise))
  const kneeY=y-ankle-Math.min(length*.47,173*depth)*(1-.32*air)
  return {x,y,side,air,depth,ankle,hipX,hipY,kneeX,kneeY,
   ground:projectY(floor(q)),c:Math.cos(roll),s:Math.sin(roll),pitch:1+air*(.17-.42*phase)}
 }
 const feet=[foot(-1,stepB,1.89,2.45),foot(1,stepA,1.21,1.77)]
 return {x:projectX(bodyX),y:projectY(bodyY),scale:s*zoom,feet,rise,
  hem:rise*(.42*balance+18*(swingA-swingB)-12*landA+8*landB),
  lean:.022*balance+2.7*(swingA-swingB)-1.4*landA,
  swing:swingA-swingB,shade:ramp(rise,0,.32),ground:projectY(floor(advance))}
}
function shoeAt(leg,x,y,art,sample,out){
 const dx=x-leg.x,dy=y-leg.y+leg.ankle,d=leg.depth
 if(y<leg.hipY||y>leg.y+56*d||Math.abs(dx)>Math.abs(leg.hipX-leg.x)+181*d)return false
 const ankleY=leg.y-leg.ankle
 const lower=unit((ankleY-y)/Math.max(1,ankleY-leg.kneeY))
 const upper=unit((leg.kneeY-y)/Math.max(1,leg.kneeY-leg.hipY))
 const axis=mix(mix(leg.x,leg.kneeX,lower),leg.hipX,upper)
 const foot=ramp(dy/d,-44,16)
 const fx=mix(x-axis,leg.c*dx+leg.s*dy,foot)
 const fy=mix(333-178*lower-143*upper,333+(-leg.s*dx+leg.c*dy)/(.802*d*leg.pitch),foot)
 const anchor=leg.side<0?81:87
 const u=anchor+fx/(1.18*d*(1+.07*leg.air))
 if(u<0||u>=159||fy<0||fy>=527)return false
 sample(leg.side<0?art.legL:art.legR,u,fy,out)
 if(out[3]<3)return false
 const light=1-.23*ramp(fy,260,50)-.04*(1-leg.air)
 for(let i=0;i<3;i++)out[i]*=light
 return true
}
// Composite into the empty area behind the skirt using straight alpha.
export function groundLayer(w,x,y,art,sample,out,tmp){
 if(!w.shade||out[3]>=1||y<w.y+1015*w.scale)return
 const transparency=1-out[3]
 let a=0
 if(y>w.ground-150*w.scale&&y<w.ground+150*w.scale){
  const u=(x-w.x)/(376*w.scale),v=(y-w.ground+17*w.scale)/(60*w.scale)
  a=.15*Math.max(0,1-u*u-v*v)**2
  for(const foot of w.feet){
   const b=(x-foot.x)/(117*foot.depth),c=(y-foot.ground+6*foot.depth)/(24*foot.depth)
   a+=.37*Math.max(0,1-b*b-c*c)**2*(1-.82*foot.air)
  }
 }
 let r=47,g=53,b=44
 for(const leg of w.feet){
  if(!shoeAt(leg,x,y,art,sample,tmp))continue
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
