const E=require('./game'),R=require('./rules'),assert=require('node:assert/strict')
const make=(level=31)=>{
 const g=E.arena({map:2,level});g.nextSpawn=1e5;g.bossTimes=[]
 Object.assign(g.players[0],{x:500,y:400,dx:1,dy:0})
 return g
}
const tick=(g,n=1,k=0)=>{for(let i=0;i<n;i++)E.step(g,[k],1/60)}
const enemy=(x,y,boss=false)=>({x,y,boss,h:100,max:100,fire:0,attack:0,burst:0,hit:0})
const c=R.defaults()
assert.deepEqual([1,2,3,48,49,100].map(n=>R.wavePlan(c,n).speed),[56,56.5,57,79.5,80,80])
c.waves[2]={speed:56.5};assert.equal(R.checked(c).waves[2].speed,56.5)
for(const [range,speed] of [[120,246],[58,900],[274,100]]){
 const g=make(),red=enemy(621,400,true)
 g.z=[red];g.plan.bossSpeed=0;g.params.fireSpeed=speed;g.params.fireRange=range;g.params.burst=1
 tick(g,120);assert(!red.charge&&!g.shots.length)
 red.x=620;tick(g,1);assert(red.charge)
 for(let i=0;i<40&&!g.shots.length;i++)tick(g)
 const b=g.shots[0];assert(b?.fireball)
 g.z=[];g.players[0].y=100
 tick(g,200)
 assert(Math.abs(b.x-(620-range))<.0001);assert(!g.shots.length)
}
{
 const g=make(30);g.players[0].w=9;tick(g,1,16);assert.equal(g.cuts.length,0)
}
{
 const g=make();g.players[0].w=9
 g.walls.push({x:700,y:400,w:15,b:20})
 tick(g,1,16);assert.equal(g.cuts[0].length,185)
 g.cuts.push({...g.cuts[0]})
 g.plan.speed=0;g.z=[enemy(620,400),enemy(740,400),enemy(600,445)]
 tick(g,60);assert(Math.abs(g.z[0].h-92)<.001);assert.equal(g.z[1].h,100);assert.equal(g.z[2].h,100)
 tick(g,40);assert.equal(g.cuts.length,0)
}
{
 const g=make()
 g.bombs=[{x:700,y:400,tx:700,ty:400,t:1}]
 tick(g);assert.equal(g.blasts[0].r,g.params.grenR)
 tick(g,30);assert.equal(g.blasts.length,1);tick(g,31);assert.equal(g.blasts.length,0)
}
console.log('Exact range, half-step speeds, laser cutoff, heat overlap and explosion timing passed')
