// Render the looping README animation. Run with node preview.mjs.
// The rig uses an 800 × 900 coordinate system. Width must be a multiple of 8.
import { writeFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'
import gif from 'gifenc'
import { svg, pose } from './rig.mjs'

const width = 400, height = width * 9 / 8
const fps = 20, duration = 5.2, count = Math.round(fps * duration)
const ramp = (t,a,b) => {
  const u = Math.max(0, Math.min(1, (t-a)/(b-a)))
  return .5 - .5*Math.cos(Math.PI*u)
}
const mix = (a,b,f) => {
  const out = {...a}
  for (const k in a) {
    if (Number.isFinite(a[k]) && Number.isFinite(b[k])) out[k] += f * (b[k] - a[k])
  }
  return out
}

function framePose(t) {
  const read = ramp(t,0.83,1.42) - ramp(t,3.04,3.68)
  const gaze = 0.48*ramp(t,0.05,0.75) - 0.98*ramp(t,0.83,1.29) +
    0.87*ramp(t,1.40,2.21) - 0.75*ramp(t,2.25,2.48) +
    0.64*ramp(t,2.55,3.07) - 0.63*ramp(t,3.12,3.62) + 0.37*ramp(t,3.92,4.78)
  const down = 0.75*(ramp(t,0.70,1.18) - ramp(t,2.98,3.41))
  const from = s => mix(pose(s,gaze,down,'idle'), pose(s,gaze,down,'read'), read)
  // Crossfade the rig parameters rather than blending two rendered pictures.
  const lead = 1, current = from(t+lead)
  const p = t<duration-lead ? current :
    mix(current,from(t+lead-duration),ramp(t,duration-lead,duration))
  const blink = c=>ramp(t,c-.09,c)-ramp(t,c+.03,c+.17)
  p.opennessL = p.opennessR = (1-0.18*read)*(1-blink(0.90)-blink(3.20))
  return p
}

const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('')
const sky = `<g stroke="none">
  <rect width="800" height="900" fill="#fcf7ed"/>
  <circle cx="400" cy="408" r="345" fill="#dae9ee"/>
  <g fill="none" stroke="#cab17e" stroke-width="1.7">
    ${[347,371,377].map(r=>`<circle cx="400" cy="408" r="${r}"/>`).join('')}
    ${repeat(144,i=>`<path transform="rotate(${i*2.5} 400 408)" d="M400 39v${i%6 ? 6 : 18}"/>`)}
    <path d="M0 302Q310 6 800 520 M0 498Q445 700 800 265" opacity=".65"/>
    <path d="M0 377L800 377 M400 0V900" stroke-dasharray="2 8"/>
  </g>
  <g fill="#b48752">
    ${[[65,111,12],[107,149,5],[717,146,17],[749,115,6],[24,233,6],[757,720,10],[57,783,8],[42,834,4],[742,792,4]].map(([x,y,r])=>
      `<path transform="translate(${x} ${y}) scale(${r/10})" d="M0 -14Q1 -1 10 0Q1 1 0 14Q-1 1 -10 0Q-1 -1 0 -14Z"/>`).join('')}
    <path d="M40 104a26 26 0 1 1 28 -43a29 29 0 0 0 -28 43Z"/>
    <g transform="translate(744 61)">
      <circle r="13"/>
      ${repeat(12,i=>`<path transform="rotate(${i*30})" d="M-1.6 -18L0 ${i%2 ? -25 : -35}L1.6 -18Z"/>`)}
    </g>
  </g>
</g>`

function raster(t) {
  const source = svg(framePose(t)).replace(/<svg\b[^>]*>/, tag=>tag+sky)
  const pixels = new Resvg(source,{font:{loadSystemFonts:false},fitTo:{mode:'width',value:2*width}}).render().pixels
  if (pixels.length !== width*height*16) throw Error('Unexpected image dimensions')
  // Average 2 × 2 pixels before choosing the palette index to keep fine lines calm.
  const buf = new Uint8Array(width*height*4), stride = width*8
  for (let y=0,d=0; y<height; y++) {
    for (let x=0,s=2*y*stride; x<width; x++,s+=8,d+=4) {
      for (let c=s;c<s+3;c++) {
        buf[d+c-s] = (pixels[c] + pixels[c+4] + pixels[c+stride] + pixels[c+stride+4] + 2) >> 2
      }
      buf[d+3]=255
    }
  }
  return buf
}

// A single global palette and a persistent RGB cache prevent color flicker.
const samples = new Uint8Array(8*width*height*4)
for(let i=0;i<8;i++) samples.set(raster(i*duration/8),4*width*height*i)
const palette = gif.quantize(samples,255)
const nearest = new Uint8Array(1<<24)
const previous = new Uint8Array(width*height), delta = new Uint8Array(width*height)
const stream = gif.GIFEncoder()
for (let i=0;i<count;i++) {
  const bytes = raster(i*duration/count)
  for (let j=0;j<delta.length;j++) {
    const r=bytes[4*j], g=bytes[4*j+1], b=bytes[4*j+2], key=(r<<16)|(g<<8)|b
    const color = nearest[key] ||= 1+gif.nearestColorIndex(palette,[r,g,b])
    // GIF disposal 1 retains the previous frame. Only changed pixels need ink.
    delta[j] = previous[j]===color ? 0 : color
    previous[j] = color
  }
  stream.writeFrame(delta,width,height,{
    palette:i===0 ? [[0,0,0],...palette] : undefined, transparent:i>0, transparentIndex:0,
    delay:10*(Math.round((i+1)*duration*100/count)-Math.round(i*duration*100/count)),
    dispose:1, repeat:0
  })
}
stream.finish()
writeFileSync(new URL('./preview.gif',import.meta.url),stream.bytesView())
console.log(`preview.gif  ${width} × ${height}  ${count} frames  ${duration}s  ${stream.bytesView().length} bytes`)
