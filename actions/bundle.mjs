import {readFileSync,writeFileSync} from 'node:fs'
import {paths} from './render.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
function unit(file,api){
 const src=read(file).replace(/^import .*$/gm,'').replace(/^export /gm,'')
 return 'const {'+api+'}=(()=>{\n'+src+'\nreturn {'+api+'}})();\n'
}
const textures=Object.fromEntries(Object.entries(paths).map(([k,f])=>[k,readFileSync(f).toString('base64')]))
const js=unit('../eye/rig.mjs','makeRig')+unit('motion.mjs','clips,rest,motion,nap,napPose,walk,walkPose,walkTime')+
 unit('stride.mjs','stance,groundLayer')+
 unit('cloth.mjs','clothAt,coatUV,drawSkirt,hemAt')+
 unit('rig.mjs','cameras,makePlayer')+unit('apng.mjs','makeAnimation')+
 read('player.js').replace('/* IMAGE_DATA */',()=>JSON.stringify(textures))
new Function(js)
const page=read('stage.html').replace('/* INLINE */',()=>js)
writeFileSync(new URL('./index.html',import.meta.url),page)
console.log('index.html',Buffer.byteLength(page),'bytes')
