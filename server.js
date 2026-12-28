'use strict'
const {WebSocketServer}=require('ws'),http=require('http'),fs=require('fs'),crypto=require('crypto')
const {checked,defaults,layout}=require('./rules'),Engine=require('./game')
const settings=require('./settings')
const rooms=new Map()
const server=http.createServer((req,res)=>{
 const file=req.url.split('?')[0].slice(1)||'index.html'
 if(['game-defaults','maps','controls'].includes(file))return settings.save(req,res,file)
 if(!['index.html','style.css','levels.js','rules.js','navigation.js','game.js','ui.js','client.js','editor.js','controls.js','dev.js'].includes(file)){
  res.writeHead(404);return res.end()
 }
 res.setHeader('Content-Type',(file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html')+'; charset=utf-8')
 res.setHeader('Cache-Control','no-store')
 fs.readFile(__dirname+'/'+file,(err,data)=>{
  if(err){res.writeHead(404);return res.end()}
  if(file==='index.html'){
   const writable=settings.local(req)
   const personal=writable?{maps:settings.read('maps'),controls:settings.read('controls')}:{}
   const state=JSON.stringify({...settings.read(),writable,...personal}).replaceAll('<','\\u003c')
   data=data.toString().replace('type="application/json">{}</script>',()=> 'type="application/json">'+state+'</script>')
  }
  res.end(data)
 })
})
function send(s,msg){if(s.readyState===1)s.send(JSON.stringify(msg))}
function lobby(r){
 r.users.forEach((s,i)=>send(s,{lobby:true,code:r.code,me:i,map:r.map,difficulty:r.difficulty,ready:r.ready,heroes:r.heroes}))
}
function state(r){
 const json=JSON.stringify({game:r.game})
 for(let s of r.users)if(s.readyState===1&&s.bufferedAmount<128000)s.send(json)
}
function start(r,level=1){
 r.game=Engine.arena({map:r.map,tiles:r.tiles,difficulty:r.difficulty,heroes:r.heroes,level},r.config)
 r.keys=[0,0];r.queue=[0,0];state(r)
}
const index=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max?n:0
new WebSocketServer({server,maxPayload:1024*1024}).on('connection',s=>{
 let room,i
 s.on('error',()=>s.terminate())
 s.on('message',buf=>{
  try{
   let m=JSON.parse(buf)
   if(!room){
    if(m.type==='create'){
     let code
     do{code=String(crypto.randomInt(100000,1000000))}while(rooms.has(code))
     room={code,users:[],map:0,difficulty:1,heroes:[],ready:[false,false],config:checked(m.config||defaults())}
     rooms.set(code,room)
    }else{
     const r=rooms.get(m.code)
     if(!r||r.users.length!==1||r.game)return s.close(4001)
     room=r
    }
    i=room.users.length;room.users.push(s);room.heroes.push(index(m.hero,3));lobby(room);return
   }
   const r=room
   if(!r.game){
    if(!i&&m.type==='settings'){
     if(m.map===2&&!Array.isArray(m.tiles))layout(m.tiles)
     r.map=index(m.map,3);r.difficulty=index(m.difficulty,3)
     r.tiles=Array.isArray(m.tiles)?m.tiles.filter(Number.isInteger).slice(0,120):m.tiles||[]
     r.ready=[false,false]
    }
    if(m.type==='hero'){r.heroes[i]=index(m.hero,3);r.ready[i]=false}
    if(m.type==='ready')r.ready[i]=!!m.value
    if(r.users.length===2&&r.ready.every(Boolean))start(r)
    else lobby(r)
    return
   }
   if(m.type==='keys'){
    let k=m.value&32767
    r.queue[i]|=k&~r.keys[i];r.keys[i]=k
   }
   if(!i){
    if(m.type==='retry'&&r.game.over)start(r)
    if(m.type==='pause'){r.game.pause=!!m.value;r.keys=[0,0];r.queue=[0,0];state(r)}
    if(m.type==='config'){r.config=checked(m.config);Engine.apply(r.game,r.config);state(r)}
    if(m.type==='debug'){
     if(m.action==='jump'&&index(m.level,9999))start(r,m.level)
     else Engine.debug(r.game,m.action)
     state(r)
    }
   }
  }catch{send(s,{error:'配置或消息格式无效'})}
 })
 s.on('close',()=>{
  if(room&&rooms.get(room.code)===room){
   rooms.delete(room.code);for(let u of room.users)if(u!==s)u.close(4002)
  }
 })
})
setInterval(()=>{
 for(let r of rooms.values())if(r.game&&!r.game.pause&&!r.game.over){
  Engine.step(r.game,r.keys.map((k,i)=>k|r.queue[i]),1/60)
  r.queue=[0,0];Engine.step(r.game,r.keys,1/60);state(r)
 }
},1000/30)
server.listen(process.env.PORT||8792,'0.0.0.0',()=>{
 for(let list of Object.values(require('os').networkInterfaces()))for(let a of list)
  if(a.family==='IPv4')console.log('http://'+a.address+':'+server.address().port)
})
