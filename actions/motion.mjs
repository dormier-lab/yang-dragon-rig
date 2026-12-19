// All distances refer to the 1254 px source. Left/right are image directions.
// Gestures return to rest. The nap is a closed-eye loop with a separate lead-in.
const ease=n=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n)}
const rise=(t,a,b)=>ease((t-a)/(b-a))
const held=(t,a,b,c,d)=>rise(t,a,b)-rise(t,c,d)
const bump=(t,a,b,c)=>held(t,a,b,b,c)
const tau=2*Math.PI
export const nap={enter:1.6,period:4.4,exit:1}
export const clips=[
 ['show','连播',8],['hello','挥手招呼',2.45],['wink','俏皮眨眼',1.72],['debug','发现问题',2.54],
 ['think','点脸思考',2.58],['yes','想通了',2.26],['talk','认真讲解',2.72],
 ['laugh','捂嘴偷笑',2.25],['no','摇摇头',2.24],['sleep','困到惊醒',3.24],['nap','安静入睡',nap.period]
]
export const rest={x:0,y:0,left:0,right:0,pupil:1,light:0,smile:0,browL:0,browR:0,bend:0,jaw:0,quiet:0,grin:0,
 tilt:0,turn:0,nod:0,lift:0,shoulder:0,laptop:0,point:0,tap:0,wave:0,wrist:0,spark:0,blush:0,cover:0,tail:0,bounce:0,curl:0,dream:0,phase:0,drowsy:0,asleep:0}
