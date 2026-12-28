const assert=require('node:assert/strict'),E=require('./game'),N=require('./navigation'),R=require('./rules')
const tick=(g,n=1,k=0)=>{for(let i=0;i<n;i++)E.step(g,[k],1/60)}
const make=()=>{let g=E.arena({map:3,level:31});g.nextSpawn=1e5;g.bossTimes=[];return g}
const g=make(),p=g.players[0]
assert.equal(g.pads.length,5)
assert(g.walls.some(w=>w.x===585&&w.y===920))
for(const [row,col] of [[13,4],[23,5]]){
 const lanes=Array.from({length:4},(_,i)=>N.solid(g,{x:(col+i-.5)*30,y:row*40+20}))
 assert.deepEqual(lanes,[true,false,false,true])
 const h=make(),a=h.players[0]
 Object.assign(a,{x:col*30+15,y:row*40+20,w:3})
 tick(h,1,16);tick(h,8,1);tick(h,22);tick(h,1,16)
 assert.equal(h.walls.filter(w=>w.built).length,2)
 tick(h,15,4);tick(h,30,8)
 assert(a.y>=row*40+52)
 assert(!N.clear(h,a,{x:a.x,y:row*40-20},12))
}
for(let id of [3,4,6,7]){
 let h=make(),a=h.players[0]
 Object.assign(a,{w:id,x:435,y:580})
 tick(h,1,16)
 const placed=[...h.walls.filter(w=>w.built),...h.drums,...h.mines][0]
 assert.equal(a.x,placed.x);assert.equal(a.y,placed.y)
 tick(h,14,4);tick(h,22,8)
 if(id<=4)assert(a.y>=612);else assert(a.y<580)
}
g.params.hp=200;p.h=200
tick(g)
assert.equal(g.supplies.length,5)
tick(g,1600);assert(g.pads.every(a=>a.timer===null))
const box=g.supplies[0];p.x=box.x;p.y=box.y;p.h=145;tick(g)
assert.equal(p.h,165);assert.equal(g.supplies.length,4)
p.h=200;tick(g,1799);assert.equal(g.supplies.length,4)
g.pause=true;tick(g,120);assert.equal(g.supplies.length,4)
g.pause=false;tick(g);assert.equal(g.supplies.length,5)
tick(g,1800);assert.equal(g.supplies.length,5)
p.h=191;p.ammo[2]=0;tick(g);assert.equal(p.h,200);assert.equal(p.ammo[2],40)
const c=R.defaults()
c.rows[4][5]=7;c.rows[5][4]=.09
assert.equal(R.gear(R.checked(c),11)[1].dmg,7)
assert.equal(R.gear(R.checked(c),11)[1].cd,.09)
const h=E.arena({map:2,tiles:{cols:32,rows:96,items:[[0,1,80,20,10],[2,4,91,1,1,5]]}})
assert.equal(h.height,3840);assert(N.routes(h).queue.some(i=>N.at(i).y>3800))
console.log('Corridor, placement, supply timers, health, weapon overrides and long map OK')
