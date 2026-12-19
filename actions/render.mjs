import {loadPNG} from '../eye/io.mjs'
import {makePlayer,cameras} from './rig.mjs'
export const assets={figure:'figure',voice:'voice',quiet:'soft',palm:'palm',sleeve:'sleeve',point:'point',legs:'footwork',pleats:'pleats',curls:'undercoat',swing:'swing',upper:'upper',hinge:'hinge',profile:'profile',turn:'turn',beneath:'beneath',resting:'resting',slumber:'slumber',open:'../../eye/textures/open',closed:'../../eye/textures/closed',skin:'../../eye/textures/base'}
export const paths=Object.fromEntries(Object.entries(assets).map(([id,path])=>[id,new URL('textures/'+path+'.png',import.meta.url)]))
export const loadArt=()=>Object.fromEntries(Object.entries(paths).map(([id,path])=>[id,loadPNG(path)]))
export const createRenderer=(width,camera='stage')=>makePlayer(loadArt(),width,cameras[camera])
