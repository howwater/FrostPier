'use strict'
// Never let regression test maps or bindings reach the live config folder.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawn}=require('node:child_process'),{once}=require('node:events')
async function run(test){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'frost-suite-'))
 let server
 try{
  for(const f of fs.readdirSync(__dirname))if(/\.(js|css|html)$/.test(f))fs.copyFileSync(path.join(__dirname,f),path.join(dir,f))
  fs.cpSync(path.dirname(require.resolve('ws/package.json')),path.join(dir,'node_modules/ws'),{recursive:true})
  server=spawn(process.execPath,['server.js'],{cwd:dir,env:{...process.env,PORT:'0'},windowsHide:true})
  server.stderr.pipe(process.stderr)
  const [out]=await once(server.stdout,'data')
  const port=out.toString().split(/\r?\n/)[0].split(':').pop()
  const child=spawn(process.execPath,[test],{cwd:__dirname,stdio:'inherit',windowsHide:true,env:{...process.env,TEST_PEER:'',FROST_TEST_URL:'http://localhost:'+port}})
  const [status]=await once(child,'exit')
  if(status!==0)throw Error(test+' failed')
 }finally{
  if(server&&server.exitCode==null){const done=once(server,'exit');server.kill();await done}
  fs.rmSync(dir,{recursive:true,force:true})
 }
}
;(async()=>{for(const f of ['browser-test.js','controls-test.js','six-browser.js'])await run(f)})()
