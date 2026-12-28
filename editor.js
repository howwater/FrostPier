function mapLibrary(){
 if(startup.maps?.config)return startup.maps.config.library
 try{return JSON.parse(localStorage.getItem('pier-library')||'{}')||{}}catch{return {}}
}
function template6(id){
 if(id===3)return corridor()
 const t=terrain(id),items=t.walls.map(a=>[0,(a.x-a.w)/30,(a.y-a.b)/40,a.w/15,a.b/20])
 for(const a of [...t.drums,...t.supplies]){
  // Legacy props were free-positioned. Use the closest remaining open cell.
  let best,dist2=Infinity
  for(let y=0;y<20;y++)for(let x=0;x<40;x++){
   const d=(x*30+15-a.x)**2+(y*40+20-a.y)**2
   if(d>=dist2||items.some(([,l,u,w,h])=>x>=l&&x<l+w&&y>=u&&y<u+h))continue
   best=[a.type?4:1,x,y,1,1];dist2=d
  }
  if(best)items.push(best)
 }
 return {cols:40,rows:20,items}
}
function loadSheet(){
 const id=$('source6').value
 let next=id==='last'?custom:id.startsWith('saved:')?mapLibrary()[id.slice(6)]:template6(+id)
 if(!next)return feedback='没有可载入的地图'
 swap6(structuredClone(next));offset=0;fit=true
 $('title6').value=id.startsWith('saved:')?id.slice(6):''
 feedback='已载入副本，可撤销。保存后可从选图页的自建地图进入'
}
'use strict'
let sheet,offset=0,fit=false,drag=null,history6=[],feedback='',hover=null
const blank=()=>({cols:32,rows:40,items:[]})
function editor(){
 editing=true;panel.hidden=true;toolsBar.hidden=false
 sheet=structuredClone(custom||blank());offset=0;fit=false;history6=[];feedback=''
 toolsBar.innerHTML='<div class="line">'+['墙体','白块门','开门洞','油桶','定时箱','普通箱','擦除'].map((name,i)=>btn(name,'tool('+[0,3,5,1,2,4,6][i]+')')).join('')+
 '<span>周期 <input id="cycle" type="number" min="0" max="3600" value="0"> 秒</span>'+btn('撤销','undo6()')+btn('返回','home()')+'</div><div class="line">宽 <input type="number" id="cols"> 长 <input type="number" id="rows">'+btn('调整','resize6()')+'<select aria-label="已有地图" id="source6"></select>'+btn('载入','loadSheet()')+btn('清空','swap6({...sheet,items:[]})')+btn('全图 / 局部','fit=!fit')+btn('↑','pan6(-6)')+btn('↓','pan6(6)')+'<input id="title6" maxlength="18" placeholder="另存名称" aria-label="地图名称">'+btn('保存并返回','store6(false)')+btn('保存并试玩','store6(true)','primary')+'</div>'
 const source=$('source6')
 for(const id of [3,0,1])source.add(new Option(maps[id],id))
 if(custom)source.add(new Option('上次自建','last'))
 for(const name of Object.keys(mapLibrary()))source.add(new Option(name,'saved:'+name))
 dimensions();tool(0)
}
function dimensions(){$('cols').value=sheet.cols;$('rows').value=sheet.rows;drag=null;hover=null}
function tool(i){
 brush=i
 Array.from(toolsBar.querySelectorAll('.line:first-child button')).forEach((b,j)=>b.classList.toggle('active',[0,3,5,1,2,4,6][j]===i))
 feedback=''
}
function swap6(next){
 history6.push(sheet);if(history6.length>60)history6.shift()
 sheet=next;feedback='';dimensions();pan6(0)
}
function undo6(){if(history6.length){sheet=history6.pop();dimensions();pan6(0);feedback=''}}
function resize6(){
 const cols=+$('cols').value,rows=+$('rows').value
 if(!Number.isInteger(cols)||!Number.isInteger(rows)||cols<12||cols>40||rows<12||rows>96)return feedback='宽度 12–40 格，长度 12–96 格'
 if(sheet.items.some(([,x,y,w,h])=>x+w>cols||y+h>rows))return feedback='缩小会裁掉现有地块，请先擦除超出范围的部分'
 swap6({...sheet,cols,rows})
}
async function store6(play){
 if(toolsBar.inert)return
 const current=structuredClone(sheet)
 try{
  layout(current)
  const name=$('title6').value.trim(),library={...mapLibrary()}
  if(name){
   if(Object.hasOwn(library,name)&&!confirm('覆盖已保存的「'+name+'」？可换一个名称另存。'))return
   library[name]=current
  }
  toolsBar.inert=true
  await writePersonal('maps',{library,last:current})
  saveCache('pier-library',library);saveCache('pier-map6',current)
 }catch(e){feedback='未保存。'+e.message;return}
 finally{toolsBar.inert=false}
 custom=current;home(startup.writable?'地图已保存到 config/maps.json':'已保存到当前浏览器');opts.map=2
 if(play){kind=1;opts.heroes=[0];start(1)}
}
function metrics(){
 const size=Math.min(1120/sheet.cols,fit?542/sheet.rows:31)
 const rows=Math.min(sheet.rows,Math.floor(542/size+.001))
 return {size,rows,left:(1200-size*sheet.cols)/2,top:147,from:fit?0:offset}
}
function pan6(delta){
 if(delta)fit=false
 offset=clamp(offset+delta,0,sheet.rows-Math.min(sheet.rows,Math.floor(542/Math.min(1120/sheet.cols,31))))
}
function editorKey(e){
 if(e.target.tagName==='INPUT')return false
 const step={ArrowUp:-1,ArrowDown:1,PageUp:-10,PageDown:10}[e.code]
 if(step){e.preventDefault();pan6(step);return true}
 if(e.ctrlKey&&e.code==='KeyZ'){e.preventDefault();undo6();return true}
 return false
}
function pointer6(e){
 const r=c.canvas.getBoundingClientRect(),m=metrics()
 const x=Math.floor(((e.clientX-r.left)*1200/r.width-m.left)/m.size)
 const y=Math.floor(((e.clientY-r.top)*750/r.height-m.top)/m.size)
 return x>=0&&x<sheet.cols&&y>=0&&y<m.rows?{x,y:y+m.from}:null
}
function selection(){
 let a=drag||hover,b=hover||a
 if(!a)return null
 if([1,2,4].includes(a.tool??brush))b=a
 return [a.tool??brush,Math.min(a.x,b.x),Math.min(a.y,b.y),1+Math.abs(a.x-b.x),1+Math.abs(a.y-b.y)]
}
function place6([k,x,y,w,h]){
 const items=[]
 const add=(v,l,t,a,b)=>{if(a>0&&b>0)items.push([v,l,t,a,b])}
 for(const item of sheet.items){
  const [v,l,t,a,b]=item
  if(x+w<=l||y+h<=t||l+a<=x||t+b<=y){items.push(item);continue}
  if(k===6)continue
  if(v!==0&&v!==3){if(k===5)items.push(item);continue}
  add(v,l,t,a,y-t);add(v,l,y+h,a,t+b-y-h)
  const top=Math.max(y,t),depth=Math.min(y+h,t+b)-top
  add(v,l,top,x-l,depth);add(v,x+w,top,l+a-x-w,depth)
 }
 if(k<5)items.push([k,x,y,w,h,k===2?clamp(Math.round(+$('cycle').value||0),0,3600):0])
 if(items.length>500)return feedback='最多 500 个矩形，请合并或擦除部分地块'
 swap6({...sheet,items})
}
c.canvas.oncontextmenu=e=>e.preventDefault()
c.canvas.onwheel=e=>{if(editing){e.preventDefault();pan6(Math.sign(e.deltaY)*3)}}
c.canvas.onpointerdown=e=>{
 if(!editing||toolsBar.inert)return
 hover=pointer6(e)
 if(hover){drag={...hover,tool:e.button===2?5:brush};c.canvas.setPointerCapture(e.pointerId)}
}
c.canvas.onpointermove=e=>{if(editing)hover=pointer6(e)}
c.canvas.onpointercancel=()=>drag=null
c.canvas.onpointerup=e=>{
 if(!editing||!drag)return
 hover=pointer6(e)
 if(hover)place6(selection())
 drag=null
}
function drawMap(){
 const {size:s,left,top,rows,from}=metrics()
 rect(0,0,1200,750,'#0c1b25')
 rect(left,top,s*sheet.cols,s*rows,'#304753')
 c.save();c.beginPath();c.rect(left,top,s*sheet.cols,s*rows);c.clip()
 for(let i=0;i<sheet.cols;i++)for(let j=0;j<rows;j++)rect(left+i*s,top+j*s,s-1,s-1,'#1b303c')
 function draw([k,x,y,w,h,period],preview=false){
  const l=left+x*s,t=top+(y-from)*s
  rect(l+1,t+1,s*w-2,s*h-2,preview?'#55e7ccb0':['#c6d5dc','#df8433','#ec5252','#fff','#35b7aa'][k])
  if(!preview&&s>=16&&[1,2,4].includes(k))label(k===1?'油':k===2?(period||'↻'):'+',l+s/2,t+s*.7,Math.min(14,s*.54),'white','center')
 }
 for(const item of sheet.items)draw(item)
 const r=selection();if(r)draw(r,true)
 c.restore()
 if(rows<sheet.rows)rect(1169,top+from*542/sheet.rows,6,542*rows/sheet.rows,'#70e7d1')
 const info=r?'　选区 '+r[3]+' × '+r[4]+' 格':''
 label('第 '+(from+1)+'–'+(from+rows)+' 行 / '+sheet.rows+info,25,726,17,'#83eddb')
 label(feedback||'滚轮或 ↑↓ 平移　拖出矩形　右键挖空　白块门挡路　周期 0 跟随全局',1170,726,16,feedback?'#ffb252':'#e4edf2','right')
}
