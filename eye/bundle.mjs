import {readFileSync,writeFileSync} from 'node:fs'
import {textures} from './render.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const rgba=textures().map(d=>Buffer.from(d).toString('base64'))
const out=read('stage.html')
 .replace('/* RIG */',()=>read('rig.mjs').replace(/^export /gm,''))
 .replace('/* UI */',()=>read('player.js').replace('/* PLANES */',()=>JSON.stringify(rgba)))
writeFileSync(new URL('./index.html',import.meta.url),out)
