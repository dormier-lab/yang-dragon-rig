// Xiao Yang, eye study. Coordinates are in the original 560 x 280 facial crop.
// Each column intersects the lid rails, an iris cross-section and the lash mesh.
export const W=512,H=256, detail=[198,9,314,157], pairView=[0,0,W,H]
const min=Math.min,max=Math.max,abs=Math.abs,clamp=(t,a=0,b=1)=>max(a,min(b,t))
const smooth=t=>(t=clamp(t),t*t*(3-2*t)),ramp=(a,b,t)=>smooth((t-a)/(b-a)),lerp=(a,b,t)=>a+(b-a)*t
// Shape-preserving Hermite interpolation avoids oscillation at outer corners.
function rail(data){
 const n=data.length>>1,dx=[],dy=[],m=[]
 for(let i=0;i<n-1;i++){dx.push(data[2*i+2]-data[2*i]);dy.push((data[2*i+3]-data[2*i+1])/dx[i])}
 m.push(dy[0])
 for(let i=1;i<n-1;i++)m[i]=dy[i-1]*dy[i]<=0?0:2*dy[i-1]*dy[i]/(dy[i-1]+dy[i])
 m.push(dy[n-2])
 return x=>{
  if(x<=data[0])return data[1]
  if(x>=data[data.length-2])return data[data.length-1]
  let i=0
  while(x>data[2*i+2])i++
  let t=(x-data[2*i])/dx[i],s=1-t
  return lerp(data[2*i+1],data[2*i+3],t*t*(3-2*t))+s*t*dx[i]*(s*m[i]-t*m[i+1])
 }
}
export const eyes=[
 {name:'L',xmin:25,xmax:221,ymin:90,ymax:226,ox:169.6,oy:170,px:179.3,py:166.2,hx:173.9,hy:143,pr:8.7,hr:8.5,tilt:.35,rx:42,ry:49,
  // At the outer corners the upper and lower rails meet outside the sclera.
  top:[28,177,47,181,70,181,86,178,94,172,97,163,102,155,111,145,120,138,130,134,143,131,152,131,168,132.5,182,135,193,141.4,202,145,211,151,218,156],
  low:[28,177,47,181,70,181,86,178,94,180,102,190,115,203,127,213,147,219,168,215,181,210,196,204,205,201,210,197,212,197,213,196,214,162,218,156],
  shut:[43,175,59,186,72,194,88,200,101,200,112,198,122,194,134,186,151,175,161,171,176,168,191,167,202,168,217,173],
  roof:[25,170,41,169,42,128,55,127,68,132,71,98,90,109,102,110,104,101,114,102,136,94,151,96,164,101,177,102,181,115,199,129,212,143,220,154],
  irisL:[119,157,126,140,132,133,140,128,152,126,164,127,176,130,188,135,198,142,206,151,214,164,219,178],
  irisR:[119,158,126,171,132,181,140,191,149,201,158,206,170,211,181,213,191,213,200,211,210,205,216,198,219,179],
  smile:10,
 },
 {name:'R',xmin:288,xmax:486,ymin:20,ymax:173,ox:376,oy:114,px:376.5,py:112,hx:373,hy:84.6,pr:9.6,hr:10.4,tilt:.105,rx:48,ry:51,
  top:[289,125,298,117,307,108,322,95,333,86,344,80,357,75,369,72,385,71,398,73,411,76,424,82,433,88,437,94,442,97,451,94,459,86,470,77,484,63],
  low:[289,125,298,125,307,138,322,150,336,158,348,162,362,159,388,156,405,154,415,150,427,140,435,131,441,119,451,96,459,86,470,77,484,63],
  shut:[300,159,313,149,332,138,346,133,362,130,377,129,391,130,407,133,421,137,430,138,444,131,455,122,470,100],
  roof:[288,115,295,91,300,84,310,73,316,61,340,46,360,40,368,38,373,40,380,34,385,38,395,23,400,20,401,43,418,47,429,48,445,38,451,32,454,61,470,60,486,58],
  irisL:[62,369,66,353,72,342,80,337,90,331,100,329,112,328,122,329,134,332,144,337,153,343,160,351,165,366],
  irisR:[62,370,66,395,72,406,83,415,96,421,110,424,123,423,135,420,146,414,154,406,161,392,165,368],
  smile:11,
 }
]
for (const e of eyes) {
 for (const k of ['top','low','shut','roof','irisL','irisR'])e[k]=rail(e[k])
 e.isR=e.name==='R'
 e.axis=rail(e.isR?[278,290,292,302,330,342,360,382,373,400,398,424,420,436,449,448,482,469,492,479]:[20,34,29,44,43,64,74,73,105,95,118,123,155,169,186,193,211,214,224,225])
 e.depth0=rail(e.isR?[288,1,306,13,328,20,356,23,375,29,398,50,426,35,449,58,482,2]:[29,1,43,51,74,83,92,55,105,46,124,23,153,19,182,17,212,1])
 e.shutRoof=rail(e.isR?[299,155,309,111,340,86,367,83,390,88,404,103,414,98,425,87,427,101,442,90,448,89,450,108,464,102,470,99]:[43,173,64,158,69,150,73,145,78,162,94,151,107,143,122,135,138,130,173,127,194,135,213,163,218,170])
 e.span=x=>e.isR?ramp(290,332,x)*ramp(452,428,x):ramp(91,122,x)*ramp(219,192,x)
}
export const neutral={x:0,y:0,blink:0,smile:0,pupil:1,light:0}
function curve(t,a,b,c,d){return ramp(a,b,t)-ramp(c,d,t)}
export function sequence(seconds){
 const t=(seconds+5.4)%5.4
 const first=curve(t,.28,.51,1.05,1.3),down=curve(t,1.08,1.34,2.14,2.52),back=curve(t,2.24,2.49,2.81,3.21)
 const blink=curve(t,1.03,1.153,1.21,1.41),slow=curve(t,3.07,3.42,3.91,4.27),last=curve(t,4.71,4.825,4.85,5.04)
 const smile=curve(t,2.84,3.46,3.95,4.53)
 return {x:.86*first-.85*down+.31*back,y:-.54*first+.76*down-.35*back,
  blink:blink+slow+last,smile,pupil:1+.18*first-.14*down+.23*back+.08*curve(t,4.16,4.45,4.9,5.37),
  light:.85*curve(t,.07,.63,1.16,2.16)-.65*down+.9*curve(t,3.95,4.28,4.7,5.36)}
}
// Rotate a painted disk on an approximate spherical eyeball. The pupil and
// two corneal glints use independent local coordinates within the disk.
export function gaze(e,p){
 const ax=.255*p.x,ay=.171*p.y,r=e.isR?61:56
 return {dx:r*Math.sin(ax)*Math.cos(ay),dy:r*Math.sin(ay),sx:Math.cos(ax),sy:Math.cos(ay),tilt:.045*p.x*p.y}
}
export function line(e,x,p){
 const f=p.blink,sm=p.smile,sh=e.axis(x),of=e.top(x),lo=max(e.low(x),of)
 const fall=e.span(x)
 const contact=e.shut(sh)+fall*(2.5-sm*7.8)
 const a=lerp(of+fall*sm*1.6,contact,f)
 const b=lerp(lo-fall*sm*5.7,contact,f)+fall*20*f*(1-f)
 return {u:min(a,b),d:max(b,a),of,lo,sh,c:contact,fall}
}

