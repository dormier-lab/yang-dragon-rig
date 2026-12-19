// Yang of the star atlas. Units are in the 800 x 900 artboard.
// Each part is a complete paint operation, in back-to-front order.
const ink='#403559', line='#756897', snow='#fcfcff', brass='#ffda8b'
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
  gradient('silver','d7daf9 ffffff f6faff e0e1fc bfbcf1')+
  gradient('silk','d6cff7 ffffff eceeff f3faff a9adf0 978cdb','d')+
  gradient('underside','7973ba aaa2e3 b7c7fc 8e8bd1 5d609f')+
  gradient('glaze','5b428e 7d66bc bda4ff 8cd8e9','d')+
  gradient('horn','30274e 4b3981 9072bd dcc7ff','d')+
  gradient('skin','f5b2b6 ffe1d5 fff1e3 fff2e7 ffddce')+
  gradient('cheek','ff7c91 ffa399 ffafa400','r')+
  gradient('eye','231d4c 432d86 9161da e6a1ff ffe0b0')+
  gradient('gold','fff7bd e9a854 fff1ae c3804b ffe5a9','d')+
  gradient('sea','c5fff9 51dacc 268797 365687','d')+
  gradient('night','201d42 484484 2e3569 171836','d')+
  gradient('velvet','62508e 3d336d 24234c 393165')+
  gradient('book','236777 194659 163149','d')+
  gradient('paper','fff5cc fffff2 e4bf84')+
  gradient('ribbon','52dbc8 2e93a3 154964 337b8d','h')+
  gradient('halo','fff8a4 ffd581 ffd0810','r')+'</defs>'
