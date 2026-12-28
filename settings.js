'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {defaults,checked,layout}=require('./rules')
const folder=path.join(__dirname,'config')
function filename(kind){
 if(!['game-defaults','maps','controls'].includes(kind))throw Error('未知配置')
 return path.join(folder,kind+'.json')
}
function validate(kind,data){
 if(kind==='game-defaults')return checked(data)
 if(kind==='maps'){
  const {library,last}=data
  if(!library||Array.isArray(library)||typeof library!=='object')throw Error()
  for(const [name,sheet] of Object.entries(library)){
   if(!name.trim()||name.length>80)throw Error()
   layout(sheet)
  }
  if(last)layout(last)
  return {library,last}
 }
 if(!Array.isArray(data.players)||data.players.length!==2)throw Error()
 for(const p of data.players){
  if(!Number.isInteger(p.device)||p.device< -1||p.device>3||!Number.isFinite(p.dead)||p.dead<.1||p.dead>.75)throw Error()
  for(const k of ['keyboard','alt','pad']){
   if(!Array.isArray(p[k])||p[k].length!==21)throw Error()
   if(!p[k].every(v=>k==='pad'?Number.isInteger(v)&&v>=-1&&v<256:typeof v==='string'&&/^[a-zA-Z0-9]{0,40}$/.test(v)))throw Error()
  }
 }
 return {players:data.players}
}
// Match by weapon, upgrade type and occurrence, so a new row for one
// weapon cannot shift another weapon's saved values.
function keyed(rows){
 const counts=new Map()
 return rows.map(row=>{
  const name=JSON.stringify(row.slice(0,2)),i=counts.get(name)||0
  counts.set(name,i+1)
  return [name+i,row]
 })
}
function migrate(data){
 if(data.version!==1||!Array.isArray(data.rows)||!data.rows.length||!data.params||!data.waves)throw Error('不支持的配置格式')
 const base=defaults(),saved=new Map(keyed([...data.rows].sort((a,b)=>a[2]-b[2])))
 const rows=keyed(base.rows).map(([id,row])=>{
  const old=saved.get(id)
  return old?row.map((v,i)=>i<2||i>=old.length?v:old[i]):row
 })
 return checked({params:data.params,rows,waves:data.waves})
}
function read(kind='game-defaults'){
 const file=filename(kind)
 try{
  const bytes=fs.readFileSync(file)
  const saved=JSON.parse(bytes.toString('utf8'))
  if(saved.version!==1)throw Error()
  const config=kind==='game-defaults'?migrate(saved):validate(kind,saved)
  return {config,revision:crypto.createHash('sha256').update(bytes).digest('hex')}
 }catch(e){
  if(e.code==='ENOENT')return {config:null,revision:'none'}
  return {config:null,revision:'invalid',warning:'读取失败，已保留 config/'+kind+'.json。请检查文件或恢复上一份备份。'}
 }
}
function replace(dest,bytes){
 const temp=dest+'.'+crypto.randomUUID()+'.tmp'
 const fd=fs.openSync(temp,'wx')
 try{
  try{fs.writeFileSync(fd,bytes);fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
  fs.renameSync(temp,dest)
 }finally{if(fs.existsSync(temp))fs.unlinkSync(temp)}
}
function local(req){
 const host=req.headers.host,port=req.socket.localPort
 return ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)&&
  ['localhost','127.0.0.1','[::1]'].some(n=>host===n+':'+port||port===80&&host===n)
}
function save(req,res,kind='game-defaults'){
 const file=filename(kind),backup=path.join(folder,kind+'.previous.json')
 const limit=kind==='maps'?16*1024*1024:1024*1024
 function reply(status,data){
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
  res.end(JSON.stringify(data))
 }
 if(req.method!=='POST'||!local(req)||req.headers.origin!=='http://'+req.headers.host||req.headers['content-type']!=='application/json')
  return reply(403,{error:'请在运行游戏的电脑上通过 localhost 打开游戏。'})
 const chunks=[]
 let size=0
 req.on('data',chunk=>{
  size+=chunk.length
  if(size<=limit)chunks.push(chunk)
 })
 req.on('end',()=>{
  if(size>limit)return reply(413,{error:'配置过大'})
  let config,revision
  try{
   const payload=JSON.parse(Buffer.concat(chunks).toString('utf8'))
   revision=payload.revision
   config=validate(kind,payload.config)
   if(JSON.stringify(config)!==JSON.stringify(payload.config))throw Error()
  }catch{return reply(400,{error:'配置校验失败，请刷新页面并检查参数。'})}
  const current=read(kind)
  if(current.warning)return reply(409,{error:current.warning})
  if(current.revision!==revision)return reply(409,{error:'其他页面已更改这份配置，请刷新后重新编辑。'})
  try{
   fs.mkdirSync(path.dirname(file),{recursive:true})
   if(current.config)replace(backup,fs.readFileSync(file))
   replace(file,JSON.stringify({version:1,...config},null,2)+'\n')
   const result=read(kind)
   if(result.warning||!result.config)throw Error()
   reply(200,result)
  }catch{reply(500,{error:'写入失败，请检查游戏目录是否可写。'})}
 })
}
module.exports={read,local,save,migrate}
