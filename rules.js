'use strict'
const sheetRows=typeof module==='undefined'?LEVELS:require('./levels')
const names=[...new Set(sheetRows.map(r=>r[0]))]
const maps=['窄道 · TIGHT','霜港货场','自建地图','双闸长廊']
const modes=['轻松','标准','困难','噩梦']
const heroes=[['巡岸员','#078479','#54e3cc'],['焊工','#cf6b25','#ffbc52'],['信使','#6357ac','#cab0ff'],['雪卫','#375a88','#9bd4ff']]
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
// 表头、默认值、可调范围、步长。客户端和房主服务器共用同一份限制。
const groups={
 '角色与节奏':{
 zoom:['单人及联机视角倍率',1.54,1,2.3,.01],turn:['转身速度 / 弧度每秒',34,4,100],stride:['玩家步幅倍率',1,.3,3,.05],zStride:['敌人步幅倍率',1,.3,3,.05],
 hp:['生命上限',100,1,5000],run:['移动速度',240,50,500],heal:['过关回血',35,0,5000],revive:['复活生命',35,1,5000],
 guard:['恢复后免控秒数',1.6,.35,15,.05],safe:['受伤保护秒数',.75,.15,6,.05],rest:['过关间隔 / 秒',2.6,.3,30,.1],chain:['连杀窗口 / 秒',3.5,.1,60,.1],points:['击杀基础分',100,1,10000],
 pair:['双人尸群倍率',1.7,.1,5,.1],pairBoss:['双人红魔生命倍率',1.55,.1,6,.05],
 easy:['轻松难度倍率',.7,.1,4,.05],normal:['标准难度倍率',1,.1,4,.05],hard:['困难难度倍率',1.35,.1,4,.05],night:['噩梦难度倍率',1.8,.1,6,.05]},
 '补给与防线':{
 drop:['普通掉落 %',10,0,100,.1],rare:['红魔掉落 %',100,0,100,.1],refill:['普通箱补充 %',50,1,100],bonus:['红魔箱补充 %',100,1,100],
 pickup:['拾取半径',33,12,110],reach:['队友交互半径',80,30,200],wallHit:['子弹对墙倍率',1,.1,100,.1],fireHit:['火球对墙伤害',3,1,1000],
 wallSupply:['墙进补给池 0关 1开',0,0,1],deploy:['放置间隔 / 秒',.35,.05,5,.05]},
 '枪械与爆炸':{
 pellets:['每枪霰弹数',5,1,24],spread:['霰弹总角度',20,0,100],range:['霰弹距离',655,50,1600],push:['霰弹击退倍率',1,0,5,.1],
 bullet:['子弹速度',900,100,1500],rocket:['火箭速度',530,100,1300],laser:['激光穿透数',8,1,99],aim:['辅助瞄准角度',12,0,45],
 barrelR:['油桶爆炸半径',149,20,400],grenR:['手雷爆炸半径',126,20,400],mineR:['地雷爆炸半径',118,20,400],remoteR:['遥控雷爆炸半径',148,20,400],rocketR:['火箭爆炸半径',128,20,400],
 throwDist:['手雷投距',194,50,550],fuse:['手雷飞行秒数',.67,.2,3,.01],trigger:['踩雷触发距离',35,8,120],flame:['火焰半径倍率',.7,.2,2,.05],self:['爆炸对玩家倍率',1,0,5,.1]},
 '刷怪与攻击':{
 waveWait:['首批等待 / 秒',1.2,0,15,.1],nextWait:['后续关首批等待 / 秒',1,0,15,.1],
 spawnBase:['刷怪基础间隔',.8,.05,30,.01],spawnAdd:['每关刷怪间隔缩短',.04,0,3,.01],spawnMin:['最短刷怪间隔',.15,.05,10,.01],
 zHealth:['普通生命',2,1,500],bite:['近战伤害',8,0,500],meleeRange:['近战距离',32,16,100],attack:['近战间隔',1.35,.1,20,.05],stun:['近战停顿',.1,0,.6,.01],
 bossHp:['红魔基础生命',12,1,3000],bossHpAdd:['红魔每关增加生命',2,0,100],bossHpMax:['红魔生命增量上限',40,0,3000],bossSpeed:['红魔移速',78,0,400],damage:['火球伤害',9,0,500],stop:['火球停顿',.16,0,.6,.01],
 limit:['同时在场上限',60,1,150],bossStep:['红魔每几关增加',3,1,100],bossCap:['红魔数量上限',5,1,30],
 burst:['每轮火球数',3,1,12],spacing:['火球间隔 / 秒',.145,.06,2,.005],charge:['蓄力 / 秒',.38,.1,3,.01],
 fireSpeed:['火球速度',246,50,900],bossFirst:['首轮等待 / 秒',1.1,.2,10,.1],stagger:['红魔错峰 / 秒',.34,0,3,.01],bossRange:['红魔开火距离',120,20,1200],
 zBase:['尸群基础数量',4,0,300],zAdd:['每关新增数量',3,0,100],baseSpeed:['普通基础移速',56,10,350],speedAdd:['每关移速增量',.5,0,30,.5],speedCap:['普通移速上限',80,20,420],
 fireBase:['初始发射周期 / 秒',3.05,.2,20,.05],fireAdd:['每关缩短 / 秒',.105,0,3,.005],fireMin:['最短周期 / 秒',1.4,.2,10,.05]}
}
const fields=Object.assign({},...Object.values(groups))
const timing={
 duration:['刷怪时长秒数（0 自动）',0,0,3600,.1],

}
Object.assign(groups['刷怪与攻击'],timing)
Object.assign(fields,timing,{pistolAuto:['手枪连射起始关',2,1,9999]})
groups['枪械与爆炸'].pistolAuto=fields.pistolAuto
Object.assign(fields,{friendly:['火球对普通僵尸伤害 %',100,0,500],boxHeal:['每箱回血 %',10,0,100,.1],boxPeriod:['定时补给周期 / 秒',30,1,3600,.5]})
Object.assign(fields,{
 fireRange:['火球最大射程',120,10,2400],
 heatWidth:['余热带宽度',24,2,120],heatTime:['余热持续秒数',1.6,.1,8,.1],heatDps:['余热每秒伤害',8,0,200,.5],
 blastTime:['爆炸动画秒数',.95,.3,2.5,.05],shake:['爆炸震动强度',3,0,10,.5]
})
function editable(r,j){
 return j>=2&&!(j===3&&r[0]==='手枪')&&!(j>5&&r[0]==='墙壁')
}
const waveFields={
 count:['普通数量',0,0,1000],speed:['普通移速',0,5,500,.01],health:['普通生命',0,1,500],spawn:['刷怪间隔',0,.05,30,.01],
 ...timing,
 bite:['近战伤害',0,0,500],attack:['近战间隔',0,.1,20,.05],stun:['近战停顿',0,0,.6,.01],
 bosses:['红魔数量',0,0,30],bossHp:['红魔生命',0,1,8000],bossSpeed:['红魔移速',0,0,400],period:['发射周期',0,.2,30,.005],damage:['火球伤害',0,0,500],stop:['火球停顿',0,0,.6,.01]}
