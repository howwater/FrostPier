'use strict'
// Reverse breadth-first fields are shared by the whole crowd and rebuilt when
// a target changes cell or a barricade/barrel changes the topology.
const Nav=(()=>{
 const W=40,N=3840,at=i=>({x:i%W*30+15,y:Math.floor(i/W)*40+20})
 const cell=p=>Math.max(0,Math.min(39,Math.floor(p.x/30)))+W*Math.max(0,Math.min(95,Math.floor(p.y/40)))
 const inside=(p,w,r=0)=>Math.abs(p.x-w.x)<w.w+r&&Math.abs(p.y-w.y)<w.b+r
 const exempt=(p,w)=>p.i!=null&&w.pass?.includes(p.i)
 const solid=(g,p,r=12)=>g.walls.some(w=>!exempt(p,w)&&inside(p,w,r))||g.drums.some(w=>!exempt(p,w)&&(w.placed?inside(p,w,r):(p.x-w.x)**2+(p.y-w.y)**2<(r+14)**2))
 function clear(g,a,b,r=11,ignore=false){
  let dx=b.x-a.x,dy=b.y-a.y
  for(let w of (g.drums.some(d=>d.placed)?g.walls.concat(g.drums.filter(d=>d.placed)):g.walls)){
   if(ignore&&(w.built||w.placed))continue
   let x=w.x-a.x,y=w.y-a.y
   let l=(x-w.w-r)/(dx||1e-8),h=(x+w.w+r)/(dx||1e-8),u=(y-w.b-r)/(dy||1e-8),v=(y+w.b+r)/(dy||1e-8)
   if(Math.max(0,Math.min(l,h),Math.min(u,v))<Math.min(1,Math.max(l,h),Math.max(u,v)))return false
  }
  if(!ignore)for(let w of g.drums){
   if(w.placed)continue
   let t=Math.max(0,Math.min(1,((w.x-a.x)*dx+(w.y-a.y)*dy)/(dx*dx+dy*dy||1)))
   if((a.x+t*dx-w.x)**2+(a.y+t*dy-w.y)**2<(r+14)**2)return false
  }
  return true
 }
 function move(g,a,dx,dy){
  const ox=a.x,oy=a.y
  const blocked=()=>solid(g,a)||(a.boss!=null&&g.lanes?.has(cell(a))&&g.z.some(b=>{
   if(b===a||b.h<=0)return false
   const d=(a.x-b.x)**2+(a.y-b.y)**2
   return d<24**2&&d<(ox-b.x)**2+(oy-b.y)**2
  }))
  a.x=Math.max(13,Math.min(g.width-13,a.x+dx))
  if(blocked())a.x=ox
  a.y=Math.max(13,Math.min(g.height-13,a.y+dy))
  if(blocked())a.y=oy
  if(a.i!=null)for(const w of [...g.walls,...g.drums])if(exempt(a,w)&&!inside(a,w,12)){
   w.pass=w.pass.filter(i=>i!==a.i)
  }
 }
 const neighbors=i=>[i-W,i+W,i%W?i-1:-1,(i+1)%W?i+1:-1].filter(j=>j>=0&&j<N)
 const fields=new WeakMap()
 function routes(g,ignore=false){
  const live=g.players.filter(p=>p.h>0)
  const key=[g.rev,...live.map(p=>cell(p)*2+p.i)].join('/')
  let cache=fields.get(g)
  if(!cache||key!==cache.key){cache={key};fields.set(g,cache)}
  if(cache[ignore])return cache[ignore]
  const N=W*g.height/40
  const next=new Int16Array(N).fill(-1),who=new Int8Array(N).fill(-1),steps=new Int16Array(N),queue=[]
  for(let i=0;i<N;i++)if(at(i).x>g.width||(ignore?g.walls.some(w=>!w.built&&inside(at(i),w,12)):solid(g,at(i))))next[i]=-2
  for(let p of live){
   let i=cell(p)
   if(next[i]===-2)i=neighbors(i).find(j=>next[j]===-1&&clear(g,p,at(j),12,ignore))
   if(i!=null&&next[i]===-1){next[i]=i;who[i]=p.i;queue.push(i)}
  }
  for(let h=0;h<queue.length;h++){
   let i=queue[h]
   for(let j of neighbors(i))if(next[j]===-1&&clear(g,at(i),at(j),12,ignore)){
    next[j]=i;steps[j]=steps[i]+1;who[j]=who[i];queue.push(j)
   }
  }
  return cache[ignore]={next,who,queue,steps}
 }
 function target(g,a,nearest){
  if(clear(g,a,nearest,12))return nearest
  let i=cell(a),f=routes(g),sealed=false
  if(f.next[i]<0){
   const j=neighbors(i).filter(k=>f.next[k]>=0&&clear(g,a,at(k),12)).sort((x,y)=>f.steps[x]-f.steps[y])[0]
   if(j!=null)return at(j)
   // No route around the barricades: walk up to the first one and wait.
   f=routes(g,true);sealed=true
  }
  if(f.next[i]<0)return nearest
  let j=f.next[i]
  if(j===i)return g.players[f.who[j]]
  for(let n=0;n<4&&f.next[j]!==j&&clear(g,a,at(f.next[j]),12,sealed);n++)j=f.next[j]
  if(!clear(g,a,at(j),12,sealed)&&clear(g,a,at(i),12,sealed))return at(i)
  return at(j)
 }
 function spot(g,p){
  const x=Math.floor(p.x/30)*30+15,y=Math.floor(p.y/40)*40+20
  const w={x,y,w:15,b:20,built:true}
  const valid=!g.walls.some(a=>inside(w,a))&&!g.drums.some(a=>inside(a,w,14))
   &&!g.z.some(a=>inside(a,w,12))&&!g.mines.some(a=>inside(a,w))
  return {...w,valid,pass:g.players.filter(q=>inside(q,w,12)).map(q=>q.i)}
 }
 return {routes,target,move,solid,exempt,clear,at,spot,inside}
})()
if(typeof module!=='undefined')module.exports=Nav
