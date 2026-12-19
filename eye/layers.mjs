import {fileURLToPath} from 'node:url'
import {writeEyePSD} from './psd.mjs'
import {textures} from './render.mjs'
import {W,H,eyes} from './rig.mjs'
const [original,closed,skin]=textures()
const layers=[]
const layer=(name,hidden=false)=>{
 const rgba=new Uint8ClampedArray(W*H*4)
 layers.push({name,rgba,hidden})
 return rgba
}
function copy(dst,src,i){
 dst[i]=src[i];dst[i+1]=src[i+1];dst[i+2]=src[i+2];dst[i+3]=255
}
const base=layer('Skin')
const kinds=['White','Iris','Pupil','Glint','Upper_Lash','Crease','Lower_Lid']
const channels=eyes.map(e=>Object.fromEntries(kinds.map(k=>[k,layer(k+'_'+e.name)])))
// Preserve the painted pixels at native resolution. The skin plate and hidden
// lash endpoints expose the missing area; final deformations live in rig.mjs.
const shut=eyes.map(e=>layer('Closed_'+e.name,true))
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 const i=4*(y*W+x),idx=x<256?0:1,e=eyes[idx],a=channels[idx]
 const outside=x<e.xmin||x>e.xmax||y<e.ymin||y>e.ymax
 const top=e.top(x),low=Math.max(top,e.low(x)),roof=e.roof(x)
 const floor=Math.max(low+6,e.shut(x)+7,!e.isR&&x>198?207:e.isR&&x<337?149:0)
 if(outside||y<roof-2||y>floor){copy(base,original,i);continue}
 copy(base,skin,i)
 const q=(x-e.px-(y-e.py)*e.tilt)/e.pr,r=(y-e.py)*.72/e.pr
 const glint=((x-e.hx)**2+(y-e.hy)**2)<e.hr**2
 const inIris=x>=e.irisL(y)-1&&x<=e.irisR(y)+1
 const kind=y<top?(y<top-e.depth0(x)-1?'Crease':'Upper_Lash'):
  y>=low?'Lower_Lid':!inIris?'White':glint?'Glint':q*q+r*r<1.17?'Pupil':'Iris'
 copy(a[kind],original,i)
 copy(shut[idx],closed,i)
}
for(let i=0;i<original.length;i+=4){
 let top=base
 for(const layer of layers)if(!layer.hidden&&layer.rgba[i+3])top=layer.rgba
 for(let c=0;c<3;c++)if(top[i+c]!==original[i+c])throw Error('Color mismatch at '+i)
}
for(const {name,rgba} of layers)if(!rgba.includes(255))throw Error('Empty '+name)
console.log(writeEyePSD(fileURLToPath(new URL('./Yang-Eyes.psd',import.meta.url)),W,H,layers))
