// Xiao Yang, desktop edition. Drawing coordinates follow a 256-unit icon.
// Individual parts share the same world transform in the player and the PSD.
const ink='#553e43', line='#a67772', snow='#fffdf8', brass='#ffda91'
const fill=c=>c.startsWith('@')?'url(#'+c.slice(1)+')':c
const path=(d,c='none',s='none',w=2,o=1)=>'<path d="'+d+'" fill="'+fill(c)+'" stroke="'+fill(s)+'" stroke-width="'+w+'" opacity="'+o+'"/>'
const pen=(d,s=ink,w=2,o=1)=>path(d,'none',s,w,o)
const dot=(x,y,r,c,ry=r,o=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+ry+'" fill="'+fill(c)+'" opacity="'+o+'"/>'
const ring=(x,y,r,c,w=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="'+fill(c)+'" stroke-width="'+w+'"/>'
const tr=(a,b)=>'<g transform="'+a+'">'+b+'</g>'
const T=(x,y)=>'translate('+x+' '+y+') '
const R=(a,x,y)=>'rotate('+a+' '+x+' '+y+') '
const S=(a,b,x,y)=>T(x,y)+'scale('+a+' '+b+') '+T(-x,-y)
const star=(x,y,r,c=snow)=>tr(T(x,y)+'scale('+r/10+')',path('M0 -13 Q1 -2 9 0 Q1 1 0 13 Q-1 1 -9 0 Q-1 -1 0 -13',c))
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const gradient=(id,colors,type='v')=>{
  const k=type==='r'?'radialGradient':'linearGradient'
  const dir=type==='r'?'':type==='h'?'x2="100%" y2="0%"':type==='d'?'x2="83%" y2="100%"':'x2="0%" y2="100%"'
  return '<'+k+' id="'+id+'" '+dir+'>'+colors.split(' ').map((color,i,all)=>'<stop offset="'+i/(all.length-1)+'" stop-color="#'+color.slice(0,6)+'" stop-opacity="'+(color[6]==='0'?0:1)+'"/>').join('')+'</'+k+'>'
}
const defs='<defs>'+
 gradient('hair','c9adb2 fff8f0 fffcf4 f9e9e3 dfc6c5 c7a7ac f7e3dc','d')+
 gradient('light','fffbef ffffff fffaf5 f7e7e1 e9cdce')+
 gradient('silk','f9e3df fffdf4 ebcecc c39193 efcfc9 fff4de','h')+
 gradient('waves','b89a9d ecd2cb fff5e7 fceae2 d1b7b7 a9c3ac d3ffd7 89d5b6')+
 gradient('deep','95717e b09297 dab8b7 b89a9d 778989 7aa091')+
 gradient('shine','fff8dd0 ffffff fffbe20','h')+
 gradient('skin','ec95a1 ffc8b3 ffd9c9 ffeadd ffeadb ffd6c7')+
 gradient('hand','ffd0be ffe6d9 ffe8d6 f6a89b','d')+
 gradient('cheek','ff797c ff9792 ffa4900','r')+
 gradient('eye','271f2d 193338 186352 3ecf91 cbff96 f8fcc3')+
 gradient('gold','fffdcd e7a958 ffe9a6 fff4ac c28746 ffe3a0','d')+
 gradient('sea','fcfff3 7af5cc 11ae87 1e6d5f abffb5','d')+
 gradient('coat','162131 274449 22323e 182432 27414a 121e2c','h')+
 gradient('cape','445b5d 243b45 162432 101929 30444a','d')+
 gradient('cream','d3ab9f f4ddce fff8e3 fffdf4 ffe8cd c59e95','h')+
 gradient('ribbon','789687 255459 19363b 0b222d 38625a','d')+
 gradient('bow','efffd3 9be5b9 48ab93 257065 84c186','d')+
 gradient('case','43545b 28323e 111b2d','d')+
 gradient('glass','202735 374d52 192936','d')+'</defs>'
const layers=[]
let zone
function add(name,move,paint){layers.push({name,group:zone,move,paint})}
function pair(name,move,draw){
 for (const s of [-1,1]) add(name+(s<0?'_L':'_R'),p=>move(p,s),p=>tr(s<0?'translate(0 0)':'translate(256 0) scale(-1 1)',draw(p,s)))
}
const both=art=>art+tr('translate(256 0) scale(-1 1)',art)
// Rotate the ribs above the belt. Lengthening the bodice with the
// breath lifts the collar without stretching the face or the props.
const waist=p=>T(p.shift,.3*p.b-.66*p.joy)+R(-.26*p.roll,127,191)
const body=p=>waist(p)+R(p.roll,127,191)
const bodice=p=>body(p)+S(1-.006*p.b,1-.021*p.b,127,191)
const shoulder=(p,s)=>body(p)+T(0,p.b+s*p.bank)
const head=p=>body(p)+T(2.6*p.x,p.b+1.9*p.y+p.nod)+R(p.tilt-.3*p.roll,127,137)
const skirt=p=>waist(p)+R(.43*p.sweep,127,193)
const turn=p=>head(p)+T(3.1*p.x,1.6*p.y)
const face=p=>turn(p)+T(1.35*p.x,1.1*p.y)
const fringe=p=>head(p)+T(3.6*p.x,1.4*p.y)
const edge=(d,c='@hair',w=1.13,s=ink)=>path(d,c,s,w)
const strand=(d,w=.57,o=.85)=>pen(d,line,w,o)
const gleam=(d,w=.87,o=.93)=>pen(d,snow,w,o)
const trim=(d,w=.85)=>pen(d,'@gold',w)
const seam=(d,w=.6)=>pen(d,'#a57554',w)
const jewel=(x,y,r)=>tr(T(x,y)+'scale('+r/10+')',edge('M0 -15L10 -1 0 15 -10 -1Z','@sea',1.2,'#754239')+trim('M0 -15L10 -1 0 15 -10 -1Z',2)+path('M0 -11L-6 -1 0 5Z','#b6fffa')+path('M0 -11L6 -1 0 0Z',snow))
const spark=(x,y,r)=>tr(T(x,y)+'scale('+r/10+')',path('M0 -14Q1 -2 9 0Q1 2 0 14Q-1 2 -9 0Q-1 -2 0 -14','@gold')+dot(0,0,2,snow))
const wave=(d,inset,lit)=>edge(d,'@waves',1)+strand(inset)+gleam(lit,1.05)
zone='卷发'
add('Hair_Back',head,()=>edge('M126 15C74 14 42 79 63 121Q39 130 45 169C13 186 45 218 30 229Q55 238 76 212Q132 192 172 215Q222 243 234 209Q210 217 217 195C252 179 231 127 202 117Q222 45 162 25Z','@deep',1.45)+both(strand('M81 107C31 171 90 170 44 207M76 127C54 161 105 165 80 192',1)))
pair('Outer_Curl',(p,s)=>body(p)+T(2*p.x,p.b+1.1*p.y)+R(.82*p.sweep+s*.44*p.b,128,106),()=>wave('M68 90C57 115 24 98 27 124C31 144 64 122 42 148C27 161 -4 157 6 188C17 214 48 169 39 166Q29 166 32 177C37 165 39 180 25 187C2 193 8 173 28 168C62 164 83 126 47 127C27 128 35 109 57 113Q76 113 68 90Z','M55 108C36 105 23 125 43 130M60 131C69 153 15 163 11 171M9 191Q19 204 35 182','M29 122Q30 113 37 112M7 176Q4 185 11 190M43 149Q56 142 51 136'))
pair('Lower_Curl',(p,s)=>waist(p)+T(3*p.x+.2*p.roll,.6*p.b)+R(1.31*p.sweep-s*.76*p.b,122,158),()=>wave('M68 131C106 162 48 173 26 188C5 201 12 227 24 215C28 212 26 205 20 209Q26 196 33 205C44 224 7 232 7 209C8 171 69 178 63 149C50 150 56 160 60 158C52 165 44 153 51 143Q58 135 68 131Z','M63 140C96 168 17 166 11 211M17 220Q40 218 26 205','M14 197Q19 184 40 180M68 139Q81 149 64 162')+wave('M68 178C70 205 40 211 40 224C29 229 9 223 13 243Q16 250 26 249C15 245 18 235 28 235Q68 242 75 213Q84 194 68 178Z','M70 196Q66 226 27 230M28 233Q10 229 16 243','M16 235Q18 228 33 230'))
pair('Inner_Curl',(p,s)=>head(p)+R(.88*p.wind+.52*p.sweep+s*.52*p.b,128,106),()=>wave('M81 84Q70 110 64 114C90 141 35 143 41 166Q43 177 59 173Q43 167 57 157C101 179 52 193 56 211Q62 226 77 218Q59 217 76 204C109 185 88 164 77 152C97 142 105 101 81 84Z','M74 111Q83 133 65 144Q43 152 47 166M61 155Q97 171 67 196Q51 214 70 219','M44 163Q44 153 62 146M78 163Q85 175 78 187')+gleam('M51 137Q34 155 43 160M56 202Q45 221 66 224',.56))
add('Ribbon_Long',p=>head(p)+R(p.wind*.98+1.1*p.sweep,178,61),()=>edge('M171 54Q232 66 233 79L226 95Q215 77 196 81Q219 90 213 122L195 112L187 124Q190 94 166 70Z','@ribbon')+trim('M177 60Q209 65 233 80M177 66Q222 87 211 112L195 104L191 109')+path('M187 66Q213 72 224 85Q211 77 199 81','#8dc2ad','none',0,.45))

// The skirt, cape and boots keep independent pivots so the feet stay planted.
zone='裙装'
pair('Boot',(p,s)=>R(-s*Math.max(0,-s*p.shift)*.87,128+s*24,289),()=>edge('M96 241L119 244L119 271Q126 291 104 290C87 290 87 281 96 272Z','@coat',1.45)+edge('M94 259Q105 263 120 261L120 268Q106 273 94 267Z','@cream')+trim('M94 274Q104 269 119 275M92 283Q102 289 121 284',1.15)+jewel(106,270,2.4)+gleam('M95 281Q98 277 103 278',1.35))
add('Petticoat',p=>skirt(p)+R(.23*p.sweep,127,193),()=>edge('M82 201L166 201Q193 216 205 247Q204 256 191 254Q187 264 172 260Q166 269 155 263Q151 271 136 265Q127 273 115 266Q105 272 97 264Q87 269 81 260Q68 265 63 255Q52 260 47 249Z','@cream',1.35)+rep(15,i=>tr(R(i*7-49,127,172),strand('M124 248L123 261M128 249L129 260',.45))))
add('Skirt',skirt,()=>edge('M103 186L149 186Q189 208 198 244Q157 266 54 244Q68 215 103 186Z','@coat',1.3)+both(path('M114 201Q87 224 82 250L94 252Q95 226 114 201M123 203L113 254L121 255L124 231Z','#567073','none',0,.52)+trim('M74 248Q86 215 110 203M100 253Q105 220 119 204M120 255L125 209')+edge('M113 195Q83 217 68 251L50 247Q77 211 108 191Z','@cream',.93)+seam('M105 201Q76 217 60 248M92 207Q68 222 55 246')+pen('M96 205Q77 226 64 246','#629585',1.2)+trim('M72 244L120 251',1.5)+spark(87,237,4)+spark(93,228,1.8))+path('M127 213L140 255L121 255Z','@cream',ink,.85)+trim('M127 220L132 251'))
add('Neck',p=>body(p)+T(0,p.b),()=>edge('M111 118L111 148L146 147L143 115Z','@skin'))
add('Bodice',bodice,()=>edge('M110 135L92 145Q92 171 105 190L86 210L101 218L120 210L132 220L143 211L157 221L171 207L147 190L156 144L142 135Z','@coat')+edge('M108 143L144 141L139 188Q118 193 108 187L104 157Z','@cream',.87)+both(seam('M123 153L121 183M116 149L114 183')+trim('M107 197L96 208L104 213L117 204')+edge('M110 193L107 209L114 218L119 209L118 193Z','@cream',.67))+rep(3,i=>dot(126,165+i*7,1.62,'#794848')+dot(126,164.5+i*7,1.25,'@gold')))
add('Belt',waist,()=>edge('M102 182Q127 188 150 181L151 194Q124 202 103 193Z','#472d30')+trim('M103 184Q128 190 150 183M103 191Q127 199 151 192')+rep(7,i=>dot(107+i*6.25,189+2*Math.cos((i-3)*.65),1,'@gold'))+jewel(126,191,4.6))
pair('Cape',(p,s)=>shoulder(p,s)+R(.66*p.sweep-s*.77*p.b-.4*p.roll,128+s*21,141),()=>edge('M116 134Q62 129 58 166Q52 201 29 224L45 227L40 239Q88 234 109 187L110 161L123 143Z','@cape',1.42)+edge('M55 175Q46 203 25 227Q44 226 53 239Q61 231 75 228Q59 214 55 175Z','@coat',1.05)+path('M98 143Q69 145 59 171Q74 153 94 157L108 182L109 157Z','#517477','none',0,.63)+trim('M113 135Q77 137 66 155M106 161Q99 211 60 224L54 234Q41 224 28 225',1.75)+trim('M106 167Q101 218 55 237M37 219Q46 219 53 226L58 220L69 216',.75)+spark(51,214,3.8)+spark(59,206,1.85)+jewel(85,189,3.3))
pair('Collar',(p,s)=>shoulder(p,s)+R(-s*.45*p.bank,128,154),()=>edge('M127 150Q113 130 99 138Q84 134 81 153Q97 148 105 170L91 184L106 180Q119 171 127 150Z','@ribbon',1.03)+trim('M87 149Q105 150 106 164L104 173L99 180M106 177Q122 165 123 149',1.2)+pen('M94 143Q109 142 117 151','#a6c5a5',.84)+spark(103,166,4.2))
pair('Tie',(p,s)=>body(p)+T(0,p.b)+R(.8*p.wind+.47*p.swing,128,154),()=>edge('M126 152L116 147L112 155L121 157L113 176L119 174L121 179L128 158Z','@bow',.86)+trim('M115 153L125 155L117 173'))
add('Brooch',p=>body(p)+T(0,p.b)+R(p.swing*.64,128,154),()=>dot(128,154,5.75,'#603833')+ring(128,154,4.5,'@gold',1.43)+jewel(128,154,3.8)+star(126.9,151,1.3))

add('Embroidery',skirt,()=>both(pen('M46 220Q52 218 55 214Q53 220 58 220M47 221Q55 225 64 216M64 215Q60 216 61 212Q62 210 64 212Q66 215 61 217M86 218L81 220L83 213M100 222Q94 230 96 239M104 247Q106 236 111 229','#e9c48b',.5)+spark(108,241,1.9)+spark(68,221,1.53)+rep(5,i=>dot(83+i*3.1,243+i*.55,.57,'#fff0c1'))))
zone='脸部'
add('Face',turn,()=>edge('M70 85C65 44 94 27 129 28C177 26 192 61 176 98C173 115 152 134 125 137C111 138 88 132 78 117Q70 108 70 85Z','@skin',1.22,'#774340')+path('M73 105Q89 121 96 114Q86 96 94 70Q107 96 126 100Q119 93 118 84Q128 93 134 95L133 76Q150 84 164 82Q167 98 157 105Q174 103 177 81L170 46H90Z','#da7679','none',0,.23))
const features=p=>face(p)+R(-13,126,101)
pair('Blush',features,()=>dot(95,111,15.2,'@cheek',8.4,.74)+rep(4,i=>pen('M'+(88+i*3)+' 113l2.4 -4','#da7373',.57,.82))+dot(91,109,1.3,snow,.73,.85))
add('Nose',features,()=>pen('M125 110l-1.6 1.15','#c37569',.72)+dot(125.1,109.8,.85,snow,.5))
const mouth=p=>features(p)+T(-1,0)+R(-1.5*p.joy,126,118)+S(.95+.22*p.joy,.055+.945*p.mouth,126,119)
add('Mouth_Inside',mouth,()=>edge('M119 118Q126 122 135 117Q132 130 125 129Q120 127 119 118Z','#923c45',.68,'#803635'))
add('Tongue',mouth,()=>path('M121 124Q126 121 132 125Q126 132 121 124','#ff8b89')+pen('M125 125Q127 124 128 125','#ffc1b3',.7))
add('Smile',p=>features(p)+T(-1,0)+S(.95+.22*p.joy,1,126,119),p=>pen('M118 117.6Q123 '+(123-1.5*p.mouth)+' 131 119Q134 118 135 116','#813e39',1.02)+pen('M119 118Q124 '+(123+p.mouth*13)+' 134 118','#904740',.6,.64*(1-p.mouth))+pen('M124 '+(122+9*p.mouth)+'l3 -.2','#fff9ec',1,.88))
zone='眼睛'
const opened=(p,s)=>s<0?p.opennessL:p.opennessR
const eyeMove=(p,s)=>features(p)+T(-2,0)+S(1-.036*s*p.x,1,128+22*s,100)
// A moving cubic curve is shared by the lash line and each eye mask.
function lid(p,s){
 const o=opened(p,s)
 return 'M92 '+(104-9*o)+'C98 '+(98-10*o)+' 111 '+(98-10*o)+' 116 '+(104-5*o)
}
const white=(p,s)=>lid(p,s)+'Q116 '+(105+8*opened(p,s))+' 104 '+(105+6*opened(p,s))+'Q93 '+(105+6*opened(p,s))+' 92 '+(104-9*opened(p,s))+'Z'
function covered(id,p,s,art){
 const graphic=tr(T(-s*p.lookX*2.85,p.lookY*2.2),art)
 if(p.unmasked)return graphic
 if(opened(p,s)<.075)return ''
 const name=id+(s<0?'L':'R')
 return '<clipPath id="'+name+'">'+path(white(p,s),'#fff')+'</clipPath><g clip-path="url(#'+name+')">'+graphic+'</g>'
}
pair('Eye_White',eyeMove,(p,s)=>opened(p,s)<.075?'':path(white(p,s),'#fffaf5','#bf847c',.3))
pair('Iris',eyeMove,(p,s)=>covered('iris',p,s,dot(106,99.6,9.3,'#392731',11.9)+dot(106,99.6,8.52,'@eye',11.38)+path('M98 101Q106 108 114 101Q113 108 106 110Q100 109 98 101','#a8f983','none',0,.47)+rep(15,i=>tr(R(-74+i*10.4,106,100),pen('M106 106.6v'+(i%2?2:1.13),i%3?'#fff5b4':'#c7fc85',.36,.9)))+path('M97 99Q104 95 115 99V87H97Z','#182532','none',0,.6)+dot(99.6,101.4,1.55,'#56dea0',.85)+dot(112,101,1.5,'#66c293',.9)))
pair('Pupil',eyeMove,(p,s)=>covered('pupil',p,s,dot(106,99,4.14,'#174439',7.9)+dot(106,98.8,3.2,'#26202c',6.77)+path('M103 103Q106 106 109 103Q106 108 103 103','#32866a')+star(106,99.2,1.23,'#72bfb0')))
pair('Catchlight',eyeMove,(p,s)=>covered('glint',p,s,tr(T(106,99)+'scale('+(-s)+' 1)',dot(-4.4,-5.1,2.38,snow,2.51)+dot(-1.7,-6.8,.9,'#fff')+star(4.3,3.65,1.85,'#ffffe4')+dot(3,6,.68,'#fff')+dot(-4.8,4.7,.76,'#fff')+dot(5.2,-2.8,.82,'#d7f4ff'))))
pair('Lid',eyeMove,(p,s)=>tr(T(0,-3.3),pen(lid(p,s),'#984e54',.55,.85)))
pair('Lower_Lash',eyeMove,(p,s)=>opened(p,s)<.35?'':tr(T(0,8*(opened(p,s)-1)),path('M93 105Q96 110 104 111Q99 112 96 110L93 111L94 109L91 108L94 108Z','#7e4849')))
pair('Upper_Lash',eyeMove,(p,s)=>{
 const o=opened(p,s),y=104-9*o
 return path(lid(p,s)+'Q109 '+(97-6*o)+' 100 '+(101-8*o)+'Q94 '+(103-9*o)+' 93 '+(y+5)+'L91 '+(y+2)+'L87 '+(y+.7)+'L90 '+y+'Q86 '+(y-2)+' 85 '+(y-6)+'Q89 '+(y-2)+' 95 '+(y-3.1)+'Z','#3c2027')+
 tr(T(0,y),path('M91 -2Q89 -3 88 -7Q92 -3 96 -4Q94 -5 94 -9Q97 -5 102 -5L103 -3Q96 -3 92 0Z','#49232c'))+pen(lid(p,s),'#3b2028',1.17)
})
pair('Eyebrow',(p,s)=>eyeMove(p,s)+T(0,-p.joy*1.6+p.read*1.1)+R(-s*p.x*5,128+s*22,83),()=>path('M90 84Q99 76 112 83Q113 84 111 84Q100 79 90 84','#774548'))

zone='前发'
add('Crown',head,()=>edge('M59 96C44 69 84 30 104 24Q114 18 123 20Q143 8 166 22Q208 43 198 88Q199 111 172 125L168 86Q152 76 147 54Q106 43 86 82L78 114Q60 113 59 96Z')+path('M61 75Q74 37 119 23Q87 44 83 63Q79 94 61 95Z','@light')+path('M124 23Q141 12 158 24L136 28Z','@light')+strand('M72 71Q106 16 124 23Q147 16 163 25M122 22Q134 11 151 16')+gleam('M71 54Q94 29 109 26M125 19Q136 12 154 18',1.45))
add('Lock_Outer_L',p=>head(p)+R(.6*p.wind,111,26),()=>edge('M112 23Q91 26 58 51C36 66 44 87 69 71C44 86 55 107 61 110Q56 129 82 128Q67 132 66 143Q81 128 95 130Q67 106 88 71Q96 44 119 27', '@hair',1.05)+path('M107 27C82 37 57 66 54 68C66 65 93 47 107 27M65 85Q57 102 73 113Q65 99 84 68Z','@light')+strand('M77 55Q64 78 52 74Q40 61 75 43M61 108Q66 120 79 120M73 80Q50 96 65 106M62 114Q65 128 80 125')+gleam('M55 60Q77 38 86 36M61 89L66 82M63 115Q64 120 68 121',1.34)+strand('M88 37C47 50 36 83 57 82M62 79Q37 109 65 102',.82)+gleam('M85 35C39 52 39 88 62 78',.6))
add('Lock_Outer_R',p=>head(p)+R(.73*p.wind,165,48),()=>edge('M149 28Q200 30 203 89Q206 114 187 134Q175 141 182 151Q151 143 163 123L150 113Q188 80 149 28Z','@hair')+strand('M157 39Q211 65 187 117Q202 96 203 100M173 102Q181 126 165 136')+path('M200 86Q203 110 181 121Q196 102 200 86M171 126Q160 135 175 143Z','@light')+gleam('M198 85Q201 102 192 110'))
add('Lock_Cheek_L',p=>turn(p)+R(.83*p.wind,86,57),()=>edge('M98 41Q74 59 65 91C52 122 73 124 85 120C76 136 89 151 102 139Q86 146 92 128Q105 126 100 117Q81 111 89 85Q94 62 110 44','@hair',.97)+path('M77 65Q70 98 80 108L69 103Q70 123 94 123Q75 108 88 70Z','#fff7ef')+strand('M80 66Q57 99 72 112Q81 118 92 118Q91 120 82 121M80 86Q79 103 89 109M86 124Q77 142 96 143')+gleam('M67 100Q64 111 76 115M80 67Q74 77 73 85',1.4)+pen('M95 115Q104 121 90 120Q73 119 74 105',line,.45))
add('Lock_Cheek_R',p=>turn(p)+R(.83*p.wind,164,54),()=>edge('M146 39C178 62 182 101 153 111Q161 112 168 107C164 114 160 115 151 115Q155 119 160 119Q149 130 163 132Q155 130 169 121Q193 110 188 85Q184 58 146 39Z','@hair',1.04)+path('M162 51Q192 91 161 108Q178 104 181 93Q182 109 168 116Q196 104 183 75Z','@light')+strand('M171 68Q189 90 169 106Q183 94 182 85M169 112Q162 119 157 122M184 96Q184 105 170 113')+gleam('M180 94Q178 103 171 106M164 121Q161 122 160 125',1.1))
add('Bangs_Left',p=>fringe(p)+R(.76*p.wind,116,29),()=>edge('M122 26Q86 20 61 88L53 100Q75 100 93 58C89 75 96 91 109 95Q102 79 107 61Q113 46 122 26Z','@hair',.94)+path('M103 32Q84 39 67 86Q78 69 91 56L84 71Q96 62 103 32Z','@light')+strand('M110 27Q85 38 63 96M75 91Q78 87 85 69M98 60Q96 81 107 92M89 67Q90 90 82 98')+gleam('M73 72L82 57M83 51L85 47M77 74L81 66',1.55))
add('Bangs_Right',p=>fringe(p)+R(.52*p.wind,123,28),()=>edge('M117 36Q120 9 154 29Q174 38 174 85Q162 76 151 60Q145 80 129 89Q142 63 122 51','@hair',.94)+path('M125 32Q147 14 165 54Q150 37 139 40Q153 52 143 71Q141 53 125 43Z','@light')+strand('M121 35Q134 15 163 41M130 42Q143 49 137 74Q135 86 127 89M147 40Q161 70 170 76')+gleam('M136 30L142 30M140 47L143 55',1.65))
add('Bangs_Center',p=>fringe(p)+R(p.wind*.58,117,30),()=>edge('M122 33C105 12 75 72 120 102Q112 90 114 79Q122 89 135 86Q123 77 124 65Q132 80 149 78C127 62 137 41 122 33Z','@hair',.94)+path('M118 33Q94 44 103 73Q102 60 113 48Q103 67 123 82Q115 58 122 42Q128 63 141 72Q133 59 130 44Z','@light')+path('M105 62Q105 84 115 96L112 78Z','#d4afa9')+strand('M117 29Q85 51 115 96M117 45Q108 77 131 85M120 43Q122 68 141 75M109 51Q95 76 118 90M119 34Q129 38 130 51',.49)+gleam('M101 57Q103 46 110 42M110 53L115 45M119 48L120 55M101 71L103 77',1.4)+strand('M98 49Q84 80 121 101M104 69Q120 97 142 81',.43))
add('Wisps',p=>fringe(p)+R(.95*p.wind,108,31),()=>path('M71 64Q78 56 93 52Q74 71 71 64M110 48Q118 42 129 44Q122 48 110 48','@shine','none',0,.82)+gleam('M95 41Q85 55 81 64M108 38Q96 49 95 68M119 52Q119 70 134 76M62 96Q77 92 86 65',.56)+strand('M98 23Q115 18 122 35M84 33Q110 9 122 35M89 49Q77 70 78 89M112 30Q95 41 96 74',.5))
add('Ahoge',p=>fringe(p)+R(p.swing*1.63,117,30),()=>edge('M117 30Q91 14 111 4C123 -2 139 6 127 13Q131 6 120 7Q103 11 118 26Q127 17 136 29Q127 24 122 35','@hair',.98)+strand('M114 25Q96 8 121 4M117 29Q120 24 124 24')+gleam('M107 11Q110 4 120 4',1.5))

add('Hair_Loop',p=>fringe(p)+R(p.wind*.74,110,27),()=>edge('M99 28C65 44 40 77 57 75C18 75 84 32 99 28Z','@light',.68)+gleam('M50 71C40 64 72 43 84 36',.82)+strand('M65 70Q33 84 59 104M87 36Q75 40 63 50',.48))
zone='侧辫与发饰'
// Each plait segment inherits the deflection of every segment above it.
const braid=(p,n)=>head(p)+T(1.3*p.x,0)+rep(n+1,i=>R(.31*p.swing+.15*p.wind*(i+1),183+.5*i,101+10*i))
add('Braid_Tail',p=>braid(p,5),()=>wave('M185 153C217 161 210 184 197 188C185 192 172 179 185 173Q182 182 192 178Q199 170 184 160Z','M189 158Q211 175 196 186M192 162Q202 179 189 181','M195 161Q210 173 198 181')+strand('M205 167Q215 185 195 194'))
for(let i=4;i>=0;i--){
 const side=i%2?-1:1
 add('Plait_'+(i+1),p=>braid(p,i),()=>tr(T(182+1.6*i,99+11.7*i)+'scale('+side*(1-.054*i)+' '+(1-.034*i)+')',
   edge('M0 1Q-9 -3 -12 7Q-16 20 2 24C5 18 13 19 14 12Q16 3 10 -2Q5 -4 0 1Z','@silk',1.14)+
   edge('M-12 5C-10 10 -2 8 4 15Q9 20 6 24Q1 20 -7 19Q-15 17 -12 5Z','@hair',.9)+
   strand('M10 0Q10 10 -1 13M6 1Q-2 6 0 12M-11 9Q-7 14 2 17L6 22M-12 12Q-10 18 -6 18',.52)+gleam('M-10 9L-4 13M8 5L4 10',1.68)))
}
add('Braid_Tie',p=>braid(p,5),()=>edge('M189 158Q167 140 172 155L177 164L186 162L197 172L198 159L194 154Z','@ribbon')+trim('M174 151L178 161L187 159L196 168L197 163')+jewel(188,159,3.8))
const pin=p=>fringe(p)+R(p.wind*.32,177,49)
add('Bow_Loops',pin,()=>edge('M177 52C137 48 148 7 162 19L186 42C217 58 207 91 194 82Z','@ribbon')+trim('M152 36Q152 12 164 21L186 45M194 59L201 79'))
add('Rosette',pin,()=>tr(T(178,49)+R(11,0,0),rep(8,i=>tr(R(i*45,0,0),
 edge('M-10 2Q-22 -35 -1 -34Q17 -34 9 -3Z','@ribbon',1.06,'#513639')+trim('M-12 -26Q-11 -35 2 -33Q14 -32 11 -21',1.05)+path('M-10 -25Q-10 -32 3 -32Q-5 -31 -7 -23Z','#98c2a8')))+
 dot(0,0,26,'#1b2b35')+ring(0,0,25.1,'@gold',.98)+ring(0,0,22,'#6e9887',.56)+rep(12,i=>tr(R(i*30,0,0),dot(0,-23.3,.74,'@gold')))))
add('Star_Gem',p=>pin(p)+R(9+p.swing*.52,178,49),()=>tr(T(178,49),rep(4,i=>tr(R(90*i,0,0),path('M0 -22Q2 -6 12 -12Q6 -2 22 0L2 2Z','#fff2c7','#c68e56',.69)))+
 edge('M0 -20Q2 -3 19 0Q2 3 0 20Q-2 3 -19 0Q-2 -3 0 -20Z','@sea',1.53,'#fffada')+
 path('M0 -16L-4 -4L0 0L-14 0L-5 -4Z','#e7fff0')+star(0,0,6.1)+dot(7,6,.86,snow)+star(-8,7,2.4)))

zone='笔记本电脑'
// The hand and base share a rigid transform. Tilt the lid around the
// actual hinge line, so the two ends stay attached throughout the lift.
const laptop=p=>shoulder(p,-1)+T(9*p.reach+1.7*p.joy+p.grip,-11.2*p.reach+.57*p.b+1.5*p.joy)+R(3.2*p.reach+.55*p.swing-.49*p.roll,63,185)
const panel=p=>laptop(p)+T(22,179)+R(12.265,0,0)+
 'skewX('+(-7.3*p.reach)+') scale(1 '+(1-.16*p.reach)+') '+R(-12.265,0,0)+T(-22,-179)
add('Sleeve_L',p=>shoulder(p,-1)+T(3.9*p.reach,.6*p.b-4*p.reach)+R(5.5*p.reach+.37*p.sweep,91,161),()=>edge('M73 160Q102 146 99 180Q97 205 68 222L49 195Z','@cape',1.26)+trim('M91 166L95 184L76 208'))
add('Keyboard',laptop,()=>edge('M12 171L60 169L93 181Q102 184 97 188L64 193L22 180Z','@case',1.4)+edge('M15 171L61 167L98 181L62 188Z','#34444e',.82)+rep(4,j=>rep(9,i=>tr(T(42+i*3.86+j*4.8,170+i*1.21+j*1.05),path('M0 0L3 1L0 1.5L-3 .5Z',i===4?'#c29762':'#6d8584'))))+trim('M60 188L97 182M89 187L94 186'))
add('Laptop',panel,()=>edge('M11 132Q10 128 15 129L54 136Q58 137 59 141L68 185Q68 190 62 189L22 179Z','@case',1.36)+edge('M14 132L55 139L65 186L24 176Z','@glass',.69,'#e6be87')+path('M14 132L55 139L24 166Z','#91a79b','none',0,.1)+trim('M15 133L54 140L56 145M61 177L63 184L52 181',.54)+rep(2,i=>tr(T(19+i*37,137+i*41),spark(0,0,1.66))))
add('Code',panel,p=>pen('M32 152L26 156L34 162M45 154L51 160L46 164M41 151L36 165','#fffae5',1.81)+pen('M49 172l6 1','#94ffcf',1.48,.33+.67*p.led))
add('Palm_L',laptop,()=>edge('M36 176Q34 177 35 181Q36 190 48 195L52 202L62 194L54 187L51 180Q48 177 47 181Q45 173 42 178Q39 172 38 178Z','@hand',1.06)+pen('M38 177Q40 185 44 187M42 178Q44 184 47 185M47 181L50 185','#be7466',.72)+gleam('M40 178L41 181M45 179L46 181',.67))
add('Cuff_L',p=>laptop(p)+R(.95*p.sweep-.56*p.swing,56,197),()=>edge('M43 198L57 186L65 190L68 196L62 209L50 205Z','@cream')+edge('M39 201Q46 194 59 190Q68 204 82 204Q59 226 53 246L40 239Q44 224 39 201Z','@cream',1.14)+seam('M41 207Q53 203 59 194M45 238Q54 207 68 202M51 239L64 217')+pen('M49 230Q54 208 63 203Q54 199 55 206L61 206M54 213Q53 207 49 210Q49 214 54 213','#4b826c',.97)+trim('M44 237L52 242L59 228',1.25)+jewel(56,198,2.2))
zone='手势'
// The fingertip follows the jaw, relaxing down the cheek while reading.
// The separate shoulder pivot keeps the elbow safely under the cuff.
const gesture=p=>turn(p)+T(.86*p.x+2.6*p.reach,.74*p.y+2*p.joy+8*p.reach)+R(-p.wind*.5-7*p.reach+2.2*p.joy,147,123)
add('Sleeve_R',p=>shoulder(p,1)+T(.78*p.x,3*p.reach)+R(.83*p.tilt-5*p.reach,161,154),()=>edge('M147 169Q152 140 169 152Q185 162 178 191L173 208Q158 202 149 185Z','@cape',1.19)+trim('M165 159Q181 173 174 194',1.3))
add('Point',gesture,()=>edge('M151 158L149 148Q139 145 142 140Q139 137 142 135Q140 132 145 131L148 132L145 124Q145 116 149 120Q154 126 155 132Q161 135 160 148L165 156L156 162Z','@hand',1.08)+pen('M144 131Q150 128 151 134Q147 133 142 135M142 140Q146 137 151 138Q153 135 151 134M151 138Q154 142 146 143M152 128L155 133','#ad635e',.68)+gleam('M147 121L149 125M145 136L148 135',.87))
add('Cuff_R',p=>gesture(p)+R(.83*p.sweep-.64*p.tilt,156,154),()=>edge('M146 155L148 151L151 152L151 155L156 153L159 149L162 150L164 145L168 150L167 157L153 167Z','@cream',.93)+edge('M145 159Q160 156 165 150Q174 157 174 175Q181 193 167 215L157 222Q156 198 148 190Q141 175 145 159Z','@cream',1.21)+seam('M146 162Q160 162 166 154Q172 162 170 172M157 218Q163 201 159 190M166 168Q163 180 170 192L163 213M151 166L153 184')+pen('M163 203C167 192 155 184 160 175Q165 167 162 161M160 180Q154 181 155 176Q157 174 160 180M161 185Q168 176 166 184Q164 187 161 185M162 192Q157 187 156 192Q157 195 162 192','#619275',.93)+jewel(159,164,2.65)+trim('M150 166Q167 157 168 160M160 216Q176 202 173 189'))

// Angles are in degrees. Keep every channel numeric for motion blending.
export function pose(t=0,x=0,y=0,mode='idle'){
 const still=mode==='still', read=+(mode==='read'), wink=+(mode==='wink'), joy=+(mode==='smile')+.6*wink
 const pulse=(rate,offset=0)=>still?0:Math.sin(t*rate+offset)
 const blip=(start,dur)=>Math.max(0,1-Math.abs(t%6.8-start)/dur)
 const shut=still?0:Math.min(1,1.34*Math.max(blip(2.35,.17),blip(5.42,.155),blip(5.73,.14)))
 const openness=Math.min(1-shut,1-.21*read)
 const speech=+(mode==='talk')
 const aim=x*(1-read)*.85+.08*pulse(1.13)-.71*read
 const roll=2.35*aim+1.27*pulse(1.58,-.38)-2.2*read+2.25*wink+.67*speech*pulse(5)
 const tilt=2.55*x*(1-read)+pulse(1.25)+wink*4.6-read*5.7
 const flow=roll+tilt
 return {x:aim,y:y*(1-read)*.64+read*.84+.06*pulse(1.61),
  b:1.97*pulse(1.87)+.46*pulse(3.74,-.8)-1.26*joy+.68*read,
  shift:1.3*aim+1.45*pulse(1.58,-.74)+1.62*wink,roll,tilt,
  bank:1.32*read-1.11*joy+.59*pulse(1.87,-.67),
  reach:read,grip:-1.6*aim+1.04*pulse(1.87,-.93),
  nod:.77*pulse(1.87,-.55)+1.7*read-.82*joy+speech*.78*pulse(5.5,-.4),
  wind:1.27*pulse(1.72)+.65*pulse(2.25,.4)-.21*flow,
  swing:2.8*pulse(2.2,-.8)-.48*flow,sweep:2.3*pulse(1.58,-1.34)-.36*flow,
  lookX:x*(1-read)+read*(-1+.45*pulse(3.21)),lookY:y*(1-read)+read*1.15,read,joy,
  led:.5+.5*pulse(5.4),opennessL:mode==='smile'||wink?0:openness,opennessR:mode==='smile'?0:openness,
  mouth:mode==='talk'?.06+.89*Math.abs(pulse(8)*.72+pulse(13)*.28):.05+.81*joy-.04*read}
}
// Delayed joints have their own time constants. For the live stage
// use the previous frame at any refresh rate. Preview loops can instead
// sample the same filter for a full cycle before exporting.
export function follow(p,target,seconds){
 const fast=1-Math.exp(-11*seconds)
 for(const key in p){
  const instant=key.startsWith('openness')&&target[key]<.95&&!target.joy&&!target.read
  const rate=key==='sweep'?4.7:key==='swing'?5.7:key==='wind'?7.3:
    key==='reach'?6.6:key==='grip'?5.9:key==='shift'?7:key==='roll'?8.1:0
  const ease=instant?1:rate?1-Math.exp(-rate*seconds):fast
  p[key]+=(target[key]-p[key])*ease
  if(Math.abs(p[key]-target[key])<.0001)p[key]=target[key]
 }
 return p
}
export const parts=layers.map(({name,group})=>({name,group}))
export function frame(p,only){
 return layers.filter(l=>!only||l.name===only||l.group===only).map(l=>({id:l.name,transform:T(35.2,32)+'scale(2.85) '+l.move(p),content:l.paint(p)}))
}
export function svg(p,only){
 return '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="900" viewBox="0 0 800 900" stroke-linecap="round" stroke-linejoin="round">'+defs+frame(p,only).map(l=>'<g id="'+l.id+'" transform="'+l.transform+'">'+l.content+'</g>').join('')+'</svg>'
}