export function section(e,x,p){
 const f=p.blink
   let xo=x
   if(f>0){
    let low=x-30,high=x+30
    for(let iter=0;iter<13;iter++){
     const mid=(low+high)*.5
     if(lerp(mid,e.axis(mid),f)<x)low=mid
     else high=mid
    }
    xo=(low+high)*.5
   }
   const xc=e.axis(xo),pos=line(e,xo,p)
 return {xo,xc,pos}
}
// Texture coordinates use pixel centres. The engine is shared by the browser,
// PSD part sampler, offline tests and GIF encoder.
export function makeRig(open,closed,skin,width=512,view=pairView){
 const [x0,y0,vw,vh]=view,k=vw/width,height=Math.round(vh/k)
 const image=new Uint8ClampedArray(width*height*4),base=new Uint8ClampedArray(image.length)
 const tmp=new Float64Array(3),tmp2=new Float64Array(3)
 function tex(data,x,y,out){
  x=clamp(x,0,W-1.001);y=clamp(y,0,H-1.001)
  const left=x|0,top=y|0,a=x-left,b=y-top,src=(left+W*top)*4
  for(let c=0;c<3;c++){
   const j=src+c
   out[c]=lerp(lerp(data[j],data[j+4],a),lerp(data[j+W*4],data[j+W*4+4],a),b)
  }
 }
 for(let j=0,i=0;j<height;j++)for(let n=0;n<width;n++,i+=4){
  tex(open,x0+(n+.5)*k-.5,y0+(j+.5)*k-.5,tmp)
  base[i]=tmp[0];base[i+1]=tmp[1];base[i+2]=tmp[2];base[i+3]=open[(Math.round(y0+(j+.5)*k-.5)*W+Math.round(x0+(n+.5)*k-.5))*4+3]
 }
 const tasks=eyes.map(e=>{
  const cols=[]
  for(let n=0;n<width;n++){
   const x=x0+(n+.5)*k-.5
   if(x<e.xmin||x>e.xmax)continue
   const o=e.top(x),l=max(o,e.low(x)),q=e.shut(x),r=e.roof(x)
   cols.push({x,n,o,l,q,r})
  }
  return {e,cols,first:max(0,Math.floor((e.ymin-y0)/k)),last:min(height,Math.ceil((e.ymax-y0)/k))}
 })
 function swingEye(task,p){
  const {e,cols,first,last}=task,g=gaze(e,p),f=(e.isR?p.right:p.left)??p.blink,sm=p.smile
  const irisActive=abs(p.x)+abs(p.y)+abs(p.pupil-1)+abs(p.light)>1e-6
  for(const col of cols){
   const {x,n,o,l,q,r}=col
   const {xo,xc,pos}=section(e,x,{...p,blink:f}),{u,d}=pos
   const st=e.shut(xc),cap=e.roof(xo),edge=ramp(e.xmin,e.xmin+3,x)*ramp(e.xmax,e.xmax-2,x)
   const shift=u-pos.of,edgeIn=ramp(0,2.4,Math.abs(shift)+f*14+sm*3)
   const opDepth=e.depth0(xo),dest=max(.2,opDepth*(1-f*.22))
   const upperMix=ramp(.27,.415,f),cap1=e.shutRoof(xc)
   const floor=e.isR?max(l+8,q+8,x<340?153:0):max(l+11,q+8,x>200?209:0)
   // Bind the original and closed lash texels to a common moving strip.
   for(let j=first;j<last;j++){
    const i=4*(j*width+n),y=y0+(j+.5)*k-.5
    let mask=edge
    if(y<u||f>.91&&d-u<1.6&&y<d){
     const dist=max(0,u-y),oy=pos.of-dist*opDepth/dest
     // Pin the tips independently of the lid edge as the lashes fan outward.
     const wingR=e.isR?ramp(390,432,xc):ramp(134,93,xc)
     const approx=(e.isR?lerp(58,41,ramp(422,469,xc)):lerp(6,23,ramp(44,100,xc)))
     const adjustment=wingR*ramp(6,23,dist)*(1-f)*(approx-st+pos.of)
     const cy=st-(dist-adjustment)/(1.31-.31*f)
     mask*=edgeIn
     if(mask<.001)continue
     const within=ramp(r-4,r+1,y)*ramp(floor,floor-7,y)
     tex(skin,x,y,tmp)
     for(let c=0;c<3;c++)tmp[c]=lerp(base[i+c],tmp[c],within)
     const take0=ramp(cap-1.6,cap+.7,oy)*ramp(e.xmin,e.xmin+4,xo)*ramp(e.xmax,e.xmax-4,xo)
     const central=e.isR?ramp(319,341,xo)*ramp(397,363,xo):ramp(109,127,xo)*ramp(183,160,xo)
     const closedCentral=e.isR?ramp(302,326,xc)*ramp(414,388,xc):ramp(96,116,xc)*ramp(211,191,xc)
     const inside=ramp(8,1,dist)
     const a0=tmp[0],a1=tmp[1],a2=tmp[2]
     if(take0>0&&upperMix<1){
      tex(open,xo,oy,tmp2)
      const tone=ramp(158,90,tmp2[0])
      const corner=e.isR?ramp(457,445,xo):ramp(37,54,xo)
      const opacity=take0*max(central*ramp(dest+22,dest+7,dist),max(ramp(dest+4,dest-1,dist)*tone,inside*corner))
      for(let c=0;c<3;c++)tmp[c]=lerp(tmp[c],tmp2[c],opacity)
     }
     if(upperMix>0){
      tex(closed,xc,cy,tmp2)
      const cut=(e.isR?ramp(300,303,xc)*ramp(470,468,xc):ramp(42,45,xc)*ramp(217,215,xc))
      const weight=cut*ramp(cap1-1,cap1+.6,cy)*max(closedCentral,ramp(172,88,tmp2[0]),inside)
      const k0=lerp(a0,tmp2[0],weight),k1=lerp(a1,tmp2[1],weight),k2=lerp(a2,tmp2[2],weight)
      const morph=lerp(ramp(.12,.48,upperMix),ramp(.44,.9,upperMix),ramp(-24,24,k0-tmp[0]))
      tmp[0]=lerp(tmp[0],k0,morph);tmp[1]=lerp(tmp[1],k1,morph);tmp[2]=lerp(tmp[2],k2,morph)
     }
    }else if(y>=d){
     const rise=l-d
     const lowerMix=ramp(0,3.8,abs(rise)+f*25+sm*2)
     mask*=lowerMix*ramp(floor,floor-6,y)*ramp(r-3,r+1,y)
     if(mask<.001)continue
     const dist=y-d
     const take=ramp(4,.3,dist)*(1-ramp(.16,.76,f))
     tex(skin,x,y,tmp)
     if(take>0){
      tex(open,xo,pos.lo+dist,tmp2)
      for(let c=0;c<3;c++)tmp[c]=lerp(tmp[c],tmp2[c],take)
     }
    }else{
     const corner=e.isR?ramp(427,439,x):ramp(119,100,x)
     if(corner>0&&f>0){
      const rel=(y-u)/max(.2,d-u)
      const shade=ramp(.97,.06,rel)
      const a=corner*ramp(.04,.5,f)
      image[i]=lerp(base[i],246-58*shade,a)
      image[i+1]=lerp(base[i+1],225-68*shade,a)
      image[i+2]=lerp(base[i+2],221-59*shade,a)
     }
     const lineAmount=ramp(0,0.12,f)*ramp(1,.79,f)*pos.fall*ramp(1.7,-.3,d-y)
     if(lineAmount>0){
      image[i]=lerp(image[i],162,lineAmount);image[i+1]=lerp(image[i+1],72,lineAmount);image[i+2]=lerp(image[i+2],58,lineAmount)
      if(!irisActive)continue
     }
     if(!irisActive)continue
     mask*=1-lineAmount
     if(!e.isR && x>186)mask*=ramp(e.irisR(y)+3.5,e.irisR(y)+.5,x)
     const ox=e.ox,oy=e.oy
     let sx=ox+(x-ox-g.dx)/g.sx+g.tilt*(y-oy)
     let sy=oy+(y-oy-g.dy)/g.sy
     const left=e.irisL(sy),right=e.irisR(sy)
     const origLeft=e.irisL(y),origRight=e.irisR(y)
     const rad=min(sx-left,right-sx,sy-(e.isR?62:118),(e.isR?165:219)-sy)
     const old=min(x-origLeft,origRight-x)
     if(rad<-2&&old<-6)continue
     const w=ramp(-1.25,1.3,rad)
     if(w>0){
      // A smooth radial map changes only the pupil, not the iris silhouette.
      const hx=sx-e.hx,hy=sy-e.hy
      const spec=ramp(1.7,1,Math.sqrt(hx*hx+hy*hy)/e.hr)
      const px=sx-e.px-(sy-e.py)*e.tilt,py=(sy-e.py)*.72
      const r2=(px*px+py*py)/(e.pr*e.pr)
      const dilation=(1/p.pupil-1)*ramp(4.5,.4,r2)*(1-spec)
      sx+=(sx-e.px)*dilation+(g.dx*.19-p.light*1.35)*spec
      sy+=(sy-e.py)*dilation+(g.dy*.15+p.light*.66)*spec
      const limit=e.top(sx)+.55,end=e.low(sx)-1.6
      const yt=clamp(sy,limit,end)
      tex(open,sx,yt,tmp)
      if(sy<limit||sy>end){
       const factor=max(.16,1-.80*ramp(0,7,abs(sy-yt))-.25*ramp(3,0,rad))
       for(let c=0;c<3;c++)tmp[c]*=factor
      }
      const light=(1+.09*p.light*spec)*(1-.22*ramp(9,0,y-u)*ramp(0,6,abs(g.dy)))
      for(let c=0;c<3;c++)tmp[c]*=light
     }
     if(w<1){
      // Sclera continues behind the moving iris with a cast upper-lid shadow.
      const shade=ramp(31,0,y-u)
      const oldWeight=ramp(-.8,-6,old)
      const keep=max(oldWeight,ramp(3,0,Math.abs(g.dx)+Math.abs(g.dy)))
      tmp[0]=lerp(lerp(255-53*shade,base[i],keep),tmp[0],w)
      tmp[1]=lerp(lerp(249-67*shade,base[i+1],keep),tmp[1],w)
      tmp[2]=lerp(lerp(247-56*shade,base[i+2],keep),tmp[2],w)
     }
     mask*=ramp(-.45,.65,y-u)*ramp(-.6,.68,d-y)*ramp(-.1,1.8,d-u)
    }
    for(let c=0;c<3;c++)image[i+c]=lerp(image[i+c],tmp[c],mask)
    if(!e.isR&&x>187&&x<220&&y>=u&&y<d){
     // The inner corner of this eye is nearly tangent to the iris in the
     // original pose. Continue the edge into skin as the iris rolls away.
     const z=clamp((y-u)/max(.001,d-u))
     const boundary=lerp(e.irisR(y)+1,201+10*Math.sin(z*2.7),ramp(.03,.6,f))
     const amount=max(ramp(0,4,abs(g.dx)+abs(g.dy)),ramp(0,.35,f))
     const mix=amount*ramp(boundary-1.7,boundary+1.9,x)
     if(mix>0){
      tex(skin,x,y,tmp)
      for(let c=0;c<3;c++)image[i+c]=lerp(image[i+c],tmp[c],mix)
     }
    }
   }
  }
 }
 function render(params=neutral){
  image.set(base)
  const p={...neutral,...params}
  for(const task of tasks)if(task.cols.length)swingEye(task,p)
  return image
 }
 return {width,height,render,base,draw:t=>render(sequence(t))}
}
