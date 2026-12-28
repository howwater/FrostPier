'use strict'
let rateMode=false
let draft,tab=0,level=1,wasPaused=false,showHelp=false,pausedRoom=null
function openDialog(){
 clearKeys();wasPaused=g?.pause
 if(g&&!socket)g.pause=true
 if(g&&socket&&!me&&!showHelp){pausedRoom=socket;net({type:'pause',value:true})}
 dev.showModal()
}
dev.onclose=()=>{
 if(g&&!socket)g.pause=!!wasPaused
 if(socket&&pausedRoom===socket)net({type:'pause',value:false})
 pausedRoom=null
}
function help(){
 showHelp=true;openDialog()
 dev.innerHTML='<header><b>战斗操作</b>'+btn('操作设置 F3','configure()')+btn('关闭','dev.close()')+'</header><div id="body"><table><tr><th>动作</th><th>单人 / 联机 / 1P</th><th>同屏 2P</th></tr>'+
 actions.slice(0,11).map((name,j)=>'<tr><td>'+name+'</td>'+[0,1].map(i=>'<td>'+showKey(j,i)+'　/　'+(buttonNames[controls[i].pad[j]]||'—')+'</td>').join('')+'</tr>').join('')+
 '</table><h3>补给与升级</h3><p>默认第 1 关手枪点射，第 2 关起按住连射。其他枪械解锁即可按住连射，提速只缩短间隔。1 手枪、2 UZI、3 霰弹、4 墙、5 油桶、6 手雷、7 地雷、8 遥控地雷、9 火箭炮、0 激光枪。连杀增加分数，过关才解锁装备。</p><p>踩箱补充一项物资并按最大生命百分比回血。墙、油桶、地雷在脚下放置，离开后不能穿过墙和油桶。全满时可按交互键背走一箱，靠近队友按交互键取用对方背包。墙体可挡路，用枪打出缺口或用手雷越墙。爆炸会伤到自己和队友。</p><h3>快捷键</h3><p>H 帮助　P 本地暂停　Esc 回菜单　F2 开发者选项（联机仅房主）。联机帮助不暂停队友。</p></div>'
}
function developer(){
 if(me||dev.open)return
 showHelp=false;draft=structuredClone(cfg);level=g?.wave||1;tab=0
 openDialog()
 dev.innerHTML='<header><b>开发者选项　/　'+(g?'第 '+g.wave+' 关 · 已暂停':'本机预设')+'</b>'+btn('关闭','dev.close()')+btn('读取预设','readPreset()')+btn('保存预设','saveDev(true)')+btn('设为游戏默认值','saveDefault(this)','diskSave')+btn('应用','saveDev(false)','primary')+'</header><nav></nav><div id="body"></div><div id="notice"></div><div class="bar">'+
 btn('导出 JSON','downloadConfig()')+'<input hidden type=file id="upload" accept=".json" onchange="loadConfig(this)">'+btn('导入 JSON',"$('upload').click()")+btn('读取游戏默认值','draft=structuredClone(startup.config||defaults());page(tab)')+btn('恢复出厂草稿','draft=defaults();page(tab)')+
 '<small>保存预设只存浏览器。游戏默认值优先，写入后下局生效。「应用」可立即修改当前战局。</small></div>'
 page(0)
 tip(startup.warning||(!startup.writable?'写入游戏目录请运行 start.cmd，在本机打开 http://localhost:8792。':startup.config?'已设置游戏默认值 · config/game-defaults.json':'尚未写入游戏默认值。可先读取浏览器预设，再设为游戏默认值。'))
}
const tabs=['装备升级','逐关参数','全局参数','测试与地图']
function tip(t){$('notice').textContent=t}
function field(v,handler,placeholder='',min=0,max=9999,step='any'){
 return '<input type=number value="'+(v??'')+'" min="'+min+'" max="'+max+'" step="'+step+'" placeholder="'+placeholder+'" oninput="'+handler+'">'
}
function changeGear(el){
 const {row,col}=el.dataset
 draft.rows[row][col]=el.value===''&&!el.required?null:rateMode&&col==='4'?1/el.valueAsNumber:el.valueAsNumber
 warn()
}
function warn(){
 if(tab!==0)return
 let prior={}
 for(const el of dev.querySelectorAll('[data-row]')){
  const {row,col}=el.dataset,r=draft.rows[row]
  const values=prior[r[0]]??=[null,null,0,0,draft.params.deploy,0,0,0]
  if(!el.required)el.placeholder='沿用 '+(rateMode&&col==='4'?+(1/values[col]).toFixed(3):values[col])
  if(r[col]!=null)values[col]=r[col]
 }

 let caps={}
 for(let i=0;i<draft.rows.length;i++){
  let [name,stage,,cap]=draft.rows[i]
  let same=stage==='扩容'&&cap<=caps[name]
  if($('flag'+i))$('flag'+i).textContent=same?'容量未增加':''
  if(cap!=null)caps[name]=cap
 }
}
function page(n){
 tab=n;tip('')
 dev.querySelector('nav').innerHTML=tabs.map((t,i)=>btn(t,'page('+i+')',i===n?'selected':'')).join('')
 let html=''
 if(n===0){
  html='<div style="float:right">'+btn(rateMode?'显示间隔':'显示每秒射速','rateMode=!rateMode;page(0)')+'</div><p>关号为通关后生效，0 表示开局。填升级后的绝对值，灰字为继承值，清空可选项恢复继承。放置间隔跟随全局，烧伤与时长同时大于 0 才生效。手枪无限弹药。射速与间隔可切换显示。</p><table><thead><tr>'+['装备','阶段','关号','容量',rateMode?'每秒次数':'间隔 / 秒','伤害或墙血量','烧伤 / 秒','持续秒数','提示'].map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'
  draft.rows.forEach((r,i)=>{
   const cells=r.map((v,j)=>{
    if(!editable(r,j))return '<td>'+(v??'—')+'</td>'
    const required=j===2||(typeof sheetRows[i][j]==='number'&&r[0]!==draft.rows[i-1]?.[0])
    const attr='data-row="'+i+'" data-col="'+j+'" aria-label="'+r[0]+(i+1)+' '+['','','关号','容量','间隔','伤害','烧伤','时长'][j]+'"'
    const rate=rateMode&&j===4
    return '<td>'+field(rate&&v?+(1/v).toFixed(6):v,'changeGear(this)', '',rate?1/60:j===4?.04:0,rate?25:j===4?60:9999,j===2||j===3?1:'any').replace('type=number',attr+' type=number'+(required?' required':''))+'</td>'
   })
   html+='<tr>'+cells.join('')+'<td class="warn" id="flag'+i+'"></td></tr>'
  })
  html+='</tbody></table>'
 }else if(n===1){
  const preview=wavePlan({...draft,waves:{}},level,opts.difficulty,room?2:opts.heroes.length)
  html='<p>灰色占位值按当前难度与人数计算。填写后该关固定使用输入值，清空恢复自动。刷怪时长填 0 时按间隔自动计算，填正数时优先按时长分配。红魔跟随最接近等分时间点的普通僵尸从同一入口出现。</p><div class="bar">第 '+field(level,'if(this.validity.valid&&this.value)level=Number(this.value)','',1,9999,1).replace('oninput','onchange').replace('Number(this.value)','Number(this.value);page(1)')+' 关'+btn('上一关','level=Math.max(1,level-1);page(1)')+btn('下一关','level=Math.min(9999,level+1);page(1)')+btn('沿用上关数值','copyWave()')+btn('本关恢复自动','delete draft.waves[level];page(1)')+'</div><div class="grid">'
  for(let [k,[title,,min,max,step]] of Object.entries(waveFields)){
   html+='<label>'+title+field(draft.waves[level]?.[k],"override('"+k+"',this)",+preview[k].toFixed(3),min,max,step||1)+'</label>'
  }
  html+='</div><h3>已手动设置的关卡</h3><div>'+Object.keys(draft.waves).map(n=>btn(n,'level='+n+';page(1)')).join(' ')+'</div>'
 }else if(n===2){
  html='<div class="find6"><input type="search" id="finder" placeholder="搜索参数，如 回血、火球、击退…" oninput="search6(this.value)"><div id="categories"></div></div><div id="params6"></div>'
 }else{
  html='<h3>关卡测试</h3><p>跳关会重置本场战斗、地面物品和弹药。测试使用当前生效的配置。</p><div class="bar">'+field(level,'','',1,9999,1).replace('type=number','type=number id=jump')+btn(g?'重开指定关卡':'单人指定关卡',"action('jump')")+'</div>'
  if(g)html+='<div class="bar">'+btn('全装备',"action('all')")+btn('补满物资与生命',"action('full')")+btn(g.god?'关闭无敌':'开启无敌',"action('god')")+btn('清除当前敌群',"action('skip')")+'</div>'
  else html+='<div class="bar">'+btn('霰弹突围',"action('shot')")+btn('红魔演练',"action('boss')")+btn('自建地图编辑器','dev.close();editor()')+'</div>'
  html+='<h3>本局参数</h3><p>'+maps[opts.map]+'　/　'+modes[opts.difficulty]+'　/　'+(g?.players.length||1)+' 人</p>'
 }
 $('body').innerHTML=html;$('body').scrollTop=0;warn();if(n===2)search6('')
}
function override(k,el){
 let r=draft.waves[level]??={}
 if(el.value==='')delete r[k];else r[k]=el.valueAsNumber
 if(!Object.keys(r).length)delete draft.waves[level]
}
function copyWave(){
 if(level<2)return
 let v=wavePlan(draft,level-1,opts.difficulty,room?2:opts.heroes.length)
 for(let k in v)v[k]=+v[k].toFixed(3)
 draft.waves[level]=v;page(1)
}
const sections={
 '角色生命':'hp run heal revive safe guard',
 '视角与动作':'zoom turn stride zStride',
 '关卡与计分':'waveWait nextWait rest chain points',
 '难度与双人':'easy normal hard night pair pairBoss',
 '补给与回血':'boxHeal boxPeriod pickup reach wallSupply',
 '掉落与弹药':'drop rare refill bonus',
 '防线与放置':'deploy wallHit fireHit',
 '枪械与瞄准':'pistolAuto bullet aim rocket laser',
 '霰弹与击退':'pellets spread range push',
 '激光余热':'heatWidth heatTime heatDps',
 '爆炸特效':'blastTime shake',
 '爆炸范围':'barrelR grenR mineR remoteR rocketR self',
 '投掷与燃烧':'throwDist fuse trigger flame',
 '尸群与刷新':'zBase zAdd limit spawnBase spawnAdd spawnMin duration',
 '普通僵尸':'baseSpeed speedAdd speedCap zHealth bite meleeRange attack stun',
 '红魔出场':'bossStep bossCap bossHp bossHpAdd bossHpMax bossSpeed',
 '红魔连射':'fireBase fireAdd fireMin bossFirst stagger burst spacing charge',
 '火球与硬直':'bossRange fireRange fireSpeed damage stop friendly'
}
function search6(q){
 const query=q.trim().toLowerCase()
 let links='',html=''
 Object.entries(sections).forEach(([title,keys],i)=>{
  const selected=keys.split(' ').filter(k=>(title+fields[k][0]+k).toLowerCase().includes(query))
  if(!selected.length)return
  links+=btn(title,"$('group"+i+"').scrollIntoView({block:'start'})")
  html+='<article id="group'+i+'"><h3>'+title+'</h3><div class="grid">'
  for(const k of selected){
   const [label,def,min,max,step]=fields[k]
   html+='<label>'+label+field(draft.params[k],"draft.params."+k+"=this.valueAsNumber",'',min,max,step||1).replace('type=number','aria-label="'+label+'" type=number')+'<small>默认 '+(startup.config?.params[k]??def)+'</small></label>'
  }
  html+='</div></article>'
 })
 $('categories').innerHTML=links
 $('params6').innerHTML=html||'<p>未找到参数。伤害、容量与射速可在装备升级中设置。</p>'
 $('body').scrollTop=0
}
function readPreset(){
 try{
  const json=localStorage.getItem('pier-6')
  if(!json)return tip('本机尚未保存预设')
  draft=checked(JSON.parse(json));page(tab);tip('预设已读入草稿，点击应用生效')
 }catch(e){tip(e.message)}
}
async function saveDefault(button){
 if(!startup.writable)return tip('仅游戏所在电脑可写入。运行 start.cmd 后打开 http://localhost:8792，再按 F2。')
 try{
  const config=checked(draft)
  const body=JSON.stringify({config,revision:startup.revision})
  if(new TextEncoder().encode(body).length>800000)throw Error('配置过大，请减少覆盖关卡')
  button.disabled=true
  tip('正在写入游戏目录…')
  const res=await fetch('/game-defaults',{method:'POST',headers:{'Content-Type':'application/json'},body})
  const data=await res.json()
  if(!res.ok)throw Error(data.error||'保存失败')
  Object.assign(startup,data)
  useOnReturn=!!g
  if(!g)cfg=structuredClone(data.config)
  if(button.isConnected){
   if(tab===2)search6($('finder').value)
   tip('已写入 config/game-defaults.json。'+(g?'下局生效，点击应用可立即生效。':'新游戏和刷新页面将使用这份配置。'))
  }
 }catch(e){if(button.isConnected)tip('未保存。'+e.message)}
 finally{button.disabled=false}
}
function saveDev(save){
 try{
  const next=checked(draft)
  const json=JSON.stringify(next)
  if(json.length>800000)throw Error('配置过大，请减少覆盖关卡')
  if(save){localStorage.setItem('pier-6',json);return tip(startup.config?'浏览器预设已保存。启动仍使用游戏默认值。':'预设已保存，当前游戏参数未改变。下次刷新自动读取。')}
  cfg=next
  if(g){if(socket)net({type:'config',config:cfg});else Engine.apply(g,cfg)}
  dev.close()
 }catch(e){tip(e.message)}
}
function action(action){
 let value=Number($('jump').value)
 if(action==='jump'&&(!Number.isInteger(value)||value<1||value>9999))return tip('请输入 1 到 9999 的整数')
 // A jump creates a running game. A late unpause would discard its first input.
 if(action==='jump'){pausedRoom=null;wasPaused=false}
 dev.close()
 if(socket)return net({type:'debug',action,level:value})
 if(!g){kind=1;opts.heroes=[opts.heroes[0]]}
 if(action==='jump')start(value)
 else if(action==='boss')start(4,'boss')
 else if(action==='shot')start(6,'shot')
 else Engine.debug(g,action)
}
async function loadConfig(el){
 try{draft=checked(JSON.parse(await el.files[0].text()));page(tab);tip('已载入草稿，点击应用生效')}catch{tip('配置文件无效，请检查格式或参数范围')}
 el.value=''
}
function downloadConfig(){
 try{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(checked(draft),null,2)],{type:'application/json'}))
  a.download='FrostPier-settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }catch(e){tip(e.message)}
}