const layers=[]
let zone
function add(name,move,paint){layers.push({name,group:zone,move,paint})}
function pair(name,move,draw){
  for(const s of [-1,1]) add(name+(s<0?'_L':'_R'),p=>move(p,s),p=>tr(s<0?'translate(0 0)':'translate(800 0) scale(-1 1)',draw(p,s)))
}
const both=art=>art+tr('translate(800 0) scale(-1 1)',art)
const body=p=>T(2*p.x,p.b)
const head=p=>body(p)+T(12*p.x,8*p.y)+R(p.tilt,400,523)
const turn=p=>head(p)+T(13*p.x,6*p.y)
const face=p=>turn(p)+T(5*p.x,5*p.y)
const breeze=(p,s)=>p.wind+s*.6*p.b
const gem=(x,y,r)=>tr(T(x,y)+'scale('+r/10+')',path('M0 -16L10 -1 0 16 -10 -1Z','@sea','#734957',2.8)+path('M0 -16L10 -1 0 16 -10 -1Z','none','@gold',1.8)+path('M0 -12L-7 -1 0 6Z','#b6fffa')+path('M0 -12L6 -1 0 0Z',snow))
const compass=(x,y,r)=>tr(T(x,y)+'scale('+r/32+')',dot(0,0,31,ink)+ring(0,0,30,'@gold',3)+ring(0,0,23,brass,1)+rep(8,i=>tr(R(i*45,0,0),path(i%2?'M-4 -9L0 -25 4 -9 0 0Z':'M-6 -9L0 -38 6 -9 0 0Z','@gold',ink,1)+path(i%2?'M0 -25L4 -9 0 0Z':'M0 -38L6 -9 0 0Z','#bd764e')))+dot(0,0,9,'@sea')+ring(0,0,9,brass,2)+star(-3,-3,4))
// Wings, with a folded membrane
zone='龙翼'
pair('Wing',(p,s)=>body(p)+R(-s*p.flap,400+168*s,671)+T(s*5,-34),()=>path('M266 696C172 662 165 508 55 486Q87 524 65 598Q41 685 83 743Q135 693 173 779Q214 730 262 775Z','@night',ink,4)+path('M84 538Q110 569 88 633Q72 683 86 722Q128 678 165 744Q144 596 84 538M102 529Q167 575 185 743Q199 708 237 729Q200 625 102 529','@glaze')+pen('M70 507Q148 558 174 761M80 732Q128 683 172 762Q198 719 243 743','@gold',3)+path('M57 487Q81 502 95 528L81 544Z','@gold',ink,2)+star(110,659,8,brass)+star(122,680,3)+dot(95,683,2,snow))
zone='后发'
add('Hair_Back',head,()=>path('M167 349C144 184 270 91 400 98C542 90 658 215 633 377C612 562 761 640 636 797Q681 686 598 649L573 778L222 773Q242 673 181 677Q132 691 154 755Q68 664 139 559Q183 503 167 349','@underside',ink,3))
pair('Hair_Trail',(p,s)=>head(p)+R(breeze(p,s)*.8,400+190*s,357),()=>path('M185 321Q210 455 165 541C128 606 69 608 104 705Q69 670 84 627Q44 701 117 777Q39 754 33 686C21 566 159 600 145 381Z','@silk',line,3)+path('M151 488C143 589 1 589 61 721Q32 632 95 596Q146 566 151 488','#fff')+pen('M130 560Q19 628 76 717M73 601Q28 621 25 657',line,1.5))
pair('Temple_Hair',(p,s)=>head(p)+R(breeze(p,s)*.5,400+210*s,319),()=>path('M166 267C134 353 194 415 144 519Q137 553 155 590Q154 554 182 531C154 610 236 620 208 706Q258 651 237 592Q202 515 259 427L268 264Z','@silk',line,3)+path('M174 357Q195 482 160 549Q211 490 196 362Z','#c6c2ed')+pen('M185 527Q170 588 221 623',snow,4))
zone='衣装'
add('Neck',body,()=>path('M347 491L345 578L269 611L400 722L537 611L462 578L454 490Z','@skin','#924c60',3)+path('M344 510L454 510L452 561Q385 562 363 606L345 580Z','#e99894'))
add('Coat',body,()=>path('M185 905L197 682Q210 607 338 564L400 608L462 564Q590 607 603 682L615 905Z','@night',ink,4)+path('M306 596L400 635L494 596L467 904H333Z','@silver',ink,3)+both(path('M308 584L388 633L350 701L316 656L269 661Z',snow,ink,3)+pen('M305 592L282 651L318 643L349 684L373 634','#d4a25f',2)))
pair('Sleeve',body,()=>path('M296 630Q215 584 168 660C145 694 140 760 117 809Q76 885 141 910H289Q312 800 283 754Q310 677 296 630','@velvet',ink,4)+path('M220 701Q173 772 166 810Q174 778 151 772Q203 661 220 701','#26244b')+pen('M143 786Q182 796 200 836M147 775Q195 782 211 827','@gold',3)+star(177,750,7,brass))
pair('Mantle',(p,s)=>body(p)+R(s*p.b*.25,400+52*s,573),()=>path('M350 546C276 533 210 617 141 663Q154 671 180 676L159 696Q235 745 385 625Z','@velvet',ink,4)+path('M350 546Q267 555 166 654Q297 571 359 574Z','#665998')+pen('M169 689Q238 721 380 617M154 661Q216 673 287 634','@gold',3)+pen('M183 681L211 670L244 677L277 654L294 655L311 637','#a5cfd7',1)+star(211,670,8,brass)+star(244,677,4)+star(277,654,6)+star(311,637,5,brass))
add('Scarf',body,()=>path('M330 541Q390 564 470 541Q492 555 494 596Q473 625 400 638Q341 631 303 596Q308 552 330 541','@ribbon',ink,3)+path('M329 550Q375 590 482 563L493 582Q377 608 329 550','#87e7d8', 'none',0,.6)+pen('M313 587Q388 645 487 586','@gold',4))
pair('Ribbon',(p,s)=>body(p)+R(p.wind,400,623),()=>path('M405 618C298 540 289 588 300 633Q299 678 332 655L295 711L339 696L347 741L402 629Z','@ribbon',ink,3)+pen('M305 594Q342 578 391 619M304 702L352 643','@gold',3)+path('M388 625Q340 587 318 611L347 618L315 627Q335 633 388 625','#225572'))
add('Brooch',p=>body(p)+R(.6*p.wind,400,621),()=>compass(400,620,35)+gem(400,676,11))

