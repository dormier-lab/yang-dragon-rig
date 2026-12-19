// Extra unmasked eye textures, all registered to the PSD's full-size canvas.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {Resvg} from '@resvg/resvg-js'
import {pose,parts,svg} from './rig.mjs'

const folder=new URL('./eyes/',import.meta.url)
const p={...pose(0,0,0,'still'),unmasked:true}
const names=['Iris','Pupil','Catchlight'].flatMap(k=>[k+'_L',k+'_R'])
const images=names.map(name=>{
  assert(parts.some(part=>part.name===name),'Missing eye part '+name)
  const paint=new Resvg(svg(p,name),{
    font:{loadSystemFonts:false},fitTo:{mode:'width',value:1600}
  }).render()
  assert.equal(paint.width,1600)
  assert.equal(paint.height,1800)
  assert(paint.pixels.some((value,idx)=>idx%4===3 && value>0),'Empty texture '+name)
  return paint.asPng()
})
mkdirSync(folder,{recursive:true})
images.forEach((image,i)=>writeFileSync(new URL(names[i]+'.png',folder),image))
console.log('Exported six full-canvas eye textures at 1600 x 1800.')
