// RGBA APNG, with transparent pixels fully replaced between frames.
const word=v=>new Uint8Array([v>>>24,v>>>16,v>>>8,v])
const pair=v=>new Uint8Array([v>>>8,v])
const bytes=(...parts)=>{
 const result=new Uint8Array(parts.reduce((n,a)=>n+a.length,0))
 let k=0
 for(const part of parts){result.set(part,k);k+=part.length}
 return result
}
const table=Uint32Array.from({length:256},(_,c)=>{
 for(let j=0;j<8;j++)c=c&1?(c>>>1)^0xedb88320:c>>>1
 return c>>>0
})
function chunk(name,data){
 const type=new TextEncoder().encode(name)
 let crc=0xffffffff
 for(const values of [type,data])for(let i=0;i<values.length;i++)crc=(crc>>>8)^table[(crc^values[i])&255]
 return bytes(word(data.length),type,data,word((crc^0xffffffff)>>>0))
}
export async function makeAnimation(size,duration,getFrame,progress=()=>{}){
 const n=Math.round(duration*16),at=i=>Math.round(duration*1000*i/n)
 const parts=[new Uint8Array([137,80,78,71,13,10,26,10]),
  chunk('IHDR',bytes(word(size),word(size),[8,6,0,0,0])),chunk('acTL',bytes(word(n),word(0)))]
 const stride=size*4,row=new Uint8Array(size*(stride+1))
 let seq=0
 for(let j=0;j<n;j++){
  const image=getFrame(duration*j/n)
  for(let y=0;y<size;y++){
   const k=y*(stride+1),s=y*stride
   row[k]=1
   for(let i=0;i<stride;i++)row[k+1+i]=image[s+i]-(i<4?0:image[s+i-4])
  }
  const output=new Blob([row]).stream().pipeThrough(new CompressionStream('deflate'))
  const frame=new Uint8Array(await new Response(output).arrayBuffer())
  parts.push(chunk('fcTL',bytes(word(seq++),word(size),word(size),word(0),word(0),pair(at(j+1)-at(j)),pair(1000),[0,0])))
  parts.push(j===0?chunk('IDAT',frame):chunk('fdAT',bytes(word(seq++),frame)))
  progress((j+1)/n)
 }
 parts.push(chunk('IEND',new Uint8Array(0)))
 return new Blob(parts,{type:'image/apng'})
}