// Ears articulate around the hidden root. Pendants lag behind the head.
zone='耳饰'
pair('Ear',(p,s)=>head(p)+R(-s*p.ears,400+169*s,399),()=>path('M229 358Q191 366 108 318Q96 318 110 341Q128 386 174 407Q208 424 238 401Z','@skin','#7c4c6a',3)+path('M130 343Q181 367 217 370L208 401Q184 382 166 383Q177 378 187 379Q155 365 130 343','#ef998f')+pen('M123 337Q156 353 185 360','#fff3e4',4)+pen('M134 376Q147 362 157 356M142 383Q154 368 165 361',ink,7)+pen('M134 376Q147 362 157 356M142 383Q154 368 165 361','@gold',4))
pair('Earring',(p,s)=>head(p)+R(-s*p.ears,400+169*s,399)+R(p.swing,400+227*s,400),()=>dot(173,400,9,ink)+dot(173,400,7,'@gold')+pen('M173 407V438',ink,4)+pen('M173 407V438',brass,2)+gem(173,451,10)+star(173,419,5,brass))
zone='脸部'
add('Face',turn,()=>path('M400 135C249 133 193 250 209 379C216 445 240 476 294 505C329 524 378 546 400 546C422 546 471 524 506 505C560 476 584 445 591 379C607 250 551 133 400 135Z','@skin','#7a4963',3.3)+path('M231 367Q260 267 332 289L323 317Q377 298 387 265Q401 305 436 337L437 300Q499 291 558 339L587 402L571 226L294 184Z','#ec969c','none',0,.32))
pair('Cheek',face,p=>dot(278,444,60,'@cheek',31,.47+.35*p.joy)+pen('M256 444l4 -6M266 445l4 -6M276 445l4 -6M286 445l4 -6','#e97686',2,.76)+dot(260,435,4,snow,2.1))
add('Nose',face,()=>path('M398 430L393 437Q399 441 404 437Z','#f4ac9d')+dot(400,427,3,'#fff',1.8))
const opening=p=>S(1+p.joy*.19,.16+.84*p.mouth,400,475)
add('Mouth_Inside',p=>face(p)+opening(p),()=>path('M375 472Q400 478 425 472C421 506 380 506 375 472Z','#9a425b','#763d58',2)+path('M384 489Q400 476 416 489Q403 504 384 489','#ff8994'))
add('Fang',p=>face(p)+opening(p),()=>path('M380 472L391 473L385 482Z','#fff7ed'))
add('Lip',face,p=>tr(S(1+p.joy*.19,1,400,470),pen('M374 473Q400 480 426 473','#783e54',3)+dot(400,486+18*p.mouth,6,'#fff8ed',2)))
zone='眼睛'
const opened=(p,s)=>s<0?p.opennessL:p.opennessR
const eyeMove=(p,s)=>face(p)+S(1-s*.045*p.x,1,400+96*s,374)
// The lid curve itself is interpolated, while the iris slides behind the aperture.
const lid=(p,s)=>{
  const o=opened(p,s),y=390-27*o
  return 'M243 '+y+' C257 '+(369-57*o)+' 324 '+(364-59*o)+' 357 '+(392-28*o)
}
const white=(p,s)=>lid(p,s)+' Q361 '+(392+32*opened(p,s))+' 309 '+(382+45*opened(p,s))+' Q256 '+(377+48*opened(p,s))+' 243 '+(390-27*opened(p,s))+'Z'
const iris=(p,s)=>T(-s*p.lookX*12,p.lookY*9)
const behindLid=(name,p,s,art)=>{
  if(p.unmasked)return tr(iris(p,s),art)
  if(opened(p,s)<.075)return ''
  const id=name+(s<0?'L':'R')
  return '<clipPath id="'+id+'">'+path(white(p,s),'#fff')+'</clipPath><g clip-path="url(#'+id+')">'+tr(iris(p,s),art)+'</g>'
}
pair('Eye_White',eyeMove,(p,s)=>opened(p,s)<.075?'':path(white(p,s),'#fffdfa','#bc8592',1))
pair('Iris',eyeMove,(p,s)=>behindLid('iris',p,s,dot(306,371,44,'#342452',55)+dot(306,372,41,'@eye',51)+path('M268 384Q300 416 344 382Q330 420 306 422Q279 418 268 384','#ffc3ea','none',0,.63)+rep(13,i=>tr(R(-69+i*11,306,373),pen('M306 407v'+(i%2?7:4),'#fff3b7',1.6,.8)))+path('M268 369Q304 351 345 368Q345 321 303 322Q271 324 268 369','#322052','none',0,.7)+dot(281,380,7,'#9774ff',3)+dot(336,379,6,'#b68bff',5)))
pair('Pupil',eyeMove,(p,s)=>behindLid('pupil',p,s,dot(306,369,20,'#382062',33)+dot(306,370,13,'#231940',28)+path('M295 386Q306 399 317 386Q308 406 295 386','#895cce')+star(306,368,7,'#b9a6ff')))
pair('Catchlight',eyeMove,(p,s)=>behindLid('glint',p,s,tr(T(306,371)+'scale('+(-s)+' 1)',dot(-19,-20,11,'#ffffff',12)+dot(-6,-29,4.5,'#fff')+star(23,18,8,'#ffffe4')+dot(17,29,3,'#fff')+dot(-24,23,3,'#fff')+dot(26,-15,3,'#d7f4ff'))))
pair('Lid_Shadow',eyeMove,(p,s)=>tr(T(0,-14),pen(lid(p,s),'#ad6475',2,.68)))
pair('Lash_Lower',eyeMove,(p,s)=>opened(p,s)<.36?'':tr(T(0,44*(opened(p,s)-1)),path('M250 401Q263 425 302 427Q280 429 265 419L254 422L260 416L247 414L254 411Z','#784563')))
pair('Lash_Upper',eyeMove,(p,s)=>{
  let o=opened(p,s),y=390-27*o
  return path(lid(p,s)+' Q326 '+(372-53*o)+' 293 '+(380-47*o)+' Q256 '+(380-44*o)+' 246 '+(y+18)+' L242 '+(y+8)+' L229 '+(y+2)+' L241 '+(y+1)+' Q224 '+(y-5)+' 223 '+(y-20)+' Q235 '+(y-8)+' 250 '+(y-11)+'Z','#382440')+
    tr(T(0,48*(1-o)),path('M241 343Q249 344 258 338Q250 337 248 322Q260 335 273 331L281 334Q263 337 256 347Z','#432749'))+
    pen(lid(p,s),'#382440',4)
})
pair('Eyebrow',(p,s)=>eyeMove(p,s)+T(0,-p.joy*6+p.read*5)+R(-s*p.x*5,400+s*95,298),()=>path('M259 308Q294 278 343 302Q346 305 341 307Q290 289 259 308','#846281'))
// Forelocks and horns
zone='前发'
add('Crown',head,()=>path('M157 344Q121 217 239 142C281 107 342 83 398 99C510 68 677 174 644 350L599 372Q575 248 472 235L385 217Q265 234 211 366Z','@silver',line,3)+pen('M220 207Q326 93 398 119Q486 93 587 211','#c8c0eb',2)+pen('M222 184Q293 107 380 110M431 111Q519 97 600 216',snow,5))
pair('Horn',head,()=>path('M239 220Q158 186 174 113L169 120Q180 80 235 36C229 67 224 104 275 148L263 144L290 178Z','@horn',ink,4)+path('M195 98L228 52L216 102L254 156L215 143Z','#9a8bde')+path('M177 123L215 143L234 204L195 172Z','#4e4086')+path('M216 102L228 52L223 103L255 147Z','#e7deff')+pen('M178 111Q195 102 232 106M181 152Q203 127 246 128M204 191Q213 156 271 151',ink,3.8)+pen('M180 110Q198 99 230 104M181 150Q208 121 248 127M208 186Q219 155 268 153','@gold',4)+star(200,121,7,brass)+dot(195,132,2,snow))
pair('Side_Fan',(p,s)=>head(p)+R(p.wind*.45,400+s*136,190),()=>path('M315 122C209 131 129 224 162 310L130 295Q156 361 195 350Q174 374 175 406Q241 365 249 293Q266 217 315 122','@silk',line,3)+path('M258 159Q178 198 174 290L185 270Q205 197 258 159','#fff')+path('M208 214Q168 278 191 331L168 322L190 344Q221 317 208 214','#bebbe9')+pen('M160 264Q155 233 187 198M209 221Q228 184 266 163',line,1.3)+star(174,240,7)+dot(166,260,3,snow))
pair('Long_Lock',(p,s)=>head(p)+T(10*p.x,5*p.y)+R(.55*breeze(p,s),400+157*s,268),()=>path('M270 218C213 263 176 329 199 407Q224 488 183 546C208 530 222 503 221 472C230 515 206 571 225 613Q233 586 245 575Q220 652 295 677C259 641 270 602 276 552C284 491 245 460 245 399Q227 332 270 218Z','@silk',line,2.7)+path('M256 270Q215 310 213 361Q206 319 238 270L218 293Q237 244 264 235Z','#c6bee9')+path('M243 421Q240 463 262 516L249 500Q276 561 243 626Q251 591 243 560Q254 519 229 450Z','#b7b7ef')+path('M202 336Q194 384 226 429L214 393L207 352Z','#fff')+pen('M236 320Q224 392 246 464M268 528Q279 555 262 601M234 476Q240 531 217 573','#a093cc',1.5)+pen('M222 317Q203 349 222 394M226 525Q216 575 225 593',snow,3)+star(237,526,6)+star(253,547,4))
pair('Fringe_Wide',(p,s)=>head(p)+T(18*p.x,9*p.y)+R(p.wind*.6,400+100*s,172),()=>path('M365 111C289 100 207 182 212 264L202 248Q199 302 238 338Q236 300 267 270L248 320Q310 302 336 213L337 238Q373 196 365 111','@silver',line,2.3)+path('M305 132Q234 179 231 255L237 228L239 245Q256 176 305 132','#fff')+path('M234 262L230 292L300 211Q280 263 239 313L238 293L229 301Z','#c3c0ee')+pen('M293 182Q250 225 250 269M316 201Q296 279 265 299','#a49aca',1.5)+path('M230 201L257 179L249 193L280 181L266 197L228 213Z','#fff'))
add('Fringe_Left',p=>turn(p)+R(.38*p.wind,357,146),()=>path('M413 123C341 83 299 140 288 229Q286 263 269 281Q318 260 334 229Q331 261 301 290C389 263 402 193 413 123','@silver',line,2.4)+path('M308 188Q318 150 371 127Q340 155 308 188M337 209Q334 235 310 253L325 227Z',snow)+pen('M350 176Q349 203 328 236M355 205Q354 251 319 281','#a89fd3',1.3))
add('Fringe_Right',p=>turn(p)+R(.35*p.wind,444,128),()=>path('M387 125Q413 77 474 139C535 194 497 238 556 286Q504 283 469 245L480 282Q422 250 409 185L406 216Q376 183 369 125','@silver',line,2.4)+path('M434 139Q496 171 493 229Q472 180 434 139M456 223Q481 262 523 270Q489 266 456 223','#fff')+pen('M452 186Q458 220 489 256M428 199Q441 239 465 257','#aca4d4',1.6))
add('Fringe_Center',p=>turn(p)+R(.72*p.wind,397,138),()=>path('M390 127C330 158 391 250 342 301Q383 293 404 234Q400 293 442 331Q429 288 438 242L452 262Q429 189 427 158Q426 135 409 122','@silver',line,2.3)+path('M386 156Q369 196 395 238Q373 172 401 140Z','#fff')+path('M375 266L394 236L370 280L354 296Q366 278 375 266M415 261L431 237L427 288L433 309Q413 285 415 261','#bdbce9')+pen('M409 166Q425 230 416 283M384 218Q391 241 373 270','#b0a7d8',1.2))
add('Forelock',p=>head(p)+R(p.wind*1.6,392,115),()=>path('M404 125C419 48 341 17 310 88Q354 41 387 128','@silver',line,2.8)+pen('M398 99Q386 57 355 65',snow,3))
add('Star_Pin',p=>head(p)+T(11*p.x,6*p.y),()=>tr(R(23,574,218),pen('M529 228L617 227M534 244L597 244',ink,10)+pen('M529 228L617 227M534 244L597 244','@gold',6)+compass(576,213,34)+star(532,229,11,brass)+star(615,228,7)))
add('Pin_Chain',p=>head(p)+T(11*p.x,6*p.y)+R(p.swing*.75,596,240),()=>pen('M596 240Q602 287 581 299M596 242Q625 251 614 289',ink,4)+pen('M596 240Q602 287 581 299M596 242Q625 251 614 289','@gold',2.2)+gem(580,310,9)+dot(614,288,5,'@gold'))
zone='星图册'
const atlas=p=>T(0,-p.read*39+p.b*.52)+R(.35*p.tilt,400,810)
pair('Page_Block',atlas,()=>path('M400 741Q350 671 209 681L250 950L400 977Z','@paper',ink,3)+pen('M220 689Q321 681 389 733M219 696Q311 687 370 724','#c69b6b',1.8))
pair('Leaf',(p,s)=>atlas(p)+R(-s*p.page,400,742),()=>path('M400 748Q327 691 240 691L229 664Q338 664 400 741Z','#fffbe1','#806151',2)+pen('M244 673Q326 675 370 714M255 682Q310 681 351 705','#cca67d',1.2))
pair('Binding',atlas,()=>path('M403 750L196 690L237 962H403Z','@book',ink,5)+pen('M399 759L207 702L246 960M392 767L216 716L253 960','@gold',3)+path('M196 690L246 705L231 714L211 737Z','@gold',ink,2)+star(218,709,6,ink)+path('M390 778Q363 756 345 764Q364 778 368 802Z','@gold')+pen('M257 813L287 794L297 748L329 793L355 810L345 859L299 875L279 845Z','#a4cfbf',1.2)+star(287,794,4)+star(297,748,9,brass)+star(329,793,4)+star(355,810,6)+star(345,859,7,brass)+star(299,875,5))
add('Atlas_Spine',atlas,()=>path('M385 744Q400 740 415 744V962H385Z','@ribbon',ink,3)+rep(3,i=>pen('M385 '+(755+i*66)+'h30M385 '+(761+i*66)+'h30','@gold',3))+compass(400,792,22))
add('Atlas_Seal',atlas,()=>tr(T(496,819)+'skewY(-13)',ring(0,0,45,brass,2)+ring(0,0,40,brass,1)+rep(16,i=>tr(R(i*22.5,0,0),pen('M0 -46v7',brass,2)))+path('M15 -28A29 29 0 1 0 25 14Q-15 17 15 -28','@gold')+star(17,-9,16,brass)))
pair('Cuff',atlas,()=>path('M202 798Q159 782 142 828Q121 884 128 972L243 972L238 855Z','@night',ink,4)+path('M165 787L181 778L193 787L208 783L214 800L231 805L226 827L241 841L225 856L225 873L202 877Q165 844 165 787Z','@silver',ink,3)+pen('M155 812Q157 863 208 894M148 823Q153 874 203 900','@gold',3)+star(153,877,7,brass))
pair('Hand',atlas,()=>path('M218 856Q188 844 185 817Q176 791 185 770Q192 754 203 756L208 777L233 761C250 751 260 769 249 778L230 790L258 779C272 774 279 793 264 799L237 810L257 806C273 803 275 822 259 827L237 833L247 832C262 831 263 846 250 851Q231 860 218 856Z','@skin','#7c4c62',3)+pen('M195 778Q190 797 198 809M222 795L230 790M228 814L237 810M231 834L237 833','#d67c78',2.4)+pen('M235 770L242 766M252 790L259 787M250 817L258 815',snow,4)+path('M192 820Q206 863 250 846Q208 874 192 820','#f1a199'))
// All parameters are numeric so the player can ease between gestures.
export function pose(t=0,x=0,y=0,mode='idle'){
 const still=mode==='still', read=+(mode==='read'), wink=+(mode==='wink'), joy=+(mode==='smile')+.6*wink
 const wave=(rate,offset=0)=>still?0:Math.sin(t*rate+offset)
 const blip=(start,dur)=>Math.max(0,1-Math.abs(t%6.8-start)/dur)
 const shut=still?0:Math.min(1,1.34*Math.max(blip(2.35,.17),blip(5.42,.155),blip(5.73,.14)))
 const openness=Math.min(1-shut,1-.28*read)
 return {x:x*.88+.08*wave(1.13),y:y*.64+read*.84+.06*wave(1.61),b:3.3*wave(2.19),wind:1.75*wave(1.72)+.85*wave(2.25,.4)-2*x,
   tilt:2.6*x+wave(1.25)+wink*4.8,ears:3*joy+1.6*wave(2.12,.7),swing:5*wave(2.2,-.8)-5*x,flap:3*wave(1.73)+6*joy,
   lookX:x*(1-read)+read*.7*wave(2.32),lookY:y*(1-read)+read*1.12,read,joy,page:(1.6+.7*wave(2))*read,
   opennessL:mode==='smile'||wink?0:openness,opennessR:mode==='smile'?0:openness,
   mouth:mode==='talk'?.06+.87*Math.abs(wave(8)*.72+wave(13)*.28):.29+.58*joy-.25*read}
}
export const parts=layers.map(({name,group})=>({name,group}))
export function frame(p,only){
 return layers.filter(l=>!only||l.name===only||l.group===only).map(l=>({id:l.name,transform:l.move(p),content:l.paint(p)}))
}
export function svg(p,only){
 return '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="900" viewBox="0 0 800 900" stroke-linecap="round" stroke-linejoin="round">'+defs+frame(p,only).map(l=>'<g id="'+l.id+'" transform="'+l.transform+'">'+l.content+'</g>').join('')+'</svg>'
}
