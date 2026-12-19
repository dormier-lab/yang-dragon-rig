// A shared palette keeps the colors steady throughout the animation.
// Alpha stays independent so thin hair and soft shadows survive quantization.
export function makePalette(frames){
 const bins=new Map()
 for(const data of frames)for(let k=0;k<data.length;k+=4){
  const r=data[k],g=data[k+1],b=data[k+2],a=data[k+3]
  if(a<10)continue
  const key=(r>>3)*1024+(g>>3)*32+(b>>3)
  if(!bins.has(key))bins.set(key,[0,0,0,0])
  const p=bins.get(key)
  p[0]+=r*a;p[1]+=g*a;p[2]+=b*a;p[3]+=a
 }
 function splitScore(points){
  const mean=[0,0,0],varSum=[0,0,0]
  let total=0
  for(const p of points){
   total+=p[3]
   for(let c=0;c<3;c++){mean[c]+=p[c]*p[3];varSum[c]+=p[c]*p[c]*p[3]}
  }
  for(let c=0;c<3;c++){mean[c]/=total;varSum[c]=(varSum[c]-total*mean[c]**2)*[3,5,2][c]}
  const score=points.length<2?-1:Math.max(...varSum)
  return {points,mean,score,axis:varSum.indexOf(score)}
 }
 const samples=Array.from(bins.values(),p=>[p[0]/p[3],p[1]/p[3],p[2]/p[3],p[3]**.82])
 const groups=[splitScore(samples)]
 for(let i=1;i<256;i++){
  groups.sort((a,b)=>a.score-b.score)
  const {points,mean,axis}=groups.pop()
  const l=[],r=[]
  for(const p of points)(p[axis]<mean[axis]?l:r).push(p)
  if(!l.length||!r.length)throw Error('Insufficient colors')
  groups.push(splitScore(l),splitScore(r))
 }
 const palette=groups.map(g=>g.mean.map(Math.round))
 function find(r,g,b){
  let best=Infinity,index=0
  for(let j=0;j<palette.length;j++){
   const p=palette[j],dr=p[0]-r,dg=p[1]-g,db=p[2]-b
   const err=3*dr*dr+5*dg*dg+2*db*db
   if(err<best){best=err;index=j}
  }
  return index
 }
 for(let i=0;i<4;i++){
  const sums=palette.map(()=>[0,0,0,0])
  for(const p of samples){
   const sum=sums[find(p[0],p[1],p[2])]
   for(let c=0;c<3;c++)sum[c]+=p[c]*p[3]
   sum[3]+=p[3]
  }
  sums.forEach((s,j)=>{if(s[3])for(let c=0;c<3;c++)palette[j][c]=Math.round(s[c]/s[3])})
 }
 // Most frequent colors get short codes in the fixed deflate alphabet.
 palette.reverse()
 const cache=new Uint16Array(1<<18)
 const encode=data=>{
  const n=data.length/4,out=new Uint8Array(2*n)
  for(let j=0,k=0;j<n;j++,k+=4){
   const a=data[k+3]
   if(a<7)continue
   const r=data[k],g=data[k+1],b=data[k+2]
   const key=(r>>2)*4096+(g>>2)*64+(b>>2)
   if(cache[key]===0)cache[key]=1+find((r&252)+2,(g&252)+2,(b&252)+2)
   out[j]=cache[key]-1;out[j+n]=a
  }
  return out
 }
 return {colors:Uint8Array.from(palette.flat()),encode}
}
