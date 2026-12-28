'use strict'
const actions=['向右','向左','向下','向上','开火 / 放置','锁定朝向','下一件装备','上一件装备','使用背箱','领取 / 背箱','引爆遥控雷',...names.map(n=>'切换到'+n)]
const buttonNames=['A / ×','B / ○','X / □','Y / △','LB / L1','RB / R1','LT / L2','RT / R2','Back','Start','L3','R3','十字上','十字下','十字左','十字右']
const defaultControls=()=>[0,1].map(i=>({
 keyboard:(i?'KeyD KeyA KeyS KeyW KeyF KeyG KeyE KeyQ KeyZ KeyX KeyC':'ArrowRight ArrowLeft ArrowDown ArrowUp Space ShiftLeft Period Comma KeyK KeyL KeyJ').split(' ').concat(names.map((_,j)=>i?'':'Digit'+(j+1)%10)),
 alt:actions.map((_,j)=>i?'':j===4?'Slash':j===5?'ShiftRight':j>10?'Numpad'+(j-10)%10:''),
 pad:[15,14,13,12,7,6,5,4,3,0,2,...Array(10).fill(-1)],device:i,dead:.26
}))
let controls=defaultControls(),pending,playerTab=0,listening=null,padBits=[0,0],priorButtons=[],navPrev=0
try{
 const saved=startup.controls?.config?.players||JSON.parse(localStorage.getItem('frost-controls'))
 if(saved?.length===2&&saved.every(o=>['keyboard','alt','pad'].every(k=>o[k]?.length===actions.length))){controls=saved;if(startup.writable&&!startup.controls.config)migratePersonal('controls',{players:saved})}
}catch{}
function keyName(code){
 return ({ArrowRight:'→',ArrowLeft:'←',ArrowUp:'↑',ArrowDown:'↓',Space:'空格',ShiftLeft:'左 Shift',ShiftRight:'右 Shift',Slash:'/',Period:'.',Comma:','})[code]||code.replace(/^Key|^Digit/,'').replace('Numpad','小键盘 ')||'—'
}
function showKey(j,i=0){return keyName(controls[i].keyboard[j]||controls[i].alt[j])}
function encode(test){
 let mask=0
 for(let i=0;i<11;i++)if(test(i))mask|=1<<(i<8?i:i+4)
 for(let i=11;i<21;i++)if(test(i))return mask|((i-10)<<8)
 return mask
}
function input(i){
 const a=controls[i],kb=encode(j=>keys[a.keyboard[j]]||keys[a.alt[j]])
 return kb|(kb&3840?padBits[i]&~3840:padBits[i])
}
function configure(){
 if(!dev.open){showHelp=true;openDialog()}
 pending=structuredClone(controls);controlTab(0)
}
function controlTab(i,keep=false){
 const top=keep?$('body').scrollTop:0
 listening=null;playerTab=i
 const a=pending[i]
 dev.innerHTML='<header><b>操作设置</b>'+btn('恢复默认','pending=defaultControls();controlTab(playerTab)')+btn('取消','dev.close()')+btn('保存按键','saveControls()','primary')+'</header><nav>'+
 btn('1P / 联机','controlTab(0)',i?'':'selected')+btn('同屏 2P','controlTab(1)',i?'selected':'')+
 '<label>手柄 <select id="device" onchange="setPad(+this.value)">'+[-1,0,1,2,3].map(n=>'<option value="'+n+'" '+(n===a.device?'selected':'')+'>'+(n<0?'关闭':(n+1)+' 号')+'</option>').join('')+'</select></label>'+
 '<label>摇杆死区 <input style="width:105px;vertical-align:middle" type="range" min="10" max="75" value="'+Math.round(100*a.dead)+'" oninput="pending[playerTab].dead=this.value/100;this.nextSibling.textContent=this.value+\'%\'"><span>'+Math.round(a.dead*100)+'%</span></label></nav>'+
 '<div id="body"><p>'+(startup.writable?'保存位置　config/controls.json':'保存位置　当前浏览器')+'</p><p id="padState"></p><p>点按键后按新键，Esc 取消，Delete 清空。重复绑定会交换按键。两位玩家可混用键盘和手柄。左摇杆移动，Start 暂停或再战。</p>'+
 '<table class="bindings"><thead><tr><th>动作</th><th>键盘主键</th><th>备用键</th><th>手柄</th></tr></thead><tbody>'+
 actions.map((name,j)=>'<tr><td>'+name+'</td>'+['keyboard','alt','pad'].map(k=>'<td>'+btn(k==='pad'?(a.pad[j]<0?'—':buttonNames[a.pad[j]]||'按钮 '+a.pad[j]):keyName(a[k][j]),"listenFor('"+k+"',"+j+",this)")+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><div id="notice">保留按键　Esc 返回　P 本地暂停　Enter 再战　H 帮助　F2 开发者　F3 操作设置</div>'
 $('body').scrollTop=top
}
function setPad(n){
 const other=pending[1-playerTab],curr=pending[playerTab]
 if(n>=0&&other.device===n)other.device=curr.device
 curr.device=n;controlTab(playerTab)
}
function listenFor(k,j,el){
 if(listening)listening.el.classList.remove('selected')
 listening={k,j,el};el.classList.add('selected')
 tip(k==='pad'?'按所选手柄的新按钮，Start 保留用于暂停':'请按下要绑定的按键，Delete 可清空')
}
function bind(value){
 const {k,j}=listening,old=pending[playerTab][k][j]
 if(value!==''&&value!==-1){
  for(const a of k==='pad'?[pending[playerTab]]:pending){
   for(const col of k==='pad'?['pad']:['keyboard','alt']){
    const index=a[col].indexOf(value)
    if(index>=0)a[col][index]=old
   }
  }
 }
 pending[playerTab][k][j]=value
 controlTab(playerTab,true)
}
async function saveControls(){
 const players=structuredClone(pending)
 try{
  dev.inert=true
  await writePersonal('controls',{players})
  saveCache('frost-controls',players)
  controls=players;dev.close()
 }catch(e){tip('按键未保存。'+e.message)}
 finally{dev.inert=false}
}
dev.addEventListener('close',()=>{listening=null;pending=null})
addEventListener('keydown',e=>{
 if(!dev.open||!listening)return
 e.preventDefault();e.stopImmediatePropagation()
 if(e.repeat)return
 if(e.code==='Escape')return controlTab(playerTab,true)
 if(e.code==='Delete')return bind(listening.k==='pad'?-1:'')
 if(listening.k==='pad')return
 if(['Enter','KeyH','KeyP','F2','F3','Tab','MetaLeft','MetaRight'].includes(e.code))return tip('该键由系统或菜单使用，请换一个键')
 bind(e.code)
},true)
function readPads(){
 try{return Array.from(navigator.getGamepads?.()||[])}catch{return []}
}
function pollControls(){
 const pads=readPads(),pressed=pads.map(p=>p?.buttons.map(b=>b.pressed||b.value>.5)||[])
 if(dev.open&&$('padState')){
  const index=pending[playerTab].device,p=pads[index]
  const down=pressed[index]?.findIndex((b,j)=>b&&!priorButtons[index]?.[j])
  const msg=index<0?'当前玩家已关闭手柄':p?'已连接 · '+p.id+'　'+(pressed[index].map((v,j)=>v?(buttonNames[j]||j):'').filter(Boolean).join(' ')):!window.isSecureContext?'此地址可能无法访问手柄，请使用 localhost 或 HTTPS。':'等待手柄连接，请按手柄任意键激活。'
  if($('padState').textContent!==msg)$('padState').textContent=msg
  if(listening?.k==='pad'&&down>=0&&down!==9)bind(down)
 }
 const enabled=!dev.open&&!editing&&!document.hidden&&document.hasFocus()
 const next=[0,0]
 let menu=0
 for(let i=0;i<2;i++){
  const a=controls[i],id=a.device,p=pads[id]
  if(!enabled||!p||g&&i&&(socket||g.players.length<2))continue
  const buttons=pressed[id],x=p.axes[0]||0,y=p.axes[1]||0
  const dir=[x>a.dead,x< -a.dead,y>a.dead,y< -a.dead]
  if(!g){
   if(buttons[13]||buttons[15]||dir[0]||dir[2])menu|=1
   if(buttons[12]||buttons[14]||dir[1]||dir[3])menu|=2
   if(buttons[0])menu|=4
   if(buttons[1])menu|=8
   continue
  }
  if(buttons[9]&&!priorButtons[id]?.[9]){
   if(g.over&&!me)start(g.practice==='boss'?4:g.practice==='shot'?6:1,g.practice)
   else if(!socket)g.pause=!g.pause
  }
  next[i]=encode(j=>dir[j]||buttons[a.pad[j]])
 }
 priorButtons=pressed
 if(!g&&enabled&&document.activeElement?.tagName!=='INPUT'){
  const edge=menu&~navPrev,items=Array.from(panel.querySelectorAll('button:enabled,input'))
  const n=items.indexOf(document.activeElement)
  if(edge&3)items[n<0?0:(n+(edge&1?1:-1)+items.length)%items.length]?.focus()
  if(edge&4)items[Math.max(0,n)]?.click()
  if(edge&8)home()
 }
 navPrev=menu
 const changed=padBits[0]!==next[0]
 padBits=next
 if(changed)send()
}
