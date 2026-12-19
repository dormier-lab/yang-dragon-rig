// Spare eye layers for rigging. Keep full canvas coordinates for replacement.
import {mkdirSync,writeFileSync} from 'node:fs'
import {Resvg} from '@resvg/resvg-js'
import {pose,parts,svg} from './rig.mjs'
const folder=new URL('./eyes/',import.meta.url)
mkdirSync(folder,{recursive:true})
const p={...pose(0,0,0,'still'),unmasked:true}
for(const {name} of parts.filter(l=>/^(Iris|Pupil|Catchlight)_/.test(l.name))){
  const paint=new Resvg(svg(p,name),{font:{loadSystemFonts:false},fitTo:{mode:'width',value:1600}}).render()
  writeFileSync(new URL(name+'.png',folder),paint.asPng())
}