// One breath. Shoulders rise before the head and the hair settles last.
// Everything is periodic, including the phase used for the floating sleep marks.
function breathe(t){
 const phase=(t/nap.period%1+1)%1
 const swell=d=>{
  const u=((phase-d)+1)%1
  return u<.405?rise(u,0,.405):rise(u,.975,.405)
 }
 const chest=swell(0),head=swell(.047),hair=swell(.103),swing=Math.sin(tau*phase)
 return {...rest,left:1,right:1,quiet:.76,smile:0,blush:0,drowsy:1,asleep:1,
  browL:4,browR:6,bend:2.1,tilt:9.1-1.1*head,turn:5-2*head,
  nod:27-7*head,lift:14-6.5*chest,shoulder:-5+10*chest,laptop:-16+3*swell(.024),
  tail:2.2*swing+4.2*(hair-head),bounce:5*(head-hair)+2.4*Math.sin(tau*(phase-.14)),
  point:4-1.5*head,curl:1,dream:1,phase}
}
// On first selection the hand curls and the head settles onto it. In a
// playlist, leave the pose gently before the next gesture. Export just breathe().
export function napPose(t,playlist=false){
 const u=t-nap.enter
 if(u>=0&&(!playlist||u<=nap.period))return breathe(u)
 const entering=u<0
 const progress=entering?unitTime(t/nap.enter):unitTime(1-(u-nap.period)/nap.exit)
 const p=breathe(u)
 const weight=(a,b)=>rise(progress,a,b)
 const settle=weight(.1,1),arm=weight(.06,.68),eyes=weight(.09,.74)
 const dip=bump(progress,.48,.78,1)
 for(const k of Object.keys(rest)){
  if(k!=='phase')p[k]=rest[k]+(p[k]-rest[k])*settle
 }
 p.left=p.right=eyes
 p.y=.74*held(progress,0,.27,.54,.91)
 p.x=-.26*held(progress,0,.25,.5,.95)
 p.curl=arm
 p.dream=weight(.52,1)
 // Relax the brows and lips first, then settle the lashes as the eyes close.
 p.drowsy=weight(.05,.70)
 p.asleep=weight(.584,.813)
 p.nod+=4.2*dip
 p.bounce-=3.1*dip
 return p
}
const unitTime=x=>Math.max(0,Math.min(x,1))
export function shot(key,t){
 if(key==='nap')return breathe(t)
 const length=clips.find(c=>c[0]===key)[2]
 const p={...rest}
 const hold=(a,b,c,d)=>held(t,a,b,c,d), beat=(a,b,c)=>bump(t,a,b,c)
 const flash=(a,d=.32)=>hold(a,a+.33*d,a+.46*d,a+d)
 const blink=k=>{p.left=p.right=k}
 const hush=hold(0,.15,length-.19,length)
 p.lift=-3.3*Math.sin(t*tau/length)*hush
 p.light=.42*hush*Math.sin(t*4.3)
 if(key==='hello'){
  const w=hold(.04,.55,1.88,2.4),beat1=beat(.04,.34,.74),nod=beat(.88,1.13,1.54)
  p.wave=w;p.wrist=(12*Math.sin((t-.53)*tau/.6)+4)*w
  p.shoulder=14*w;p.tilt=-4*w+2*nod;p.lift+=-10*beat1+6*nod;p.grin=w
  p.jaw=.89*hold(.25,.42,.78,1.07)+.65*hold(1.09,1.2,1.53,1.82)
  p.left=hold(.88,1.02,1.36,1.58);p.right=.06*p.left
  p.smile=.35*w;p.blush=.5*w;p.spark=beat(.43,.85,1.39)
  p.browL=-7*w;p.browR=-9*w;p.pupil=1+.1*w
 }else if(key==='wink'){
  const w=hold(.2,.37,.91,1.21)
  p.right=w;p.smile=.54*w;p.blush=w;p.tilt=6.2*hold(.09,.46,1,1.64)
  p.jaw=.64*hold(.24,.43,.84,1.16);p.grin=w;p.browL=-13*w;p.browR=3*w
  p.point=6*w;p.x=-.24*w;p.spark=w;p.pupil=1+.14*w
 }else if(key==='debug'){
  const focus=hold(.07,.24,1.55,1.94),jump=beat(.61,.84,1.2),squint=hold(.69,.94,1.43,1.78)
  p.x=-.93*focus+.39*jump;p.y=.88*focus;p.turn=-10*focus;p.nod=14*hold(.17,.48,1.52,2.24)
  p.tilt=-3.2*focus;p.laptop=31*hold(.14,.46,1.59,2.3);p.quiet=hold(.28,.65,1.58,2.1);p.jaw=.38*beat(.7,.95,1.4)
  p.browL=7*focus;p.browR=-13*squint;p.bend=5*focus;p.pupil=1-.18*jump
  blink(Math.max(.23*squint,flash(1.48,.28),flash(1.8,.26)))
 }else if(key==='think'){
  const seek=hold(.1,.35,1.57,2.03),h=hold(.16,.59,1.66,2.44)
  p.x=.67*seek;p.y=-.83*seek;p.turn=9*h;p.tilt=5.1*h;p.nod=-4*h;p.pupil=1+.13*h
  p.browL=-12*h;p.browR=2*h;p.bend=-6*h;p.quiet=.94*h
  p.tap=beat(.59,.8,1.01)+.92*beat(1.03,1.23,1.45)
  p.point=3*h;blink(flash(1.7))
 }else if(key==='yes'){
  const take=hold(.28,.64,1.55,2.18),nod=beat(.48,.79,1.07)+.56*beat(1.1,1.34,1.63)
  p.y=-.42*beat(.1,.28,.62)+.48*nod;p.nod=21*nod-6*take;p.lift+=4*nod
  p.jaw=.86*take;p.grin=take;p.smile=.76*take;p.tilt=2.2*take;p.browL=-8*take;p.browR=-10*take
  p.blush=.54*take;p.spark=beat(.43,.74,1.51);blink(hold(.44,.67,1.39,1.82))
 }else if(key==='talk'){
  const h=hold(.08,.27,2.29,2.64),nod=beat(.19,.42,.79)+.7*beat(1.55,1.76,2.25)
  p.jaw=.8*beat(.1,.26,.45)+.36*beat(.43,.56,.73)+.98*beat(.78,.97,1.25)+.29*beat(1.3,1.46,1.63)+.85*beat(1.66,1.89,2.16)+.53*beat(2.13,2.25,2.5)
  p.quiet=hold(.36,.47,.68,.8)+hold(1.18,1.3,1.59,1.71)
  p.tilt=2.1*h*Math.sin(t*3);p.nod=8*nod;p.laptop=14*h;p.browL=-10*nod;p.browR=-6*h
  p.x=-.59*hold(.62,.85,1.34,1.6);p.y=-.77*p.x;p.grin=.33*h;blink(flash(1.24))
 }else if(key==='laugh'){
  const h=hold(.12,.53,1.51,2.15),giggle=beat(.46,.61,.8)+.8*beat(.81,.95,1.18)+.51*beat(1.19,1.31,1.61)
  p.grin=h;p.jaw=.28*h+.69*giggle;p.smile=h;p.blush=h;p.shoulder=13*giggle;p.cover=h
  p.nod=9*h+5*giggle;p.tilt=-3*h;p.lift+=-7*giggle;blink(hold(.27,.53,1.29,1.78))
 }else if(key==='no'){
  const h=hold(.07,.42,1.69,2.18),turn=h*Math.sin((t-.1)*tau/.94)
  p.tilt=4.4*turn;p.turn=16*turn;p.x=turn*.48;p.nod=5*h;p.quiet=h
  p.bend=-6*h;p.browL=3*h;p.browR=3*h;blink(hold(.36,.58,1.07,1.37))
 }else if(key==='sleep'){
  const drop=hold(.08,1.49,1.95,2.2),start=beat(1.96,2.22,2.76)
  p.nod=25*drop-14*start;p.tilt=6*drop-3*start;p.lift+=13*drop-9*start;p.laptop=-13*drop
  p.y=.76*drop-.42*start;p.x=-.31*start;p.pupil=1-.23*start+.09*beat(2.27,2.61,2.99)
  p.quiet=.68*drop+(1-.68*drop)*hold(1.91,2.1,2.51,2.92)
  p.jaw=.54*beat(2.1,2.26,2.51)
  p.browL=3*drop-13*start;p.browR=3*drop-13*start;blink(drop+flash(2.65,.27))
 }
 return p
}
export function motion(key,t){
 if(key==='nap')return breathe(t)
 if(key==='show'){
  const a=t<2.1?[0,2.1,'hello']:t<4.13?[2.1,4.13,'debug']:t<5.96?[4.13,5.96,'talk']:[5.96,8,'laugh']
  return motion(a[2],(t-a[0])/(a[1]-a[0])*clips.find(c=>c[0]===a[2])[2])
 }
 const at=d=>shot(key,Math.max(0,t-d)),p=at(0),lag=at(.105),late=at(.21)
 // Delayed flexion of the braid and the strand at the top of the head.
 const duration=clips.find(c=>c[0]===key)[2],m=rise(t,0,.15)*rise(t,duration,duration-.21)
 p.tail=m*(2.5*(lag.tilt-p.tilt)+.55*(late.turn-p.turn)+1.9*Math.sin(t*5))
 p.bounce=m*(.72*(late.nod-p.nod)+.3*(late.lift-p.lift)+2*Math.sin(6*t))
 return p
}
