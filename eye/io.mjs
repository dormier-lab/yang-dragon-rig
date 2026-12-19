import {readFileSync,writeFileSync} from 'node:fs'
import {deflateSync,inflateSync,crc32} from 'node:zlib'
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(tag,data){
 const b=Buffer.concat([Buffer.from(tag),data])
 return Buffer.concat([u32(data.length),b,u32(crc32(b))])
}
export function png(width,height,rgba){
 const rows=Buffer.alloc((width*4+1)*height)
 for(let y=0;y<height;y++)rows.set(rgba.subarray(y*width*4,(y+1)*width*4),1+y*(width*4+1))
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([u32(width),u32(height),Buffer.from([8,6,0,0,0])])),chunk('IDAT',deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))])
}
export function loadPNG(file){
 const bytes=readFileSync(file),width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20)
 if(bytes[24]!==8||bytes[25]!==6||bytes[28]!==0)throw Error('Use an un-interlaced RGBA8 png')
 const idat=[]
 for(let i=8;i<bytes.length;){const n=bytes.readUInt32BE(i);if(bytes.toString('ascii',i+4,i+8)==='IDAT')idat.push(bytes.subarray(i+8,i+8+n));i+=12+n}
 const scan=inflateSync(Buffer.concat(idat)),stride=4*width,data=new Uint8Array(stride*height)
 for(let y=0,t=0,k=0;y<height;y++){
  const mode=scan[t++]
  for(let x=0;x<stride;x++,k++){
   const a=x<4?0:data[k-4],b=y?data[k-stride]:0,c=y&&x>=4?data[k-stride-4]:0
   const pa=Math.abs(b-c),pb=Math.abs(a-c),pc=Math.abs(a+b-2*c)
   const pred=mode===0?0:mode===1?a:mode===2?b:mode===3?(a+b)>>1:pa<=pb&&pa<=pc?a:pb<=pc?b:c
   data[k]=scan[t++]+pred
  }
 }
 return {width,height,data}
}
export const save=(file,w,h,pixels)=>writeFileSync(file,png(w,h,pixels))
