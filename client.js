'use strict'
const colors=['#40e0cf','#ffaf39']
function audioStart(){
 if(!ac){
  ac=new AudioContext()
  mix=ac.createDynamicsCompressor()
  mix.threshold.value=-13;mix.ratio.value=5
  mix.connect(ac.destination)
 }
 ac.resume();sounds=[];lastTime=Infinity
}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function label(str,x,y,size,col='#edf6f4',align='left'){
 c.fillStyle=col;c.font='900 '+size+'px Microsoft YaHei, sans-serif';c.textAlign=align;c.fillText(str,x,y)
}
function poly(col,...points){c.fillStyle=col;c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.closePath();c.fill()}
function block(x,y,w,h,d,col){
 rect(x,y-h,w,h,col)
 poly(col,x,y-h,x+d,y-h-d,w+x+d,y-h-d,x+w,y-h)
 poly('#ffffff45',x,y-h,x+d,y-h-d,w+x+d,y-h-d,x+w,y-h)
 poly(col,x+w,y,x+w+d,y-d,x+w+d,y-h-d,x+w,y-h)
 poly('#05172366',x+w,y,x+w+d,y-d,x+w+d,y-h-d,x+w,y-h)
}
const Y=y=>106+y*.77
function person(a,t,scale=1,age=-1){
 const fallen=age>=0,human=a.i!=null,red=a.boss
 const fall=fallen?Math.min(1,age/.27):0
 const slide=fallen?a.power*(1-(1-fall)**3):0
 const land=Math.sin(Math.PI*fall)
 const x=a.x+slide*Math.cos(a.dir||0),y=a.y+slide*Math.sin(a.dir||0)
 c.save();c.translate(x,Y(y));c.scale(scale,scale)
 if(fallen)c.globalAlpha=clamp((1.32-age)/.65,0,1)
 c.fillStyle='#1c172c53';c.beginPath();c.ellipse(-4,2,21+fall*12,10+fall*5,0,0,7);c.fill()
 if(a.h<=0){label('+',0,0,33,'#fa6570','center');c.restore();return}
 const face=Math.atan2(a.dy||0,a.dx||0)
 const angle=a.yaw??face,delta=Math.atan2(Math.sin(face-angle),Math.cos(face-angle))
 const gait=fallen?0:(a.gait??(a.walk===false?0:1))
 const phase=a.stride??(t*15+a.x),swing=Math.sin(phase)*gait
 const recoil=Math.max(0,1-(t-(a.flash??-1))/.1)
 const flinch=fallen?0:Math.max(0,(a.hit||0)-(human?Math.max(0,(g?.params.safe??.75)-.18):0))*(human?1.7:2.2)
 const body=human?angle+delta*(recoil>.55?1:.5):angle
 const yaw=fallen?angle+Math.atan2(Math.sin(a.dir+Math.PI-angle),Math.cos(a.dir+Math.PI-angle))*fall:body+swing*.07
 const C=Math.cos(yaw),S=Math.sin(yaw)
 const tip=fall*Math.PI*.5+flinch+recoil*.048-gait*(human?.062:.114)
 const lean=Math.sin(tip),up=Math.cos(tip)
 const bounce=land*12+gait*(1.6-2.6*Math.abs(Math.sin(phase)))
 const cloth=human?heroes[a.hero??0][1]:red?'#db1620':a.big?'#614164':a.fast?'#bb7241':'#e2edf3'
 const dark='#222433',skin=human?'#d99866':red?'#281723':'#758991'
 // Transform local limbs, then tilt the entire pose around the hips.
 function pt(u,v,z){
  let f=u*up-(z-26)*lean
  let h=26-15*fall+(z-26)*up+u*lean+bounce
  return [f*C-v*S,(f*S+v*C)*.77-h*.78]
 }
 function box(x,y,z,l,w,h,color,pitch=0,turn=0){
  const cs=Math.cos(pitch),sn=Math.sin(pitch),ct=Math.cos(turn),st=Math.sin(turn)
  let pts=[]
  for(let k of [0,h])for(let [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   let u=x+i*l*.5*cs+k*sn,v=y+j*w*.5
   pts.push(pt(u*ct-v*st,u*st+v*ct,z+k*cs-i*l*.5*sn))
  }
  function side(i,j,k,l,shade){
   const A=pts[i],B=pts[j],D=pts[l]
   if((B[0]-A[0])*(D[1]-A[1])<=(B[1]-A[1])*(D[0]-A[0]))return
   poly(flinch>.12&&color===cloth?'#ff9371':color,...A,...B,...pts[k],...D)
   c.closePath();c.fillStyle=shade;c.fill()
   c.lineWidth=1.1;c.lineJoin='round';c.strokeStyle='#10121bec';c.stroke()
  }
  for(let i=0;i<4;i++){let j=(i+1)%4;side(i,j,j+4,i+4,i%2?'#11142810':'#11142846')}
  side(4,5,6,7,'#ffffff24');side(3,2,1,0,'#1018246e')
 }
 const near=C>=0?1:-1
 // Lift the returning foot, keeping the supporting foot low during each step.
 let travel=(a.heading??yaw)-yaw
 const footTurn=angle-yaw
 for(let side of [-near,near]){
  let along=side*swing*(human?10:7)
  let lift=Math.max(0,Math.cos(phase)*side)*gait*6
  let fx=along*Math.cos(travel),fy=side*6+along*Math.sin(travel)*.48
  let knee=fx*.52+lift*.73
  box(fx,fy,4+lift,10,9,11,dark,Math.atan2(knee-fx,11),footTurn)
  box(knee,side*6,14+lift*.52,11,10,12,dark,Math.atan2(-knee,12),footTurn)
  box(2+fx,fy,lift,15,10,7,'#14141c',-.07*lift,footTurn)
 }
 function arm(side){
  let swingArm=human?0:-side*swing*4
  let u=human?6-recoil*4:5+swingArm
  box(u,side*14,human?31:32,10,8,17,cloth,-u*.056)
  box(u+8,side*(human?11:14),human?33:35+swingArm*.55,19,8,9,human?skin:cloth,fallen?fall*.72:0)
 }
 arm(-near)
 box(0,0,22,16,22,30,cloth)
 box(0,0,21,17,23,6,dark)
 if(human)box(-9,0,29,a.bag?13:6,16,18,a.bag===2?'#fa653a':a.bag?'#12ae9d':'#36404a')
 arm(near)
 if(human&&a.w>=3&&a.w<=7)box(17,0,32,12,14,14,['#ebac60','#9d4722','#788345','#303d48','#dd5141'][a.w-3])
 else if(human){
  let len=[26,31,41,0,0,0,0,0,47,44][a.w]-recoil*6
  box((len+6)/2,0,36,len-6,7,a.w===8?13:8,a.w===9?'#237580':'#181924')
  box(len-7,0,34,11,8,4,'#5c4233')
  if(t-a.flash<.047){
   let [x,y]=pt(len,0,40)
   c.save();c.translate(x,y);c.rotate(Math.atan2(S*.77,C))
   poly('#ff9125',0,-4,19,-7,38,0,17,7,0,3)
   poly('#fff793',0,-3,14,-4,29,0,14,4,0,3);c.restore()
  }
 }
 box(1,0,52,16,16,16,skin)
 box(0,0,63,18,18,8,human?'#23242f':red?'#311423':'#343844')
 if(human)box(1,0,61,19,19,4,heroes[a.hero??0][2])
 if(S>-.05&&!fallen)box(9,0,57,2,13,4,human?'#24202a':red?'#ffd637':'#9e2836')
 if(red){
  for(let side of [-1,1]){
   const [hx,hy]=pt(1,side*6,69),[tx,ty]=pt(-6,side*14,85)
   poly('#1e111b',hx-4,hy,hx+4,hy,tx,ty)
  }
  if(!fallen&&(a.charge||a.burst)){
   const [mx,my]=pt(24,0,40)
   orb(mx,my,a.charge?6+clamp(1-a.fire/g.params.charge,0,1)*6:8)
  }
 }
 c.restore()
}
function orb(x,y,r){
 c.save();c.translate(x,y);c.scale(r,r)
 let glow=c.createRadialGradient(0,0,0,0,0,1.65)
 glow.addColorStop(0,'#fffde0');glow.addColorStop(.34,'#ffed45');glow.addColorStop(.54,'#ffac08')
 glow.addColorStop(.68,'#ff7207b9');glow.addColorStop(1,'#ff490000')
 rect(-1.7,-1.7,3.4,3.4,glow);c.restore()
}

let floor=document.createElement('canvas');floor.width=1200;floor.height=750
const stains=document.createElement('canvas')
stains.width=1200;stains.height=750
let lastId=0,lastTime=-1
function stamp(m){
 const ink=stains.getContext('2d')
 let seed=m.id*13331|0
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 ink.save();ink.beginPath();ink.rect(14,106,1172,614);ink.clip()
 ink.translate(m.x,Y(m.y));ink.scale(1,.77);ink.rotate(m.dir)
 const r=m.v?(m.boss?43:31)+rand()*9:14+rand()*5
 function pool(x,y,size,col){
  ink.fillStyle=col;ink.beginPath()
  const rot=rand()*6.28
  for(let i=0;i<188;i++){
   let theta=i*Math.PI/94,d=size*(.86+Math.sin(theta*5+rot)*.07+Math.cos(theta*9-rot)*.058+rand()**3*.26)
   ink.lineTo(x+Math.cos(theta)*d+rand()*2,y+Math.sin(theta)*d+rand()*2)
  }
  ink.closePath();ink.fill()
 }
 let end=m.v?m.power:0
 pool(0,0,r*.91,'#db1529c4')
 pool(end*.65,0,r,'#da1826dd')
 pool(end*.55,0,r*.78,'#d31624a0')
 for(let i=0;i<58;i++){
  let a=rand()*6.283,d=(rand()*.58+.7)*r
  let x=end*.65+Math.cos(a)*d,y=Math.sin(a)*d
  ink.fillStyle=rand()>.5?'#ba1527a6':'#e51c2c8c'
  ink.beginPath();ink.ellipse(x,y,.4+rand()*3,.45+rand()*1.5,a,0,7);ink.fill()
 }
 ink.restore()
}
function ground(){
 if(g.clock<lastTime||g.markId<lastId){
  stains.getContext('2d').clearRect(0,0,1200,stains.height);lastId=0
  lastTime=-1
 }
 impacts()
 lastTime=g.clock
 for(let m of g.marks)if(m.id>lastId){stamp(m);lastId=m.id}
 c.drawImage(stains,0,0)
 for(let m of g.marks){
  let age=g.clock-m.t
  if((m.v||m.friendly)&&age<1.32)person(m,g.clock,m.boss?.82:m.big?1.02:m.fast?.59:.69,age)
  if(age<.24){
   let f=age/.24
   for(let j=0;j<8;j++){
    const u=m.dir+.64*Math.sin(j*14+m.id),d=f*(j*6+22)
    rect(m.x+Math.cos(u)*d,Y(m.y+Math.sin(u)*d)-18*(1-f)-14*Math.sin(f*Math.PI),4,3,'#bd1021')
   }
  }
 }
}
function yard(){
 rect(0,0,1200,750,'#536b79')
 for(let y=82;y<750;y+=79)for(let x=0;x<1200;x+=120){
 rect(x,y,119,78,['#8299a5','#869fab','#849ba7'][(x/120+(y-82)/79)%3])
 rect(x,y,119,2,'#a9bbc2')
 for(let i=0;i<4;i++)rect(x+5+(i%2)*106,y+6+(i>>1)*63,3,3,'#647b89')
 }
 for(let i=0;i<3200;i++)rect(Math.random()*1200,Math.random()*750,Math.random()*8,2,'#27364412')
 rect(0,78,1200,660,'#c5c9c9aa')
 for(let x of [130,1060]){rect(x,90,6,660,'#dee6de77');for(let y=110;y<740;y+=34)rect(x+12,y,4,18,'#ffdb7c')}
 for(let y of [180,640])rect(135,y,925,4,'#d5e3e477')
 label('07',600,465,162,'#cedfe145','center')
 for(let x=0;x<1200;x+=75){
 block(x,105,73,23,12,'#324955')
 rect(x+8,87,54,5,x%300?'#627984':'#ffb638')
 block(x,750,73,14,10,'#273f4d')
 }
 for(let x of [0,1178])for(let y=110;y<730;y+=46)poly('#354955',x,y,x+22,y+15,x+22,y+34,x,y+19)
 floor.getContext('2d').drawImage(c.canvas,0,0)
}
yard()
function boom(i,p){
 if(p.flash==null||p.flash===sounds[i])return
 sounds[i]=p.flash
 let o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime
 if(p.w===2){
 let src=ac.createBufferSource(),buf=ac.createBuffer(1,Math.floor(ac.sampleRate*.18),ac.sampleRate),data=buf.getChannelData(0)
 for(let j=0;j<data.length;j++)data[j]=(Math.random()*2-1)*Math.exp(-6*j/data.length)
 let gain=ac.createGain(),filter=ac.createBiquadFilter()
 filter.type='lowpass';filter.frequency.setValueAtTime(6800,t);filter.frequency.exponentialRampToValueAtTime(500,t+.12)
 gain.gain.value=.42;src.buffer=buf;src.connect(filter).connect(gain).connect(mix);src.start()
 }
 o.type=p.w===2?'sine':'sawtooth';o.frequency.setValueAtTime(p.w===8?110:230,t);o.frequency.exponentialRampToValueAtTime(35,t+.09)
 v.gain.setValueAtTime(p.w===2?.24:.065,t);v.gain.exponentialRampToValueAtTime(.001,t+.13)
 o.connect(v).connect(mix);o.start();o.stop(t+.14)
}
function cue(from,to,duration,level){
 const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime
 o.type='triangle';o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+duration)
 v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(level,t+.004)
 v.gain.exponentialRampToValueAtTime(.001,t+duration)
 o.connect(v).connect(mix);o.start();o.stop(t+duration+.01)
}
function impacts(){
 if(lastTime===g.clock)return
 if(g.boom>lastTime){cue(142,27,.65,.36);cue(76,24,.85,.23)}
 if(g.shots.some(b=>b.fireball&&b.born>lastTime))cue(550,90,.18,.11)
 if(g.players.some(p=>p.stunUntil>g.clock&&p.stunUntil-.16>lastTime))cue(135,30,.25,.35)
 if(g.marks.some(m=>m.t>lastTime))cue(182,42,.098,.11)
 if(g.marks.some(m=>m.v&&m.t+.27>lastTime&&m.t+.27<=g.clock))cue(83,37,.15,.115)
}
function drawBarrier(a){
 const x=a.x-a.w,y=Y(a.y+a.b),d=2*a.b*.77,l=a.w*2,h=a.built?24:38
 if(a.built){
  block(x,y,l-4,h,4,'#9b6034')
  rect(x,y-h-d,l,d,'#e6ae69')
  for(let j=0;j<4;j++)rect(x+2,y-h-d+3+j*d/4,l-4,3,'#a86e45')
  rect(x+3,y-17,l-6,6,'#302831');rect(x+4,y-16,(l-8)*a.hp/a.max,4,'#ffcb64')
  return
 }
 c.save();c.translate(x,y-h-d)
 c.lineJoin='round';c.strokeStyle='#27323d';c.lineWidth=1.3
 function oct(offset,col){
  poly(col,0,offset+9,10,offset,l-10,offset,l,offset+9,l,offset+d-9,l-10,offset+d,10,offset+d,0,offset+d-9);c.closePath();c.stroke()
 }
 oct(h,'#78828c');rect(0,10,l,d+h-19,'#8d999f')
 rect(0,9,10,d+h-18,'#b4bbc0');rect(l-10,9,10,d+h-18,'#64747c')
 oct(0,a.door?'#ffffff':'#f6f6f1')
 c.restore()
}
// Soft sprites are shared by the impact, flame front and lingering fire.
function plume(stops){
 const img=document.createElement('canvas');img.width=img.height=144
 const ctx=img.getContext('2d'),fill=ctx.createRadialGradient(72,72,0,72,72,72)
 for(const [offset,color] of stops)fill.addColorStop(offset,color)
 ctx.fillStyle=fill;ctx.fillRect(0,0,144,144)
 return img
}
const ember=plume([[0,'#fffbd5'],[.2,'#ffe367'],[.5,'#ff9023ed'],[.74,'#f0440c93'],[1,'#d9250000']])
const haze=plume([[0,'#332530ad'],[.5,'#563b3680'],[1,'#50312a00']])
const flare=plume([[0,'#fff6aa88'],[.42,'#ff9a37aa'],[.77,'#fe5c1599'],[.91,'#ff741946'],[1,'#ff701100']])
function puff(img,x,y,r,h,alpha){
 if(alpha<=0||r<=0)return
 c.globalAlpha=Math.min(1,alpha)
 c.drawImage(img,x-r,y-h,r*2,h*2)
}
// Forking flames taper away from the hot core. Keep the base on the ground plane.
function tongue(x,y,w,h,lean,alpha){
 c.save();c.translate(x,y);c.globalAlpha=alpha
 const fire=c.createLinearGradient(0,0,0,-h)
 fire.addColorStop(0,'#fffa98');fire.addColorStop(.34,'#ffc33d');fire.addColorStop(.77,'#ff6707');fire.addColorStop(1,'#ec330010')
 poly(fire,-w*.6,0,-w,-h*.34,-w*.7+lean*.4,-h*.7,-w*.4+lean*.5,-h*.48,lean,-h*1.12,w*.44+lean*.43,-h*.36,w,-h*.62,w*.84,-h*.16,w*.58,0)
 poly('#fffaccbb',-w*.43,0,lean*.35,-h*.66,w*.4,0)
 c.restore()
}
function blastLight(f){
 const t=clamp((g.clock-f.start)/f.life,0,1),r=f.r
 const edge=1-(1-Math.min(1,t/.56))**3
 const seed=f.x*.07+f.y*.03+f.start*17
 c.save();c.translate(f.x,Y(f.y));c.scale(1,.77)
 // The outer glow fades at the enemy damage radius, with a brighter inner zone.
 puff(flare,0,0,r,r,.67*(1-t))
 puff(ember,0,0,r*.78,r*.78,Math.max(0,1-1.6*t))
 for(let j=0;j<30;j++){
  const angle=j*2.4+seed,u=Math.sin(seed+j*39)*.5+.5
  const radius=r*(.1+edge*(.42+.34*u))
  const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius
  const size=r*(.15+.15*u)*(.55+edge*.5)
  puff(haze,x*.82,y*.82-t*r*.37,size*1.6,size*1.5,Math.sin(Math.PI*t)*.62)
  puff(ember,x,y-t*t*size,size*1.1,size*(1+t),Math.min(1,(1-t)**2*1.65)*(.56+.38*u))
  const h=size*(.4+1.2*Math.sin(Math.PI*t))*(.65+.5*u)
  tongue(x,y,size*.42,h,Math.cos(angle)*h*.63,Math.min(.84,(1-t)*1.3))
 }
 c.globalCompositeOperation='lighter'
 puff(ember,0,-r*.12,r*(.24+.49*edge),r*.59,Math.max(0,.86-t*1.55))
 c.restore()
}
function sparks(f){
 const t=(g.clock-f.start)/f.life
 c.save();c.translate(f.x,Y(f.y));c.lineCap='round'
 for(let j=0;j<31;j++){
  const a=j*2.4+f.start*9,v=.5+.5*Math.sin(j*27+f.x),k=t/(.56+.44*v)
  if(k>=1)continue
  const d=f.r*(.45+.53*v)*(2*k-k*k),z=Math.sin(k*Math.PI)*f.r*(.12+v*.38)
  const x=d*Math.cos(a),y=d*Math.sin(a)*.77-z
  c.globalAlpha=1-k*k;c.strokeStyle=j%2?'#fff9b0':'#ff8622';c.lineWidth=1+v*1.7
  c.beginPath();c.moveTo(x*.91,y*.91+5*(1-2*k));c.lineTo(x,y);c.stroke()
 }
 c.restore()
}
function paintItems(){
 for(let f of g.fires){
  c.save()
  puff(flare,f.x,Y(f.y),f.r,f.r*.77,.75*Math.min(1,f.t*3))
  for(let i=0;i<19;i++){
   const a=i*2.4,d=f.r*.82*Math.sqrt(i/19),x=f.x+Math.cos(a)*d,y=Y(f.y+Math.sin(a)*d)
   const phase=(g.clock*1.7+i*.63)%1,h=Math.min(f.r*.35,22)
   const intensity=Math.sin(phase*Math.PI)*Math.min(1,f.t*3)
   puff(ember,x,y-h*.4,h*.82,h,intensity*.75)
   tongue(x,y,h*.31,h*(.7+phase),Math.sin(i+phase*5)*6,intensity)
  }
  c.restore()
 }
 for(const f of g.blasts)blastLight(f)
 for(const f of g.cuts){
  c.save();c.translate(f.x,Y(f.y));c.scale(1,.77);c.rotate(Math.atan2(f.dy,f.dx))
  const w=f.width/2,glow=c.createLinearGradient(0,-w,0,w)
  for(const [n,col] of [[0,'#ff4b0000'],[.26,'#ff4b00bb'],[.5,'#fffcc2'],[.74,'#ff4b00bb'],[1,'#ff4b0000']])glow.addColorStop(n,col)
  c.globalAlpha=Math.min(1,3*f.t/f.life)
  rect(0,-w,f.length,f.width,glow)
  for(let x=4;x<f.length;x+=12){
   const k=(g.clock*2+x*.13)%1
   rect(x,Math.sin(x)*w*.55-k*9,2,3,'#fff279')
  }
  c.restore()
 }
 for(let b of g.supplies){
  block(b.x-13,Y(b.y),21,18,6,b.type===2?'#da4716':'#0e827c')
  label(b.type===2?'★':'+',b.x-3,Y(b.y)-3,16,'white','center')
 }
 for(let m of g.mines){
  block(m.x-10,Y(m.y),17,6,5,'#232837')
  rect(m.x-4,Y(m.y)-9,6,4,m.id===7?'#ff5747':'#fed357')
 }
 for(let b of g.bombs){
  let x=b.x+(b.tx-b.x)*b.t,y=Y(b.y+(b.ty-b.y)*b.t)
  rect(x-6,y,12,5,'#142a3377');block(x-6,y-20-Math.sin(b.t*Math.PI)*105,10,10,4,'#596d2a')
 }
 for(let p of g.players)if(p.h&&p.ammo[p.w]){
  if([3,4,6,7].includes(p.w)){const a=Nav.spot(g,p);rect(a.x-15,Y(a.y-20),30,30.8,a.valid?'#16ecae88':'#fe414488')}
  if(p.w===5){
   const a=Engine.landing(g,p)
   if(a&&!g.blasts.some(b=>dist(a,b)<b.r)){
    c.save();puff(ember,a.x,Y(a.y),12,9,.8);c.restore()
   }
  }
 }
}
function frame(ms){
 requestAnimationFrame(frame)
 pollControls()
 let dt=Math.min(.08,(ms-last)/1000);last=ms
 let active=!!g&&(socket||g.players.length===1)
 if(c.canvas.width!==(active?1000:1200)){
  c.canvas.width=active?1000:1200;c.canvas.parentElement.classList.toggle('play',active)
 }
 c.drawImage(floor,0,0)
 if(editing){drawMap();return}
 if(!g){
 for(let [x,y,s] of [[745,230,1.7],[1060,255,2],[930,145,1.3],[660,670,2.6],[1120,650,2.5]])person({x,y,h:1,dx:x<900?1:-1,dy:.4},ms/1000,s)
 person({x:870,y:540,i:0,h:1,w:2,dx:1,dy:.35,walk:false},0,3.7)
 return}
 if(!socket)simulate(dt)
 c.save()
 let focus=g.players[me].h?g.players[me]:g.players.find(p=>p.h)||g.players[me]
 const W=c.canvas.width,H=Y(g.height)+30
 const pair=!active&&g.height>800
 const mate=pair&&g.players.find(a=>a!==focus&&a.h>0)||focus
 const midY=(Y(focus.y)+Y(mate.y))/2
 const zoom=active?g.params.zoom:pair?Math.min(1.2,1130/g.width,515/(Math.abs(Y(focus.y)-Y(mate.y))+110)):Math.min(1,W/g.width,682/H)
 const camX=g.width*zoom<=W?(g.width*zoom-W)/2:clamp(focus.x*zoom-W/2,-24,g.width*zoom-W+24)
 const camY=H*zoom<682?(H*zoom-682)/2:clamp(midY*zoom-(pair?360:395),0,H*zoom-682)
 c.fillStyle='#243743';c.fillRect(0,0,W,750)
 let kick=0
 for(const f of g.blasts){
  const t=(g.clock-f.start)/f.life
  kick=Math.max(kick,Math.max(0,1-dist(f,focus)/(f.r+320))*Math.max(0,1-3*t)**2*g.params.shake)
 }
 c.translate(-camX+kick*Math.sin(g.clock*107),-camY+kick*Math.cos(g.clock*86));c.scale(zoom,zoom)
 if(stains.height!==Math.ceil(H))stains.height=Math.ceil(H)
 if(g.height===800&&g.width===1200)c.drawImage(floor,0,0)
 else{
  rect(0,75,g.width,H-75,'#aebabe')
  for(let y=0;y<g.height;y+=40){
   if(Y(y)*zoom-camY < -75||Y(y)*zoom-camY>770)continue
   for(let x=0;x<g.width;x+=30){
    rect(x,Y(y),29.5,30.3,(x/30+y/40)%2?'#bec8ca':'#c1cbcc')
   }
  }
  for(let y of [Y(0)-13,Y(g.height)])for(let x=0;x<g.width;x+=30)rect(x,y,26,10,x%60?'#384552':'#e5ab51')
 }
 for(const [i,a] of g.pads.entries()){
  const x=a.x*30,y=Y(a.y*40)
  c.strokeStyle='#ce303b';c.lineWidth=2;c.strokeRect(x+2,y+2,26,26)
  if(a.timer!=null)label(Math.max(0,Math.ceil((a.period||g.params.boxPeriod)-a.timer))+'s',x+15,y+20,12,'#922737','center')
 }
 ground()
 paintItems()
 for(let a of [...g.z,...g.players,...g.drums,...g.walls].sort((a,b)=>a.y+(a.b||0)-b.y-(b.b||0))){
 if(a.b&&!a.placed){
  c.save()
  if(a.pass?.length)c.globalAlpha=.38
  if(g.players.some(p=>p.h&&Math.abs(p.x-a.x)<a.w+17&&p.y<a.y-a.b&&p.y>a.y-a.b-49))c.globalAlpha=.55
  drawBarrier(a);c.restore();continue
 }
 if(a.h!=null){
  if(a.boss){
   rect(a.x-22,Y(a.y)-68,44,6,'#201724')
   rect(a.x-21,Y(a.y)-67,42*a.h/a.max,4,'#ff4046')
  }
  // Let the player silhouette show through enemies that overlap it in front.
  const inFront=a.i==null&&g.players.some(p=>p.h&&Math.abs(a.x-p.x)<27&&a.y>=p.y&&a.y-p.y<52)
  if(inFront)c.globalAlpha=.46
  person(a,g.clock,a.boss?.82:a.big?1.02:a.fast?.59:.69)
  if(inFront)c.globalAlpha=1
  continue
 }
 c.save();if(a.pass?.length)c.globalAlpha=.4
 let x=a.x-17,y=Y(a.y)
 block(x,y,27,37,9,'#96381c');rect(x,y-28,27,16,'#ffbb43')
 label('!',x+14,y-14,15,'#221a16','center');rect(x+7,y-42,6,3,'#36231a');c.restore()
 }
 for(const p of g.players)if(p.h&&[...g.walls,...g.drums].some(a=>a.pass?.includes(p.i)))person(p,g.clock,.69)
 for(const p of g.players)if(p.h&&g.z.some(a=>dist(a,p)<45)){
  c.save()
  c.translate(p.x,Y(p.y)-20);c.scale(1,.77);c.rotate(Math.atan2(p.dy,p.dx))
  poly('#0f1928',52,0,35,-10,38,0,35,10)
  poly('#ffde80',49,0,37,-7,40,0,37,7)
  c.restore()
 }
 for(let b of g.shots)if(b.pellet){
 c.strokeStyle=b.laser?"#35eaff":"rgba(255,248,208,"+Math.min(.84,b.t*10)+")";c.lineWidth=b.laser?3:.86;c.beginPath();c.moveTo(b.sx,Y(b.sy)-21);c.lineTo(b.x,Y(b.y)-21);c.stroke()
 
 }else if(b.fireball){
  orb(b.x-b.vx*.035,Y(b.y-b.vy*.035)-21,4)
  orb(b.x,Y(b.y)-21,8.3)
 }else rect(b.x-4,Y(b.y)-25,b.r?16:9,b.r?14:5,b.r?'#ff7d37':'#fff5a1')
 for(const f of g.blasts)sparks(f)
 for(let f of g.fx)rect(f.x,Y(f.y)-19,6,6,f.color)
 c.restore()
 function text(str,x,y,size,col='white',align='center'){
  c.textAlign=align;c.font='bold '+size+'px Microsoft YaHei, sans-serif'
  c.strokeStyle='#141827';c.lineJoin='round';c.lineWidth=3.5;c.strokeText(str,x,y);c.fillStyle=col;c.fillText(str,x,y)
 }
 for(let m of g.marks||[]){
  let age=g.clock-m.t
  if(m.v&&age<.56){c.globalAlpha=Math.min(1,(.56-age)*4);text('+'+m.v,m.x*zoom-camX,(Y(m.y)-39)*zoom-camY-age*70,17,'#ffebaf');c.globalAlpha=1}
 }
 g.players.forEach((p,i)=>{
  boom(i,p)
  if(!p.h)return
  const px=p.x*zoom-camX,py=Y(p.y)*zoom-camY
  if(socket&&p!==focus&&(px<0||px>W||py<0||py>750)){
   text('P'+(p.i+1),clamp(px,25,W-25),clamp(py,88,650),15,'#8cfced')
   return
  }
  let x=clamp(px,64,W-64),y=py-56*zoom-24
  if(!active&&i&&dist(p,g.players[0])<115)y=py+44
  if(y<80)y=py+49
  text((g.players.length>1?'P'+(i+1)+' ':'')+names[p.w]+' · '+(p.w?p.ammo[p.w]:'∞'),x,y,16)
  rect(x-28,y+4,56,9,'#141b21');rect(x-26,y+6,52*p.h/g.params.hp,5,p.h>g.params.hp*.3?'#4ee98e':'#fc5348')
  if(p.cd>0){
   rect(x-26,y+14,52,3,'#141b21')
   rect(x-26,y+14,52*clamp(1-p.cd/g.kit[p.w].cd,0,1),3,'#ffcf73')
  }
  if(p.until>g.clock)text(p.note,x,y+34,15,'#fff4b9')
  if(p.bag)text(p.bag===2?'红魔箱':'普通箱',x,y-19,14,p.bag===2?'#ffb45f':'#8cfced')
  if(p.guardUntil>g.clock){
   let stun=p.stunUntil>g.clock
   text(stun?'硬直':'免控',x,y-39,15,stun?'#ffac4c':'#83fdeb')
   rect(x-26,y+18,52*Math.min(1,(p.guardUntil-g.clock)/g.params.guard),3,'#6fffdc')
  }
 })
 text('第 '+g.wave+' 波  /  '+g.kills+' 击杀',16,32,19,'white','left')
 if(g.phase==='horde'&&!g.left&&g.z.length<=3){
  for(let a of g.z){
   const x=a.x*zoom-camX,y=(Y(a.y)-25)*zoom-camY
   if(x<0||x>W||y<0||y>690){
    c.save();c.translate(clamp(x,18,W-18),clamp(y,64,666));c.rotate(Math.atan2(y-375,x-W/2))
    poly('#ffe59a',12,0,-6,-8,-2,0,-6,8);c.restore()
   }
  }
 }
 const reds=g.z.filter(a=>a.boss)
 if(reds.length){
  text('红魔 × '+reds.length,16,62,19,'#ff9e76','left')
  if(g.clock-g.bossSince<1.65)text('红魔来袭　横移躲开连射',W/2,94,21,'#ffc084')
  for(let a of reds){
   let x=a.x*zoom-camX,y=(Y(a.y)-32)*zoom-camY
   if(x<0||y<0||x>W||y>750){
    c.save();c.translate(clamp(x,26,W-26),clamp(y,65,714));c.rotate(Math.atan2(y-375,x-W/2))
    poly('#ff5426',16,0,-8,-11,-3,0,-8,11);c.restore()
   }
  }
 }
 if(g.phase==='clear')text(g.reward||'区域肃清',W/2,95,Math.min(21,Math.floor((W-60)/(g.reward.length||1))),'#83fdeb')
 text(String(g.score).padStart(7,'0'),W/2,38,34)
 text('× '+g.chain,W/2+111,35,22,'#ffe598')
 rect(W/2+84,42,Math.max(0,g.time)*56/g.params.chain,4,'#ffb94a')
 text((g.god?'无敌　':'')+modes[g.difficulty]+'　余敌 '+(g.z.length+g.left+g.bossTimes.length),W-16,32,17,'#fff','right')
 const slotWidth=(W-220)/10
 for(let i=0;i<10;i++){
  let x=110+slotWidth*i,kit=g.kit[i],active=focus.w===i
  rect(x,697,slotWidth-3,49,active?'#fcbd61':kit?'#122331ed':'#16232e8a')
  label(showKey(11+i)+' '+names[i],x+slotWidth/2-1,716,13,active?'#131f29':kit?'white':'#b0bdc6','center')
  label(kit?(i?focus.ammo[i]+'/'+kit.cap:'∞'):'未解锁',x+slotWidth/2-1,737,14,active?'#122330':kit?'#8cfadf':'#baC8d0','center')
 }
 text('H 操作',W-52,730,15)
 const local=socket?g.players[me]:focus
 let hint=g.players.length===2&&!socket?'2P　'+showKey(7,1)+' / '+showKey(6,1)+' 切换　'+showKey(4,1)+' 开火　F3 改键':''
 if(local.w===7)hint=showKey(10)+' 引爆自己的遥控雷'
 if(local.bag)hint=showKey(8)+' 使用背包　队友靠近按交互键领取'
 if(g.supplies.some(a=>dist(a,local)<g.params.pickup)&&!local.bag)hint='全满时按 '+showKey(9)+' 背箱'
 if(g.players.some(a=>a!==local&&a.bag&&dist(a,local)<g.params.reach))hint='按 '+showKey(9)+' 领取队友补给'
 if(g.clock<4)hint=(g.kit[local.w].auto?'按住连射 ':'开火 / 使用 ')+showKey(4)+'　'+showKey(5)+' 锁向　H 帮助　F3 操作设置'
 if(hint)text(hint,W/2,686,15)
 if(g.pause||g.over){
 rect(0,0,1200,750,'#07161cca')
 label(g.over?'防线失守':'已暂停',W/2,360,64,'white','center')
 label(g.over?'击杀 '+g.kills+'　 /　 '+(me?'等待房主重开':'Enter 再战')+'　 /　 Esc 返回':(socket?'房主正在调试':'按 P 继续'),W/2,420,22,colors[1],'center')
 }
}
requestAnimationFrame(frame)
