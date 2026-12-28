'use strict'
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pier-settings-'))
 const file=path.join(dir,'config','game-defaults.json')
 const browser=await chromium.launch({channel:'msedge',headless:true})
 let proc,port
 async function stop(){
  if(proc&&proc.exitCode===null){const done=once(proc,'exit');proc.kill();await done}
 }
 async function run(){
  proc=spawn(process.execPath,['server.js'],{cwd:dir,env:{...process.env,PORT:port||'0'},windowsHide:true})
  proc.stderr.pipe(process.stderr)
  const [out]=await once(proc.stdout,'data')
  port=out.toString().split(/\r?\n/)[0].split(':').pop()
  return 'http://localhost:'+port
 }
 try{
  for(const f of fs.readdirSync(__dirname))if(/\.(js|css|html)$/.test(f))fs.copyFileSync(path.join(__dirname,f),path.join(dir,f))
  fs.cpSync(path.dirname(require.resolve('ws/package.json')),path.join(dir,'node_modules/ws'),{recursive:true})
  const url=await run(),a=await browser.newPage({viewport:{width:1080,height:720}}),b=await browser.newPage()
  const click=(s,p=a)=>p.getByRole('button',{name:s,exact:true}).click()
  for(const p of [a,b]){
   p.setDefaultTimeout(4000)
   p.on('pageerror',console.error)
   await p.goto(url)
   await p.keyboard.press('F2')
  }
  if(process.env.SETTINGS_PREVIEW)await a.screenshot({path:process.env.SETTINGS_PREVIEW})
  await a.fill('[data-row="4"][data-col="5"]','17')
  await click('逐关参数')
  await a.locator('.grid input').first().fill('23')
  await click('全局参数')
  await a.getByLabel('生命上限',{exact:true}).fill('187')
  await click('设为游戏默认值')
  await a.waitForFunction(()=>$('notice').textContent.includes('已写入'))
  assert.equal(JSON.parse(fs.readFileSync(file)).params.hp,187)
  await click('设为游戏默认值',b)
  await b.waitForFunction(()=>$('notice').textContent.includes('其他页面'))
  await a.getByLabel('生命上限',{exact:true}).fill('190')
  await click('设为游戏默认值')
  await a.waitForFunction(()=>startup.config.params.hp===190)
  assert.equal(JSON.parse(fs.readFileSync(file.replace('.json','.previous.json'))).params.hp,187)
  await a.evaluate(()=>localStorage.setItem('pier-6',JSON.stringify(defaults())))
  await a.evaluate(()=>{
   localStorage.setItem('pier-map6',JSON.stringify(corridor()))
   localStorage.setItem('pier-library',JSON.stringify({'测试旧图':corridor()}))
   const old=defaultControls();old[0].keyboard[4]='KeyV';old[1].dead=.37
   localStorage.setItem('frost-controls',JSON.stringify(old))
  })
  await a.reload()
  await a.waitForFunction(()=>startup.maps.config&&startup.controls.config)
  const stored=f=>JSON.parse(fs.readFileSync(path.join(dir,'config',f+'.json')))
  assert(stored('maps').library['测试旧图'])
  assert.equal(stored('controls').players[1].dead,.37)
  await a.keyboard.press('F3')
  await a.locator('.bindings tbody tr').nth(4).getByRole('button').first().click()
  await a.keyboard.press('KeyN');await click('保存按键')
  await a.waitForFunction(()=>!dev.open)
  assert.equal(stored('controls.previous').players[0].keyboard[4],'KeyV')
  await a.keyboard.press('F2');await click('测试与地图');await click('自建地图编辑器')
  await a.fill('#title6','新建长图');await a.fill('#rows','71');await click('调整');await click('保存并返回')
  await a.waitForFunction(()=>!editing)
  assert.equal(stored('maps.previous').last.rows,30)
  await a.evaluate(()=>localStorage.clear())
  await stop()
  const data=JSON.parse(fs.readFileSync(file))
  delete data.params.heatDps
  data.rows.reverse()
  fs.writeFileSync(file,JSON.stringify(data))
  await run()
  for(const p of [a,b,await browser.newPage()]){
   await p.goto(url+'/?restart')
   assert(await p.evaluate(()=>mapLibrary()['测试旧图'].rows===30&&mapLibrary()['新建长图'].rows===71&&custom.rows===71&&controls[0].keyboard[4]==='KeyN'&&controls[1].dead===.37))
   assert(await p.evaluate(()=>cfg.params.hp===190&&cfg.params.heatDps===8&&cfg.rows[4][5]===17&&cfg.waves[1].count===23))
  }
  const res=await fetch(url+'/game-defaults',{method:'POST',headers:{Origin:'http://other.invalid','Content-Type':'application/json'},body:'{}'})
  assert.equal(res.status,403)
  fs.writeFileSync(file,'bad')
  await a.reload()
  assert(await a.evaluate(()=>!!startup.warning))
  assert.equal(fs.readFileSync(file,'utf8'),'bad')
  console.log('Defaults: write, stale tabs, backup, restart, settings upgrade, fresh browser, untrusted origin and corrupt file passed')
 }finally{await stop();await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
})()
