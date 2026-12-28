'use strict'
const E=require('./game'),N=require('./navigation'),{defaults,dist,checked}=require('./rules')
const assert=require('node:assert/strict')
function arena(level=31,two=false){
 const g=E.arena({map:2,heroes:two?[0,1]:[0],level},defaults())
 g.nextSpawn=999;g.bossTimes=[]
 return g
}
function advance(g,n=1,k=0,q=0){
 for(let i=0;i<n;i++)E.step(g,[k,q],1/60)
}
function z(x,y,h=2){return {x,y,h,max:h,hit:0,fire:1,burst:0,attack:0,boss:false}}
function fireball(p){return {x:p.x-2,y:p.y,vx:120,vy:0,t:1,fireball:true}}
function wall(x,y,hp=10){return {x,y,w:30,b:40,built:true,hp,max:hp}}
function finish(g){
 E.debug(g,'skip')
 advance(g);assert.equal(g.phase,'clear')
 advance(g,160);assert.equal(g.phase,'horde')
}
{
 const g=arena(1),p=g.players[0]
 assert.equal(g.kit[1],null)
 finish(g);assert.equal(p.ammo[1],60)
 p.ammo[1]=13
 for(let i=2;i<=5;i++)finish(g)
 assert.equal(p.ammo[1],13);assert.equal(p.ammo[2],20);assert.equal(p.ammo[3],5)
 p.w=2;advance(g,90,16);assert.equal(p.ammo[2],18)
 p.ammo[3]=1
 for(let i=6;i<=10;i++)finish(g)
 assert.equal(g.kit[2].cap,40);assert.equal(p.ammo[2],18);assert.equal(p.ammo[3],6)
 for(let i=11;i<=15;i++)finish(g)
 advance(g,65,16);assert.equal(p.ammo[2],15)
 for(let i=16;i<=24;i++)finish(g)
 assert.equal(g.kit[9].cap,40);assert.equal(p.ammo[9],10)
}
{
 const g=arena(10,true),[a,b]=g.players
 const box=type=>g.supplies.push({x:a.x,y:a.y,type})
 box(1);advance(g,150);assert.equal(g.supplies.length,1)
 a.ammo[6]=0;advance(g);assert.equal(a.ammo[6],2)
 box(2);advance(g);assert.equal(a.ammo[6],3)
 box(1);advance(g,1,8192);assert.equal(a.bag,1)
 box(2);advance(g);advance(g,1,8192);assert.equal(a.bag,1);assert.equal(g.supplies.length,1)
 b.ammo[1]=0;advance(g,30);assert.equal(b.ammo[1],0)
 advance(g,1,0,8192);assert.equal(b.ammo[1],30);assert.equal(a.bag,0)
 advance(g,1,8192);assert.equal(a.bag,2)
 a.ammo[2]=0;advance(g,1,4096);assert.equal(a.ammo[2],20);assert.equal(a.bag,0)
 box(2);advance(g,1,8192);a.h=1;g.shots.push(fireball(a));advance(g)
 assert.equal(a.h,0);assert.equal(a.bag,0);assert.equal(g.supplies[0].type,2)
 const dropped=g.supplies[0];a.x-=150
 finish(g);assert.equal(g.supplies.length,1)
 b.x=dropped.x;b.ammo[2]=40;advance(g);assert.equal(b.ammo[1],60)
}
{
 const g=arena(),p=g.players[0]
 g.plan.damage=1;g.params.safe=.15
 let stopped=0
 for(let i=0;i<300;i++){
  g.shots.push(fireball(p));advance(g)
  if(p.stunUntil>g.clock)stopped++
 }
 assert(stopped>10&&stopped<40)
}
for(const sealed of [true,false]){
 const g=arena(),p=g.players[0],a=z(340,360)
 Object.assign(p,{x:740,y:360,dx:-1,dy:0})
 for(let y=sealed?40:120;y<800;y+=80)g.walls.push(wall(570,y,1))
 g.z.push(a);advance(g,920)
 if(sealed){
  assert(a.x>520&&a.x<530,a.x);assert.equal(p.h,100);assert.equal(g.walls.length,10)
  advance(g,1,16);advance(g,230)
  assert.equal(g.walls.length,9);assert(p.h<100)
 }else assert(p.h<100,'failed to route '+JSON.stringify(a))
}
{
 const g=arena(),p=g.players[0]
 p.w=3;advance(g,1,16);assert.equal(g.walls.length,1)
 let w=g.walls[0];p.x+=90
 g.shots.push({...fireball(w),y:w.y-21,vx:0,vy:120});advance(g);assert.equal(w.hp,7)
 p.x=w.x;p.y=w.y-60;p.cd=0;p.w=5;advance(g,1,16)
 assert(g.bombs[0].ty>w.y+40)
 advance(g,50);assert(g.fires.length);assert.equal(w.hp,7)
}
for(const id of [4,6,7,8,9]){
 const g=arena(),p=g.players[0];p.w=id;g.god=true
 if(id>=8)g.z.push(z(p.x,p.y+160),z(p.x,p.y+185))
 advance(g,1,16);assert.equal(p.ammo[id],g.kit[id].cap-1)
 if(id===4){p.w=0;p.x=g.drums[0].x;advance(g,20,8);p.dy=1;advance(g,10);advance(g,2,16);advance(g,6);assert.equal(g.drums.length,0)}
 if(id===6){g.z.push(z(p.x,p.y+43));advance(g);assert.equal(g.mines.length,0)}
 if(id===7){advance(g,1,16384);assert.equal(g.mines.length,0)}
 if(id<8)assert(g.fires.length)
 if(id>=8){advance(g,30);assert.equal(g.kills,2)}
}
{
 const g=E.arena({map:2,practice:'boss',level:4});advance(g)
 assert(g.z.every(a=>a.boss)&&g.z.length===2);g.god=true;for(let i=0;i<1600&&!g.shots.length;i++)advance(g);assert(g.shots.some(b=>b.fireball))
 g.z[0].h=0;advance(g);assert.equal(g.supplies[0].type,2)
 const c=defaults();c.waves[1]={count:18,bosses:2,health:5};assert.equal(E.arena({},checked(c)).left,18)
}
{
 const g=arena(1),p=g.players[0]
 advance(g,75,16);assert(p.flash<.02)
 finish(g);advance(g,60,16);assert(p.flash>g.clock-.2)
 for(const [level,id] of [[2,1],[6,2],[12,8],[19,9]]){
  const h=arena(level),a=h.players[0];a.w=id
  advance(h,Math.ceil(60*h.kit[id].cd)+3,16)
  assert.equal(a.ammo[id],h.kit[id].cap-2)
 }
 assert.deepEqual(arena().kit.map(v=>v.auto),[true,true,true,false,false,false,false,false,true,true])
}
{
 const c=defaults();c.waves[1]={count:7,bosses:2,duration:30}
 c.params.friendly=0;c.params.waveWait=0;const g=E.arena({map:2},checked(c));g.god=true
 assert.deepEqual(g.bossTimes,[10,20])
 advance(g,599);assert.equal(g.issued,0)
 advance(g);assert.equal(g.issued,1);assert(g.z.at(-1).boss&&!g.z.at(-2).boss&&dist(g.z.at(-1),g.z.at(-2))<5);assert(g.left>0&&g.sent>0)
 E.apply(g,c);assert.deepEqual(g.bossTimes,[20])
 advance(g,599);assert.equal(g.issued,1)
 advance(g);assert.equal(g.issued,2);assert(g.left>0)
 advance(g,600);assert.equal(g.left,0);assert.equal(g.z.length,9)
 E.debug(g,'skip');advance(g);assert.equal(g.phase,'clear')
 assert.equal(E.arena({},c).bossTimes[0],10)
}
console.log('Combat, held fire, wall routing, immunity, upgrades, boxes, explosives and timed bosses passed')

{
 const h=arena(2),p=h.players[0]
 h.z.push(z(p.x-40,p.y))
 h.shots.push({x:p.x-80,y:p.y,vx:240,vy:0,t:1,fireball:true})
 advance(h,30);assert.equal(h.z.length,0);assert.equal(p.h,100);assert.equal(h.kills,0)
}