function defaults(){
 return {rows:sheetRows.map(r=>r.slice()),params:Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v[1]])),waves:{}}
}
function checked(x){
 const c=defaults()
 function num(v,[label,,min,max,step=1]){
  if(!Number.isFinite(v)||v<min||v>max||(step===1&&!Number.isInteger(v)))throw Error(label+' 范围 '+min+'–'+max)
  return v
 }
 for(let k in fields)if(k in x.params)c.params[k]=num(x.params[k],fields[k])
 for(let n of Object.keys(x.waves)){
  if(!/^[1-9]\d{0,3}$/.test(n))throw Error('单关编号 1–9999')
  let row=c.waves[n]={}
  for(let k in waveFields)if(x.waves[n][k]!=null)row[k]=num(x.waves[n][k],waveFields[k])
 }
 let prev={}
 c.rows.forEach((row,i)=>{
  const label=row[0]+' '+row[1]
  for(let j=2;j<8;j++)if(editable(row,j)){
   const v=x.rows[i][j]
   if(v==null&&(row[j]==null||j>2&&row[0]===c.rows[i-1]?.[0])){row[j]=null;continue}
   row[j]=num(v,[label,0,j===2?0:j===4?.04:j===3?1:j===5?1:0,j===4?60:9999,j===2||j===3?1:.001])
  }
  if(row[2]<=(prev[row[0]]??-1)||(!i&&row[2]!==0))throw Error(label+' 关卡应递增，手枪从 0 开始')
  prev[row[0]]=row[2]
 })
 return c
}
function wavePlan(config,n,difficulty=1,players=1){
 const p=config.params,m=p[['easy','normal','hard','night'][difficulty]]
 const w={count:Math.ceil((p.zBase+n*p.zAdd)*m*(players>1?p.pair:1)),speed:Math.min(p.speedCap,p.baseSpeed*Math.sqrt(m)+(n-1)*p.speedAdd),health:p.zHealth,
 spawn:Math.max(p.spawnMin,p.spawnBase-n*p.spawnAdd)/Math.sqrt(m),bite:p.bite,attack:p.attack,stun:p.stun,
 bosses:Math.min(p.bossCap,1+Math.floor((n-1)/p.bossStep)),bossHp:Math.ceil((p.bossHp+Math.min(n*p.bossHpAdd,p.bossHpMax))*m*(players>1?p.pairBoss:1)),bossSpeed:p.bossSpeed,
 period:Math.max(p.fireMin,p.fireBase-(n-1)*p.fireAdd)/Math.sqrt(m),damage:p.damage,stop:p.stop}
 w.duration=p.duration
 for(let [k,[,,min,max]] of Object.entries(waveFields))w[k]=clamp(w[k],min,max)
 return Object.assign(w,config.waves[n])
}
function gear(config,cleared){
 const out=names.map(()=>null)
 for(let [name,stage,l,cap,cd,damage,burn,seconds] of config.rows){
  if(l>cleared)continue
  let i=names.indexOf(name),v=out[i]??={cap:0,cd:config.params.deploy,dmg:0,burn:0,seconds:0,auto:false}
  if(typeof cap==='number')v.cap=cap
  if(cd!=null)v.cd=cd
  if(damage!=null)v.dmg=damage
  if(burn!=null)v.burn=burn
  if(seconds!=null)v.seconds=seconds
  if(stage==='余热切割')v.cut=true
  v.auto=i===0?cleared+1>=config.params.pistolAuto:[1,2,8,9].includes(i)
 }
 return out
}
// Rectangles use [material, left, top, columns, rows, optional period].
function corridor(){
 return {cols:26,rows:30,items:[
  [0,0,0,3,30],[0,23,0,3,30],
  [0,3,0,5,5],[0,4,5,8,3],[0,8,9,4,3],
  [0,3,12,1,4],[0,6,12,5,4],[0,8,16,5,6],
  [0,3,21,2,5],[0,7,22,4,4],
  [0,17,0,6,5],[0,16,5,7,4],[0,16,9,3,4],
  [0,19,11,1,2],[0,21,11,2,3],[0,18,15,4,3],
  [0,17,18,6,2],[0,18,20,3,6],
  ...[[11,1],[4,9],[20,10],[4,17],[13,26]].map(([x,y])=>[2,x,y,1,1])
 ]}
}
function layout(data){
 if(!data||!Number.isInteger(data.rows)||!Number.isInteger(data.cols)||!Array.isArray(data.items))throw Error('无效地图')
 const cols=clamp(data.cols,12,40),rows=clamp(data.rows,12,96)
 const walls=[],drums=[],supplies=[],pads=[],occupied=new Set()
 for(const item of data.items.slice(0,500)){
  if(!Array.isArray(item)||item.length<5||!item.every(Number.isInteger))throw Error('无效地块')
  const [kind,x,y,w,h,period=0]=item
  if(kind<0||kind>4||x<0||y<0||w<1||h<1||x+w>cols||y+h>rows||period<0||period>3600)throw Error('地块超出地图')
  for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
   if(occupied.has(j*40+i))throw Error('地块重叠')
   occupied.add(j*40+i)
  }
  const pos={x:(x+w/2)*30,y:(y+h/2)*40}
  if(kind===0||kind===3)walls.push({...pos,w:w*15,b:h*20,door:kind===3})
  if(kind===1)drums.push(pos)
  if(kind===2)pads.push({x,y,cols:w,rows:h,period})
  if(kind===4)supplies.push({...pos,type:1})
 }
 const middle=Math.floor(cols/2),cy=Math.floor(rows/2),options=[]
 for(let y=0;y<rows;y++)for(let x=0;x<cols-1;x++){
  if(!occupied.has(y*40+x)&&!occupied.has(y*40+x+1))options.push({x,y,d:Math.abs(x+1-middle)+Math.abs(y-cy)})
 }
 if(!options.length)throw Error('请留出相邻两格供玩家出生')
 const {x,y}=options.sort((a,b)=>a.d-b.d)[0]
 const start=[0,1].map(i=>({x:(x+i+.5)*30,y:y*40+20}))
 return {width:cols*30,height:rows*40,walls,drums,supplies,pads,start}
}
function terrain(map,tiles=[]){
 if(map===3){
  const room=layout(corridor())
  room.start=[{x:405,y:580},{x:435,y:580}]
  return room
 }
 if(map===2&&!Array.isArray(tiles))return layout(tiles)
 const walls=[],drums=[],supplies=[]
 if(map===0){
  for(const [column,row,span] of [[4,1,2],[12,1,2],[17,1,2],[5,2,2],[13,2,2],[1,3,2],[4,3,2],[12,3,2],[16,3,2],[6,4,3],[10,4,3],[4,5,3],[12,5,2],[1,6,2],[5,6,2],[11,6,2],[15,6,2],[4,7,2],[13,7,2]]){
   walls.push({x:(column+span/2)*60,y:row*80+40,w:span*30,b:40})
  }
  for(let y of [50,742])for(let x of [466,600,728])drums.push({x,y})
  for(let [x,y] of [[442,239],[172,420],[945,508],[596,616]])supplies.push({x,y,type:1})
 }else if(map===1){
  for(let [x,y] of [[220,285],[310,610],[420,160],[780,635],[990,505],[875,190],[973,220]])drums.push({x,y})
 }else{
  for(let v of new Set(tiles)){
   let col=v%20,row=Math.floor(v%200/20)
   if(!Number.isInteger(v)||v<0||v>=600||((row===4||row===5)&&col>=7&&col<=12))continue
   const pos={x:col*60+30,y:row*80+40}
   if(v<200)walls.push({...pos,w:30,b:40})
   else if(v<400)drums.push(pos)
   else supplies.push({...pos,type:1})
  }
 }
 return {walls,drums,supplies,width:1200,height:800,pads:[]}
}
const GameRules={editable,corridor,layout,names,maps,modes,heroes,clamp,dist,groups,fields,waveFields,defaults,checked,wavePlan,gear,terrain}
if(typeof module!=='undefined')module.exports=GameRules
