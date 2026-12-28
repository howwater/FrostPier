'use strict'
const $=id=>document.getElementById(id),panel=$('panel'),toolsBar=$('tools'),dev=$('dev')
const c=document.querySelector('canvas').getContext('2d')
let g=null,socket=null,keys={},pulse=[0,0],last=0,me=0,ac,sounds=[],mix
const startup=JSON.parse($('startup').textContent)
let useOnReturn=false
let cfg=defaults(),custom=null,editing=false,tiles=[],brush=0,opts={map:3,difficulty:1,heroes:[0]},room=null
try{
 custom=JSON.parse(localStorage.getItem('pier-map6')||'null')
 cfg=checked(JSON.parse(localStorage.getItem('pier-6')||'null'))
 }catch{}
if(startup.config)cfg=checked(startup.config)
const writing={}
function writePersonal(kind,config){
 if(!startup.writable)return Promise.resolve()
 const source=startup[kind]
 const task=(writing[kind]||Promise.resolve()).catch(()=>{}).then(async()=>{
  if(source.warning)throw Error(source.warning)
  const res=await fetch('/'+kind,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({config,revision:source.revision})})
  const data=await res.json()
  if(!res.ok)throw Error(data.error||'游戏目录不可写')
  Object.assign(source,data)
 })
 writing[kind]=task
 return task
}
function migratePersonal(kind,value){
 writePersonal(kind,value).catch(e=>{
  startup.warning='旧存档未迁移。'+e.message
  if(!g&&!editing&&!room&&panel.querySelector('strong'))panel.querySelector('strong').textContent=startup.warning
 })
}
function saveCache(key,data){
 try{localStorage.setItem(key,JSON.stringify(data))}
 catch(e){if(!startup.writable)throw e}
}
if(startup.writable){
 const saved=startup.maps.config
 if(saved)custom=saved.last
 else{
  let library={}
  try{library=JSON.parse(localStorage.getItem('pier-library')||'{}')}catch{}
  if(custom||Object.keys(library).length)migratePersonal('maps',{library,last:custom})
 }
 startup.warning ||= startup.maps.warning||startup.controls.warning
}
function view(html,page=true){
 panel.hidden=false;panel.className=page?'page':'home';panel.innerHTML=html
}
function btn(title,handler,cls=''){return '<button class="'+cls+'" onclick="'+handler+'">'+title+'</button>'}
function home(msg=''){
 if(useOnReturn){cfg=structuredClone(startup.config);useOnReturn=false}
 if(!msg&&startup.warning)msg=startup.warning
 if(socket){socket.onclose=null;socket.close();socket=null}
 editing=false;toolsBar.hidden=true;g=room=null;me=0;keys={};pulse=[0,0]
 if(opts.map===2&&!custom)opts.map=0
 $('gearButton').hidden=true
 view('<em>FROST PIER　 /　 06.4</em><h1>霜港封锁</h1>'+
 btn('单人生存<b>01　→</b>','pick(1)','primary')+btn('双人同屏<b>02　→</b>','pick(2)')+
 btn('双人联机<b>LAN　↗</b>','pick(3)')+btn('开发者选项<b>F2</b>','developer()')+
 btn('操作设置<b>F3</b>','configure()')+
 '<p><strong>'+msg+'</strong></p><footer>键盘与手柄可混用　H 操作说明　F3 调整按键<br>手柄导航　方向选择　A 确认　B 返回</footer>',false)
}
function portraits(id,selected){
 return '<div class="row"><label>玩家 '+(id+1)+'</label>'+heroes.map(([name,suit,accent],i)=>
 btn('<i class="face" style="--suit:'+suit+';--accent:'+accent+'"></i>'+name,'heroPick('+id+','+i+')','hero '+(selected===i?'selected':''))).join('')+'</div>'
}
let kind=1
function pick(n){
 if(kind!==n)opts.heroes=n===2?[0,1]:[0]
 kind=n
 view('<em>01　 /　 OPERATORS</em><h2>选择角色</h2>'+opts.heroes.map((h,i)=>portraits(i,h)).join('')+
 '<p>角色只影响外观。'+(n===3?'联机双方各自选择角色。':'所有角色初始属性相同。')+'</p><div class="actions">'+btn('← 返回','home()')+
 btn(n===3?'下一步 · 房间':'下一步 · 地图与难度',n===3?'joinMenu()':'setup()','primary')+'</div>')
}
function heroPick(id,i){opts.heroes[id]=i;pick(kind)}
function joinMenu(){
 view('<em>02　 /　 NETWORK</em><h2>双人联机</h2><div class="join">'+btn('创建房间',"connect()",'primary')+
 '<input id="code" placeholder="输入六位房间码" maxlength="6" inputmode="numeric">'+btn('加入房间','connect(document.getElementById(\'code\').value.trim())')+
 btn('← 重选角色','pick(3)')+'</div>'+(['localhost','127.0.0.1'].includes(location.hostname)?'<div class="lan"><label>房主局域网 IP　<input id="peer" placeholder="可选，例如 192.168.1.8"></label>　手柄联机可在本机启动游戏，加入时填写对方地址和房间码。</div>':'')+'<p>队友需打开同一服务器的局域网地址。房主选择地图和难度，双方准备后开始。</p>')
}
function setup(){
 const online=!!room,locked=online&&me===1
 let html='<em>02　 /　 DEPLOYMENT</em><h2>'+(online?'房间　<strong>'+room.code+'</strong>':'地图与难度')+'</h2>'
 for(let [key,title,list] of [['map','选择地图',maps],['difficulty','选择难度',modes]]){
  html+='<div class="row"><label>'+title+'</label>'+list.map((m,i)=>
   '<button '+(locked||(!locked&&key==='map'&&i===2&&!custom)?'disabled':'')+' class="'+(opts[key]===i?'selected':'')+'" onclick="setting(\''+key+'\','+i+')">'+m+'</button>').join('')+'</div>'
 }
 const n=wavePlan(cfg,1,opts.difficulty,online?2:opts.heroes.length)
 html+='<p>'+['错列白石柱和狭窄通路，可以封墙引流。','视野开阔，注意四面来敌。','采用开发者选项中保存的地图。','左侧双格窄口，五处定时补给，南北两端来敌。'][opts.map]+
 (locked?'　由房主设置。':'　首关 '+n.count+' 只普通僵尸，'+n.bosses+' 只红魔。')+'</p>'
 if(!locked&&Object.keys(mapLibrary()).length)html+='<div class="row"><label>已存地图</label><select id="savedMap" onchange="pickSaved(this.value)"></select></div>'
 if(online)html+='<div class="row">'+[0,1].map(i=>'<label>P'+(i+1)+'</label><div>'+(room.heroes[i]!=null?heroes[room.heroes[i]][0]+'　'+(room.ready[i]?'<kbd>已准备</kbd>':'未准备'):'等待加入')+'</div>').join('')+'</div>'
 html+='<div class="actions">'+btn(online?'离开房间':'← 重选角色',online?'home()':'pick(kind)')+
 btn(online?(room.ready[me]?'取消准备':'准备'):'开始战斗',online?'net({type:\'ready\',value:!room.ready[me]})':'start()','primary')+'</div>'
 view(html)
 if($('savedMap')){
  const select=$('savedMap')
  select.add(new Option('选择自建地图…',''))
  for(const [name,data] of Object.entries(mapLibrary()))select.add(new Option(name,name,false,opts.map===2&&JSON.stringify(data)===JSON.stringify(custom)))
 }
}
function pickSaved(name){
 if(!name)return
 custom=mapLibrary()[name];setting('map',2)
}
function setting(k,v){
 opts[k]=v
 if(socket)net({type:'settings',map:opts.map,difficulty:opts.difficulty,tiles:custom})
 else setup()
}
function net(m){if(socket?.readyState===1)socket.send(JSON.stringify(m))}
function connect(code){
 if(location.protocol==='file:')return home('联机请运行 start.cmd，打开 http://localhost:8792')
 if(code!==undefined&&!/^\d{6}$/.test(code))return home('请输入六位房间码')
 audioStart()
 let url=location.origin.replace(/^http/,'ws')
 const peer=code&&$('peer')?.value.trim()
 if(peer){
  const parts=peer.split('.').map(Number)
  if(parts.length!==4||parts.join('.')!==peer||parts.some(n=>!Number.isInteger(n)||n<0||n>255)||
    !(parts[0]===10||parts[0]===192&&parts[1]===168||parts[0]===172&&parts[1]>=16&&parts[1]<=31))return home('请输入房主的局域网 IPv4 地址')
  url='ws://'+peer+':8792'
 }
 let s=socket=new WebSocket(url)
 view('<h2>连接中…</h2>'+btn('取消','home()'))
 s.onopen=()=>{net({type:code?'join':'create',code,hero:opts.heroes[0],config:code?undefined:cfg});if(!code)setting('map',opts.map)}
 s.onclose=e=>{if(s===socket){dev.close();home(e.code===4001?'房间不存在或已满':'连接已断开或队友已退出')}}
 s.onmessage=e=>{
  if(socket!==s)return
  const m=JSON.parse(e.data)
  if(m.error){home(m.error);return}
  if(m.lobby){me=m.me;room=m;opts.map=m.map;opts.difficulty=m.difficulty;setup();return}
  if(m.game){
   if(!g||g.clock>m.game.clock){lastTime=Infinity;sounds=[];keys={};pulse=[0,0]}
   g=m.game;panel.hidden=true;$('gearButton').hidden=me!==0
  }
 }
}
function start(level=1,practice=''){
 if(socket)return net({type:'retry'})
 audioStart();panel.hidden=true;keys={};pulse=[0,0];$('gearButton').hidden=false
 g=Engine.arena({...opts,tiles:custom||[],level,practice},cfg)
}
function send(){if(socket&&g)net({type:'keys',value:input(0)})}
function simulate(dt){
 const count=Math.ceil(dt*60)
 for(let i=0;i<count;i++){
  Engine.step(g,[input(0)|pulse[0],input(1)|pulse[1]],dt/count)
  pulse=[0,0]
 }
}
function clearKeys(){padBits=[0,0];keys={};pulse=[0,0];send()}
onkeydown=e=>{
 if(editing&&editorKey(e))return
 if(dev.open||e.repeat||e.target.tagName==='INPUT')return
 if(e.code==='Escape')return home()
 if(e.code==='F2'&&!editing&&!room||e.code==='F2'&&g&&!me){e.preventDefault();return developer()}
 if(e.code==='F3'&&!editing){e.preventDefault();return configure()}
 if(e.code==='KeyH'&&!editing)return help()
 if(!g)return
 e.preventDefault()
 if(e.code==='KeyP'&&!socket)g.pause=!g.pause
 if(e.code==='Enter'&&g.over)return start(g.practice==='boss'?4:g.practice==='shot'?6:1,g.practice)
 let before=[input(0),input(1)]
 keys[e.code]=1
 for(let i=0;i<2;i++)pulse[i]|=input(i)&~before[i]
 send()
}
onkeyup=e=>{keys[e.code]=0;send()}
onblur=()=>{clearKeys();if(g&&!socket&&!g.over)g.pause=true}
home()
