'use strict'
const Engine=(()=>{
const {gear,wavePlan,terrain,clamp,dist,defaults,names,checked}=typeof module==='undefined'?GameRules:require('./rules')
const nav=typeof module==='undefined'?Nav:require('./navigation')
function arena(opts={},config=defaults()){
 const {map=0,level=1,heroes=[0],difficulty=1,tiles=[]}=opts
 const players=heroes.map((hero,i)=>({i,hero,x:570+60*i,y:map===0?120:360,h:config.params.hp,dx:0,dy:1,w:0,ammo:Array(10).fill(0),bag:0,cd:0,hit:0,prev:0}))
 const g={map,difficulty,players,...terrain(map,tiles),wave:level,phase:'horde',clock:0,wait:1.2,rev:0,markId:0,kills:0,chain:0,time:0,score:0,z:[],marks:[],fx:[],blasts:[],cuts:[],shots:[],mines:[],fires:[],bombs:[],kit:[],practice:opts.practice||'',over:false,pause:false}
 if(g.start)for(const p of players)Object.assign(p,g.start[p.i])
 // Block a third body from squeezing abreast in a one- or two-cell passage.
 const lanes=new Set()
 if(map>=2)for(let y=20;y<g.height;y+=40)for(let x=15;x<g.width;x+=30){
  if(nav.solid(g,{x,y}))continue
  const closed=d=>x+d<0||x+d>g.width||nav.solid(g,{x:x+d,y})
  if((closed(-30)&&(closed(30)||closed(60)))||(closed(30)&&closed(-60)))lanes.add(Math.floor(x/30)+40*Math.floor(y/40))
 }
 Object.defineProperty(g,'lanes',{value:lanes})
 Object.defineProperty(g,'config',{writable:true,value:config})
 g.wait=config.params.waveWait
 apply(g,config)
 if(g.practice==='shot'&&g.kit[2])players[0].w=2
 return g
}
function equip(g,n){
 const kit=gear(g.config,g.unlocked?Infinity:n)
 for(let p of g.players){
  kit.forEach((v,i)=>{
   if(!v){p.ammo[i]=0;return}
   let old=g.kit[i]
   // Reserve ammunition survives expansion. New wall slots grant extra wall pieces.
   p.ammo[i]=old?Math.min(v.cap,p.ammo[i]+(i===3?Math.max(0,v.cap-old.cap):0)):v.cap
  })
  if(!kit[p.w])p.w=0
 }
 g.kit=kit
}
function apply(g,c){
 const previous=g.plan
 g.config=c;g.params=c.params
 g.plan=wavePlan(c,g.wave,g.difficulty,g.players.length)
 if(g.practice==='shot'&&g.wave===6)Object.assign(g.plan,{count:65,spawn:.12,...c.waves[g.wave]})
 if(g.practice==='boss'&&g.wave===4)g.plan.count=0
 if(g.phase==='horde')schedule(g,!previous)
 equip(g,g.wave-(g.phase==='clear'?0:1))
 for(let p of g.players)p.h=Math.min(p.h,c.params.hp)
 for(let a of g.z){
  const max=a.boss?g.plan.bossHp:g.plan.health
  a.h=Math.ceil(max*a.h/a.max);a.max=max
 }
 for(let w of g.walls)if(w.built&&g.kit[3]){
  w.hp=Math.ceil(w.hp*g.kit[3].dmg/w.max);w.max=g.kit[3].dmg
 }
}
function debug(g,action){
 if(action==='skip'){g.left=0;g.bossTimes=[];g.z=[];g.shots=[]}
 if(action==='all'){g.unlocked=true;equip(g,g.wave-1)}
 if(action==='full')for(let p of g.players){p.ammo=g.kit.map(v=>v?.cap||0);p.h=g.params.hp}
 if(action==='god')g.god=!g.god
}
function message(g,p,msg){p.note=msg;p.until=g.clock+1.25}
function supply(g,p,type){
 let pool=g.kit.map((v,i)=>i&&v&&p.ammo[i]<v.cap&&(i!==3||g.params.wallSupply)?i:0).filter(Boolean)
 const heal=Math.min(g.params.hp*g.params.boxHeal/100,Math.max(0,g.params.hp-p.h))
 p.h+=heal
 const note=heal?' 生命 +'+Number(heal.toFixed(1)):''
 if(!pool.length){if(heal)message(g,p,note);return !!heal}
 let id=pool[Math.floor(Math.random()*pool.length)],cap=g.kit[id].cap
 let amount=Math.min(cap-p.ammo[id],Math.ceil(cap*(type===2?g.params.bonus:g.params.refill)/100))
 p.ammo[id]+=amount;message(g,p,names[id]+' +'+amount+note)
 return true
}
function refreshBoxes(g,dt){
 for(const [i,a] of g.pads.entries()){
  const period=a.period||g.params.boxPeriod
  if(a.timer==null&&a.ready)continue
  if(a.ready){
   a.timer+=dt
   if(a.timer+1e-8<period)continue
  }
  const cells=[]
  for(let x=a.x;x<a.x+a.cols;x++)for(let y=a.y;y<a.y+a.rows;y++){
   const q={x:x*30+15,y:y*40+20}
   if(!nav.solid(g,q,1)&&!g.supplies.some(b=>dist(q,b)<15))cells.push(q)
  }
  if(cells.length){
   g.supplies.push({...cells[Math.floor(Math.random()*cells.length)],type:1,pad:i})
   a.ready=true;a.timer=null
  }
 }
}
function collect(g,p,press){
 if(press&4096&&p.bag){
  if(supply(g,p,p.bag))p.bag=0
  else message(g,p,'装备已满')
 }
 if(press&8192){
  const other=g.players.find(q=>q!==p&&q.h&&q.bag&&dist(q,p)<=g.params.reach)
  if(other&&supply(g,p,other.bag)){other.bag=0;return}
 }
 for(let i=g.supplies.length-1;i>=0;i--){
  const box=g.supplies[i]
  if(dist(box,p)>g.params.pickup||g.walls.some(w=>nav.inside(box,w)))continue
  if(!supply(g,p,box.type)){
   if(!(press&8192)||p.bag)continue
   p.bag=box.type;message(g,p,'已背起'+(box.type===2?'红魔箱':'普通箱'))
  }
  if(box.pad!=null)g.pads[box.pad].timer=0
  g.supplies.splice(i,1);break
 }
}
function spawn(g,boss=false,num=0,entry=null){
 const live=g.players.filter(p=>p.h)
 const field=nav.routes(g,true)
 let best=-Infinity,loc
 if(entry&&!nav.solid(g,entry,14))loc=entry
 if(!loc)for(const i of field.queue){
  const q=nav.at(i)
  if(nav.solid(g,q,14)||g.lanes.has(i)&&g.z.some(a=>dist(a,q)<25))continue
  const d=Math.min(...live.map(p=>dist(q,p)))
  const edge=q.y<=21||q.y>=g.height-21||q.x<16||q.x>g.width-16
  // Prefer open edges. For an enclosed custom room use its furthest reachable cells.
  let score=(edge?5000:0)+Math.random()*220+Math.min(d,550)*.35
  if(d<165)score-=450
  if(score>best){
   if(g.z.some(a=>dist(a,q)<(boss?105:28)))score-=200
   if(score>best){loc=q;best=score}
  }
 }
 if(!loc)return false
 const h=boss?g.plan.bossHp:g.plan.health
 if(!boss)g.lastEntry={x:loc.x,y:loc.y}
 g.z.push({...loc,h,max:h,boss,hit:0,attack:0,fire:g.params.bossFirst+num*g.params.stagger,burst:0})
 return true
}
function schedule(g,reset){
 const w=g.plan
 if(reset){
  g.waveStart=g.clock;g.sent=0;g.issued=0;g.delay=g.wait
  g.lastEntry=null
 }
 g.left=Math.max(0,w.count-g.sent)
 const length=w.duration||g.delay+Math.max(0,w.count-1)*w.spawn
 const first=Math.min(g.delay,length/Math.max(1,w.count))
 g.interval=w.duration?(length-first)/Math.max(1,w.count-1):w.spawn
 g.nextSpawn=(w.duration?first:g.delay)+g.sent*g.interval
 const slot=length/(w.bosses+1)
 g.bossTimes=[]
 for(let i=g.issued;i<w.bosses;i++){
  // Attach each red to the nearest regular spawn, never to an independent timer.
  const base=w.duration?first:g.delay
  const index=clamp(Math.round((slot*(i+1)-base)/(g.interval||1)),0,w.count-1)
  g.bossTimes.push(w.count?base+index*g.interval:0)
 }
}
function waves(g,dt){
 g.wait-=dt
 if(g.phase==='clear'){
  if(g.wait>0)return
  g.phase='horde';g.wave++;g.wait=g.params.nextWait
  for(let p of g.players)p.h=Math.min(g.params.hp,p.h?p.h+g.params.heal:g.params.revive)
  g.plan=wavePlan(g.config,g.wave,g.difficulty,g.players.length);schedule(g,true)
  return
 }
 const elapsed=g.clock-g.waveStart+1e-8
 if(g.left&&elapsed>=g.nextSpawn&&g.z.length<g.params.limit){
  if(spawn(g)){g.sent++;g.left--;g.nextSpawn+=g.interval}
 }
 while(g.bossTimes.length&&g.z.length<g.params.limit){
  const t=g.bossTimes[0]
  if(g.left&&(g.nextSpawn<=t+1e-8||!g.lastEntry))break
  if(t>elapsed&&g.left)break
  if(!spawn(g,true,g.issued,g.lastEntry))break
  g.bossTimes.shift();g.issued++;g.bossSince=g.clock
 }
 if(g.left||g.bossTimes.length||g.z.length)return
 g.phase='clear';g.wait=g.params.rest;g.shots=g.shots.filter(b=>!b.fireball)
 equip(g,g.wave)
 const rewards=g.config.rows.filter(r=>r[2]===g.wave).map(([name,stage])=>name+' '+stage)
 if(g.wave+1===g.params.pistolAuto)rewards.unshift('手枪 连射')
 g.reward=rewards.join('   ·   ')
}
function stride(a,ox,oy,dt,o){
 const x=a.x-ox,y=a.y-oy,d=Math.hypot(x,y)
 const goal=Math.atan2(a.dy,a.dx)
 a.yaw??=goal
 const delta=Math.atan2(Math.sin(goal-a.yaw),Math.cos(goal-a.yaw))
 a.yaw+=clamp(delta,-dt*o.turn,dt*o.turn)
 const moving=d>.01&&!a.pushed
 a.gait=(a.gait||0)+clamp((moving?1:0)-(a.gait||0),-dt*12,dt*16)
 if(moving){
  a.stride=((a.stride||0)+Math.min(d,dt*500)*(a.i!=null?.091/o.stride:.137/o.zStride))%(2*Math.PI)
  a.heading=Math.atan2(y,x)
 }
}

function step(g,inputs,dt){
 if(g.over||g.pause)return
 g.clock+=dt;refreshBoxes(g,dt)
 if((g.time-=dt)<=0)g.chain=0
 waves(g,dt)
 const P=g.players,Z=g.z,R=Math.random,o=g.params,w=g.plan
 function spark(a,color,n){
 for(let i=0;i<n;i++)g.fx.push({x:a.x,y:a.y,vx:R()*300-150,vy:R()*300-150,t:.12+R()*.25,color})
 }
 for(let f of g.fx){f.x+=f.vx*dt;f.y+=f.vy*dt;f.t-=dt}
 g.fx=g.fx.filter(f=>f.t>0)
 g.blasts=g.blasts.filter(f=>g.clock-f.start<f.life)
 // Only recent impact events travel over the network. Clients bake the stains.
 while(g.marks.length&&g.clock-g.marks[0].t>1.6)g.marks.shift()
 function mark(a,dead){
  const dir=Math.atan2(a.ky||0,a.kx||0),power=clamp(Math.hypot(a.kx||0,a.ky||0)*.087,10,43)
  const m={id:++g.markId,x:a.x,y:a.y,t:g.clock,dir,power}
  if(dead){
   m.v=a.friendly?0:o.points*(g.chain+1);m.friendly=a.friendly;m.boss=a.boss;m.big=a.big;m.fast=a.fast
   m.yaw=a.yaw??dir+Math.PI
   for(let i=1;i<=8;i++){
    let x=a.x+Math.cos(dir)*power*i/8,y=a.y+Math.sin(dir)*power*i/8
    if(x<10||x>g.width-10||y<12||y>g.height-12||g.walls.some(w=>Math.abs(x-w.x)<w.w+5&&Math.abs(y-w.y)<w.b+5)){
     m.power=power*(i-1)/8;break
    }
   }
  }
  g.marks.push(m)
 }
 function wound(a,damage,dx,dy,force,v){
  if(v?.burn&&v.seconds){a.burn=v.burn;a.burnTime=v.seconds}
  if(a.h<=0)return
  a.h-=damage;a.hit=.102
  let factor=a.boss?.49:a.big?.67:1
  a.kx=clamp((a.kx||0)*.6+dx*force*factor,-560,560)
  a.ky=clamp((a.ky||0)*.6+dy*force*factor,-560,560)
  if(a.h>0&&(!a.bled||g.clock-a.bled>.09)){mark(a,false);a.bled=g.clock}
 }
 function blast(center,radius,damage){
  for(let a of Z){
   let d=dist(a,center)
   if(d<radius)wound(a,damage,(a.x-center.x)/(d||1),(a.y-center.y)/(d||1),470)
  }
 }

 function hurt(p,amount,stun){
  if(!p.h||p.hit>0||g.god||amount<=0)return
  p.h=Math.max(0,p.h-amount);p.hit=o.safe
  if(stun&&!(p.guardUntil>g.clock)){
   p.stunUntil=g.clock+stun;p.guardUntil=p.stunUntil+o.guard
  }
  if(!p.h&&p.bag){g.supplies.push({x:p.x,y:p.y,type:p.bag});p.bag=0}
  spark(p,'#ffad47',5)
 }
 function explode(a,id){
  const v=g.kit[id]||{dmg:g.config.rows.find(r=>r[0]===names[id])[5]}
  let radius=[o.barrelR,o.grenR,o.mineR,o.remoteR,o.rocketR][id-4]
  blast(a,radius,v.dmg)
  g.blasts.push({x:a.x,y:a.y,r:radius,start:g.clock,life:o.blastTime})
  g.boom=g.clock
  if(v.burn&&v.seconds)g.fires.push({x:a.x,y:a.y,r:radius*o.flame,t:v.seconds,dps:v.burn})
  for(let p of P)if(dist(a,p)<radius*.78)hurt(p,v.dmg*o.self,0)
  for(let d of [...g.drums])if(dist(a,d)<radius)barrel(d)
 }
 function barrel(d){
  let i=g.drums.indexOf(d);if(i<0)return
  g.drums.splice(i,1);g.rev++;explode(d,4)
 }
 function wallHit(a,damage){
  if(a.built&&(a.hp-=damage)<=0){
   g.walls.splice(g.walls.indexOf(a),1);g.rev++;spark(a,'#ffda83',10)
  }
 }
 function ray(p,angle,v,laser){
  let dx=Math.cos(angle),dy=Math.sin(angle),reach=laser?1500:o.range,block
  if(laser)reach=Math.min(reach,dx>0?(g.width-p.x)/dx:dx<0?-p.x/dx:Infinity,dy>0?(g.height-p.y)/dy:dy<0?-p.y/dy:Infinity)
  for(let a of g.walls){
   if(nav.exempt(p,a))continue
   let x=a.x-p.x,y=a.y-p.y
   let x1=(x-a.w)/(dx||1e-9),x2=(x+a.w)/(dx||1e-9),y1=(y-a.b)/(dy||1e-9),y2=(y+a.b)/(dy||1e-9)
   let d=Math.max(0,Math.min(x1,x2),Math.min(y1,y2))
   if(d<=Math.min(Math.max(x1,x2),Math.max(y1,y2))&&d<reach){reach=d;block=a}
  }
  let list=[]
  for(let a of [...g.drums,...Z]){
   if(a.h<=0||nav.exempt(p,a))continue
   let x=a.x-p.x,y=a.y-p.y,f=x*dx+y*dy,l=x*dy-y*dx,r=a.boss?22:16
   if(f<0||Math.abs(l)>r)continue
   let d=Math.max(0,f-Math.sqrt(r*r-l*l))
   if(d<reach)list.push({a,d})
  }
  let left=laser?o.laser:1
  for(let {a,d} of list.sort((u,v)=>u.d-v.d)){
   if(a.h==null){barrel(a);left=0}
   else{wound(a,v.dmg,dx,dy,laser?220:clamp(515-d*.52,230,495)*o.push,v);left--}
   if(!left){reach=d;break}
  }
  if(block&&left)wallHit(block,o.wallHit*v.dmg)
  if(laser&&v.cut&&reach>0&&o.heatDps){
   g.cuts.push({x:p.x,y:p.y,dx,dy,length:reach,width:o.heatWidth,life:o.heatTime,t:o.heatTime,dps:o.heatDps})
  }
  g.shots.push({x:p.x+dx*reach,y:p.y+dy*reach,sx:p.x+p.dx*25,sy:p.y+p.dy*25,t:.106,pellet:true,laser})
 }
 function use(p){
  const id=p.w,v=g.kit[id]
  if(id&&!p.ammo[id]){message(g,p,'已用完 · 切换装备');return}
  let angle=Math.atan2(p.dy,p.dx),x=p.x+43*p.dx,y=p.y+43*p.dy
  if([3,4,6,7].includes(id)){
   const a=nav.spot(g,p)
   if(!a.valid)return message(g,p,'此格已占用')
   if(id===3)g.walls.push({...a,hp:v.dmg,max:v.dmg})
   else if(id===4)g.drums.push({x:a.x,y:a.y,w:15,b:20,pass:a.pass,placed:true})
   else g.mines.push({x:a.x,y:a.y,id,owner:p.i})
   g.rev++
  }else if(id===5){
   let aim=landing(g,p)
   if(!aim)return message(g,p,'无可用落点')
   g.bombs.push({x:p.x,y:p.y,tx:aim.x,ty:aim.y,t:0})
  }else if(id===2){
   let step=o.spread*Math.PI/180/Math.max(1,o.pellets-1)
   for(let i=0;i<o.pellets;i++)ray(p,angle+step*(i-(o.pellets-1)/2+(R()-.5)*.56),v,false)
  }else{
   let best=o.aim*Math.PI/180
   for(let a of Z){
    let d=Math.atan2(a.y-p.y,a.x-p.x)-Math.atan2(p.dy,p.dx)
    d=Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))
    if(d<best&&nav.clear(g,p,a,0)){best=d;angle=Math.atan2(a.y-p.y,a.x-p.x)}
   }
   if(id===9)ray(p,angle,v,true)
   else{
    const speed=id===8?o.rocket:o.bullet
    g.shots.push({bypass:[...g.walls,...g.drums].filter(a=>nav.exempt(p,a)).map(a=>[a.x,a.y]),x:p.x,y:p.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,r:id===8,burn:v.burn,seconds:v.seconds,dmg:v.dmg,t:1500/speed})
   }
  }
  if(id)p.ammo[id]--
  p.flash=g.clock;p.cd=v.cd+Math.max(-dt,p.cd)
 }
 for(let p of P){
  if(!p.h)continue
  p.hit-=dt;p.cd-=dt
  const held=inputs[p.i]||0,k=p.stunUntil>g.clock?0:held,press=k&~p.prev
  p.prev=held
  let x=(k&1)-((k>>1)&1),y=((k>>2)&1)-((k>>3)&1),l=Math.hypot(x,y),ox=p.x,oy=p.y
  if(l){
   if(!(k&32)){p.dx=x/l;p.dy=y/l}
   nav.move(g,p,x/l*o.run*dt,y/l*o.run*dt)
  }
  stride(p,ox,oy,dt,o)
  if(press&192)do{p.w=(p.w+(press&64?1:9))%10}while(!g.kit[p.w])
  const slot=((k>>8)&15)-1
  if(g.kit[slot])p.w=slot
  collect(g,p,press)
  if(press&16384)for(let m of [...g.mines])if(m.id===7&&m.owner===p.i){
   g.mines.splice(g.mines.indexOf(m),1);explode(m,7)
  }
  if(p.h&&p.cd<=0&&((g.kit[p.w].auto?k:press)&16))use(p)
 }
 for(let m of [...g.mines])if(m.id===6&&Z.some(a=>a.h>0&&dist(m,a)<o.trigger)){
  g.mines.splice(g.mines.indexOf(m),1);explode(m,6)
 }
 g.bombs=g.bombs.filter(b=>{
  b.t+=dt/o.fuse
  if(b.t<1)return true
  explode({x:b.tx,y:b.ty},5);return false
 })
 g.fires=g.fires.filter(f=>{
  for(let a of Z)if(a.h>0&&dist(f,a)<f.r)a.h-=dt*f.dps
  return (f.t-=dt)>0
 })
 // A crossing takes only the strongest strip's damage, even under held fire.
 if(g.cuts.length){
  for(const a of Z){
   let amount=0
   for(const f of g.cuts){
    const x=a.x-f.x,y=a.y-f.y,u=x*f.dx+y*f.dy
    if(u>=0&&u<=f.length&&Math.abs(x*f.dy-y*f.dx)<=f.width/2+12)
     amount=Math.max(amount,f.dps*Math.min(f.t,dt))
   }
   if(amount>0&&a.h>0){a.h-=amount;a.hit=.055}
  }
  g.cuts=g.cuts.filter(f=>(f.t-=dt)>0)
 }
 for(let b of g.shots){
  if(b.pellet){b.t-=dt;continue}
  const travel=Math.min(dt,b.t)
  let sub=Math.ceil(Math.hypot(b.vx,b.vy)*travel/8)
  for(let j=0;j<sub&&b.t>0;j++){
   b.x+=b.vx*travel/sub;b.y+=b.vy*travel/sub
   if(b.x<0||b.y<0||b.x>g.width||b.y>g.height){b.t=0;break}
   const allowed=a=>!b.bypass?.some(([x,y])=>x===a.x&&y===a.y)
   let wall=g.walls.find(a=>allowed(a)&&nav.inside(b,a))
   if(wall){wallHit(wall,b.fireball?o.fireHit:b.dmg*o.wallHit);b.t=0}
   else{
    let d=g.drums.find(a=>allowed(a)&&dist(a,b)<16)
    if(d){barrel(d);b.t=0}
    else if(b.fireball){
     const target=Z.find(a=>!a.boss&&a.h>0&&dist(a,b)<18)
     if(target&&o.friendly>0){
      wound(target,w.damage*o.friendly/100,b.vx/o.fireSpeed,b.vy/o.fireSpeed,220)
      if(target.h<=0)target.friendly=true
      b.t=0;break
     }
     let p=P.find(a=>a.h&&dist(a,b)<21)
     if(p){hurt(p,w.damage,w.stop);b.t=0}
    }else{
     let z=Z.find(a=>a.h>0&&dist(a,b)<(a.boss?24:19))
     if(z){if(!b.r)wound(z,b.dmg,b.vx/o.bullet,b.vy/o.bullet,175,b);b.t=0}
    }
   }
   if(!b.t&&b.r)explode(b,8)
  }
  b.t-=dt
 }
 g.shots=g.shots.filter(b=>b.t>0)

 for(let a of Z){
  if(a.burnTime>0){a.h-=a.burn*Math.min(dt,a.burnTime);a.burnTime-=dt}
  if(a.h<=0){
   mark(a,true);if(!a.friendly){g.kills++;g.chain++;g.score+=g.chain*o.points;g.time=o.chain}
   if(R()*100<(a.boss?o.rare:o.drop))g.supplies.push({x:a.x,y:a.y,type:a.boss?2:1})
   continue
  }
  a.hit-=dt;a.attack-=dt
  const p=P.filter(p=>p.h).sort((u,v)=>dist(a,u)-dist(a,v))[0]
  if(!p)continue
  const dest=nav.target(g,a,p),d=dist(a,p),ox=a.x,oy=a.y
  let ang=Math.atan2(dest.y-a.y,dest.x-a.x),speed=w.speed
  a.pushed=Math.hypot(a.kx||0,a.ky||0)>38
  if(a.boss){
   const sight=d<=o.bossRange&&nav.clear(g,a,p,0,true)
   if(!sight&&(a.charge||a.burst)){a.charge=false;a.burst=0;a.fire=o.charge}
   a.fire-=dt
   if(!a.burst&&!a.charge&&a.fire<=o.charge&&sight){a.charge=true;a.aim=Math.atan2(p.y-a.y,p.x-a.x);a.fire=o.charge}
   if(a.charge||a.burst){
    ang=a.aim;speed=0
    if(a.fire<=0){
     if(!a.burst){a.burst=o.burst;a.charge=false}
     g.shots.push({x:a.x,y:a.y,vx:o.fireSpeed*Math.cos(ang),vy:o.fireSpeed*Math.sin(ang),t:o.fireRange/o.fireSpeed,born:g.clock,fireball:true})
     a.burst--;a.fire=a.burst?o.spacing:Math.max(o.charge,w.period-o.spacing*(o.burst-1))
    }
   }else if(sight&&d<=o.fireRange){
    ang=Math.atan2(p.y-a.y,p.x-a.x);speed=d<Math.min(o.bossRange,o.fireRange)*.55?-w.bossSpeed*.55:0
   }else speed=w.bossSpeed
  }else if(d<o.meleeRange&&nav.clear(g,a,p,0)){
   speed=0
   if(!a.pushed&&a.attack<=0){hurt(p,w.bite,w.stun);a.attack=w.attack}
  }
  a.dx=Math.cos(ang);a.dy=Math.sin(ang)
  let dx=a.dx*speed,dy=a.dy*speed
  if(a.pushed){dx=a.kx;dy=a.ky;a.kx*=Math.exp(-dt*13);a.ky*=Math.exp(-dt*13)}
  else a.kx=a.ky=0
  for(let other of Z){
   if(other===a||other.h<=0)continue
   let x=a.x-other.x,y=a.y-other.y,s=x*x+y*y
   if(!s&&a.boss&&!other.boss){dx+=75;dy+=50}
   if(s>0&&s<28*28){let f=(28/Math.sqrt(s)-1)*5;dx+=x*f;dy+=y*f}
  }
  nav.move(g,a,dx*dt,dy*dt);stride(a,ox,oy,dt,o)
 }
 g.z=Z.filter(a=>a.h>0);g.over=P.every(p=>p.h<=0)
}
function landing(g,p){
 for(let r=g.params.throwDist;r>=32;r-=8){
  let pos={x:clamp(p.x+r*p.dx,10,g.width-10),y:clamp(p.y+r*p.dy,10,g.height-10)}
  if(!g.walls.some(a=>nav.inside(pos,a)))return pos
 }
}
return {arena,step,apply,debug,gear,equip,supply,landing}
})()
if(typeof module!=='undefined')module.exports=Engine
