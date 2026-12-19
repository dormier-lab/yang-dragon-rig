import {loadPNG} from './io.mjs'
import {makeRig, W, H} from './rig.mjs'
export function textures(){
 return ['open','closed','base'].map(name=>{
  const {width,height,data}=loadPNG(new URL('./textures/'+name+'.png',import.meta.url))
  if(width!==W||height!==H)throw Error('Incorrect texture size: '+name)
  return data
 })
}
export async function createRenderer(width=W){
 return makeRig(...textures(),width)
}
