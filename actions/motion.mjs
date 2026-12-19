// All distances refer to the 1254 px source. Left/right are image directions.
// Gestures return to rest. The nap is a closed-eye loop with a separate lead-in.
const ease=n=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n)}
const rise=(t,a,b)=>ease((t-a)/(b-a))
const held=(t,a,b,c,d)=>rise(t,a,b)-rise(t,c,d)
const bump=(t,a,b,c)=>held(t,a,b,b,c)
const tau=2*Math.PI
export const nap={enter:1.6,period:4.4,exit:1}
export const walk={start:1.71,advanceDuration:1.24,stand:4.5,hold:4,cycle:6.4,
 distance:356,deskWidth:1780,steps:[[.575,1.115],[0,.515]]}
// The window and the planted soles share one clock. Give the weight transfer
// before toe-off and the controlled descent their own longer intervals.
export function walkTime(t){
 if(t<walk.start)return t*1.21/walk.start
 if(t<=walk.stand)return t-walk.start+1.21
 return 4+1.2*(t-walk.stand)/(walk.cycle-walk.stand)
}
export const clips=[
 ['show','连播',8],['hello','挥手招呼',2.45],['wink','俏皮眨眼',1.72],['debug','发现问题',2.54],
 ['think','点脸思考',2.58],['yes','想通了',2.26],['talk','认真讲解',2.72],
 ['laugh','捂嘴偷笑',2.25],['no','摇摇头',2.24],['sleep','困到惊醒',3.24],['nap','安静入睡',nap.period],['walk','起身走两步',walk.cycle]
]
export const rest={x:0,y:0,left:0,right:0,pupil:1,light:0,smile:0,browL:0,browR:0,bend:0,jaw:0,quiet:0,grin:0,
 lap:0,fold:0,tuck:0,loose:0,slide:0,tilt:0,turn:0,nod:0,lift:0,shoulder:0,laptop:0,point:0,tap:0,wave:0,wrist:0,spark:0,blush:0,cover:0,tail:0,bounce:0,curl:0,dream:0,phase:0,drowsy:0,asleep:0}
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
  point:4-1.5*head,curl:1,dream:1,phase,lap:1,fold:1,loose:1}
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
 // Lower the base, close the lid, then release the grip. The opposite
 // hand remains under her cheek. Play this in reverse on waking.
 p.lap=weight(.015,.66)
 p.fold=weight(.18,.79)
 p.loose=weight(.55,.92)
 p.dream=weight(.64,1)
 // Relax the brows and lips first, then settle the lashes as the eyes close.
 p.drowsy=weight(.05,.70)
 p.asleep=weight(.584,.813)
 p.nod+=4.2*dip
 p.bounce-=3.1*dip
 return p
}
const unitTime=x=>Math.max(0,Math.min(x,1))
// Elbows, chest and face use different beats. The feet and waist are
// solved separately in stride.mjs. Distances below are in artwork pixels.
function walkBeat(t){
 const b=(a,m,z)=>bump(t,a,m,z),h=(a,m,n,z)=>held(t,a,m,n,z)
 const prep=b(.035,.31,.74),drive=b(.28,.61,.98),reach=b(.58,.93,1.21)
 // Each hip rises as that knee clears the opposite shoe. The arms
 // brace the computer until the shoulders have turned back.
 const pass=b(1.10,1.50,1.88),trail=b(1.72,2.08,2.49)
 const land=b(1.63,1.80,2.01)+.83*b(2.21,2.40,2.66)
 const fore=b(1.19,1.72,2.13),back=b(1.76,2.26,2.64)
 const facing=h(.77,1.32,2.18,2.83),stride=h(1.13,1.56,2.09,2.49)
 const recover=b(2.4,2.64,3.05)
 const sit=b(4.03,4.57,4.94),sink=b(4.59,4.9,5.09),settle=b(4.9,5.035,5.19)
 const notice=h(.54,.96,2.12,2.70),greet=h(2.57,2.96,3.48,3.98)
 const release=h(.22,.86,2.59,2.95)
 const waveArc=greet*Math.sin(tau*(t-2.86)/.515)
 const happy=b(2.66,3.06,3.47)+.56*b(3.21,3.49,3.91)
 const travel=pass-trail
 const swing=fore-.89*back-.46*b(.83,1.09,1.46)
 const lookBack=b(2.36,2.71,3.25)
 // Centre the front view before pushing up. Only release the neck
 // after the skirt has settled, so the seated tilt returns at rest.
 const level=h(.018,.285,.96,1.12)+h(2.42,2.60,4.935,5.195)
 const bow=prep+.32*drive+.93*sit+.46*sink
 const p={...rest,strideTime:t,facing,stride,level,bow}
 // She checks her footing, looks ahead, then notices the viewer before waving.
 p.x=-.16*b(.015,.23,.55)+.32*h(.72,1.02,2.09,2.54)-.32*lookBack+.11*sink
 p.y=.84*prep+.36*notice-.41*stride-.22*happy+.8*sit+.36*sink
 p.left=p.right=Math.max(b(.19,.32,.49),b(1.005,1.094,1.19),b(2.36,2.46,2.58),b(4.41,4.72,5.02))
 p.left=Math.max(p.left,.93*b(3.14,3.285,3.5))
 p.right=Math.max(p.right,.15*happy)
 p.browL=-9*notice+6*prep-11*happy+4*sink;p.browR=-6*notice-10*reach-5*lookBack
 p.quiet=.78*prep+.34*notice+.75*sit
 p.grin=.48*reach+.18*notice+.31*stride+.96*happy
 p.jaw=.36*b(.54,.71,.88)+.25*b(1.32,1.66,2.12)+.79*h(2.74,2.96,3.13,3.35)+.55*b(3.3,3.47,3.71)
 p.blush=.66*greet+.13*reach;p.spark=b(2.82,3.13,3.68)
 p.pupil=1+.09*reach+.12*lookBack
 // Pelvis rolls with the lifted knee. The ribcage inclines in the
 // opposite direction and the load-bearing shoulder compensates.
 p.hip=-.26*prep+.35*drive-4.1*pass+3.8*trail-1.2*land+3*greet-.34*sit
 p.roll=.48*prep-.31*drive+.2*reach+3.55*travel+1.25*facing+.9*land
   -6.9*greet-1.95*waveArc+.45*sit-.24*sink+.1*settle
 p.bendX=2*prep-1.4*drive+8*facing-5*travel+2*swing-9*recover
   -19*greet-9*waveArc+1.8*sit-.6*sink+.5*settle
 p.compress=52*prep+16*drive-9*reach-3*land+5*pass+5*trail-12*happy+45*sit+34*sink-8*settle
 p.turn=1.5*prep+10*notice*(1-level)+2*travel-13*lookBack-7*greet+1.8*sit+2.6*sink
 p.nod=29*prep+7*drive-9*reach+5*land-6*(pass+trail)+4*stride-8*lookBack+10*happy+26*sit+13*sink-6*settle
 p.tilt=.55*prep-.4*drive+.24*reach+6.6*facing*(1-level)+2.6*travel+1.8*land-5.7*greet+1.8*waveArc+.54*sit-.35*sink
 p.lift=3*prep-4*reach-2*land+2*stride-4*happy+7*sink
 p.shoulder=14*prep-7*drive+6*land-5*swing+13*greet-5*waveArc+9*sink
 p.tuck=h(.07,.55,4.37,5.065)
 // Close, lift and brace the computer before the pivot. The hand
 // nearest the viewer only releases the edge after both feet land.
 p.hug=release
 p.book=h(.21,.82,4.14,4.95)
 p.fold=.65*h(.15,.80,3.98,5.015)+.35*p.book
 p.laptop=-23*prep-20*drive-8*reach-15*facing+9*travel-5*land+13*recover-9*greet-31*sit-16*sink
 p.release=release
 p.armArc=release?-17*release:0
 p.swingX=release*(110+7*swing)+14*waveArc+7*happy
 p.swingY=release*(127-5*land)-16*happy-7*waveArc
 p.point=4*travel-22*release
 p.curl=h(.08,.31,2.73,2.92)+h(4.1,4.4,4.69,5.07)
 // Change drawings on head turns. The blink bridges the quarter
 // angle and the walking profile. The same timing works in reverse.
 p.view=t<.88||t>=2.62?0:t<1.005||t>=2.49?1:t<1.125||t>=2.365?2:3
 p.pivot=h(.93,1.19,2.28,2.65)
 p.wave=greet
 p.wrist=greet*5+19*waveArc
 return p
}
export function walkPose(seconds,stay=false){
 if(seconds<=0||(!stay&&seconds>=walk.cycle))return {...rest}
 const clock=stay?Math.min(seconds,walk.stand):seconds,t=walkTime(clock)
 const p=walkBeat(t),early=walkBeat(walkTime(Math.max(0,clock-.11))),late=walkBeat(walkTime(Math.max(0,clock-.205)))
 p.strideTime=clock
 const damp=rise(t,0,.15)*rise(t,5.2,4.91)*(1-held(t,3.8,4,4.06,4.24))
 // Angular lag plus changes of direction give the plait, curls,
 // sleeve tips and laptop different stopping times.
 p.tail=damp*(2.9*(p.tilt-early.tilt)+.47*(p.bendX-late.bendX)+1.4*(p.roll-early.roll))
 p.bounce=damp*(.76*(late.compress-p.compress)+.55*(early.nod-p.nod)+14*bump(t,.34,.68,1.04)-16*bump(t,4.18,4.58,4.87))
 p.lagX=damp*(.56*(late.bendX-p.bendX)+2.4*(early.roll-p.roll))
 p.lagY=damp*(.73*(early.compress-p.compress)-.44*early.laptop)
 // Momentum lifts the loose curls after toe-off. A delayed downward
 // beat catches the weight of the braid and laptop after each landing.
 const bob=bump(t,1.26,1.47,1.67)+.86*bump(t,1.83,2.04,2.25)
 const catchUp=bump(t,1.71,1.855,2.07)+.87*bump(t,2.29,2.46,2.71)
 p.bounce+=14*(catchUp-bob)
 p.lagY+=12*(catchUp-bob)
 p.lagX+=8*bump(t,1.24,1.57,1.83)-10*bump(t,1.88,2.16,2.48)
 // The heavy curls trail the head as she leaves and regains her tilt.
 p.tail+=damp*20*(p.level-late.level)
 p.tail+=6*bump(t,1.27,1.69,1.97)-7*bump(t,1.86,2.33,2.58)
 p.fan=damp*(.68*(early.armArc-p.armArc)+.65*(early.wrist-p.wrist))
 if(stay&&seconds>walk.stand){
  const u=(seconds-walk.stand)%walk.hold,phase=tau*u/walk.hold
  const b=.5-.5*Math.cos(phase),turn=Math.sin(phase)*b
  p.left=p.right=bump(u,1.82,1.94,2.1)
  p.x=.52*bump(u,.65,.95,1.92)-.32*bump(u,2.1,2.56,3.12)
  p.lift=-6*b;p.shoulder=6*b;p.tail=6*turn;p.bounce=3*turn
  p.tilt=2*b+1.4*turn;p.laptop=5*b+8*turn;p.turn=9*turn
  p.bendX=13*turn-8*b;p.roll=-2.6*b;p.compress=-10*b
  p.hip=1.6*b;p.lagX=8*turn;p.lagY=3*turn
 }
 return p
}
export function shot(key,t){
 if(key==='walk')return walkPose(t)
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
  // Sleepy fingers lose contact before the jolt. The hand catches up
  // a little later than the head, as the laptop comes back up.
  p.slide=hold(.35,1.85,2.08,2.74)
  p.curl=.96*hold(.53,1.66,2.16,2.70)
  p.point=18*p.slide-6*beat(2.22,2.51,2.8)
  p.lap=.64*hold(.31,1.94,2.12,2.83)
  p.fold=.35*hold(.69,1.98,2.19,2.76)
  p.jaw=.54*beat(2.1,2.26,2.51)
  p.browL=3*drop-13*start;p.browR=3*drop-13*start;blink(drop+flash(2.65,.27))
 }
 return p
}
export function motion(key,t){
 if(key==='walk')return walkPose(t)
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
 // Sitting keeps the hem on the floor. Carry each expression through
 // the chest, with less amplitude than in the standing motion.
 p.roll=m*(.51*p.tilt-2.4*p.wave-.11*p.wrist+.06*p.turn)
 p.bendX=m*(.72*p.turn-9*p.wave-6*p.cover+1.5*p.tilt)
 p.compress=m*(.42*p.nod-.41*p.shoulder+.48*p.lift+1.8*Math.sin(t*5))
 p.lagX=m*(2.8*(lag.tilt-p.tilt)+.52*(late.turn-p.turn))
 p.lagY=m*(.56*(lag.nod-p.nod)+.37*(lag.laptop-p.laptop))
 p.swingX=m*(.52*p.wrist+5*p.wave);p.swingY=m*(-.33*p.wrist-5*p.wave)
 return p
}
