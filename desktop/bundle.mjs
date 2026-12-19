import {readFileSync, writeFileSync} from 'node:fs'
const src=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const result=src('stage.html')
  .replace('/* INLINE_RIG */',()=>src('rig.mjs').replace(/^export /gm,''))
  .replace('/* INLINE_PLAYER */',()=>src('player.js'))
writeFileSync(new URL('index.html',import.meta.url),result)
