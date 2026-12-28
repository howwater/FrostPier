'use strict'
const E=require('./game'),N=require('./navigation'),{dist}=require('./rules')
const assert=require('node:assert/strict')
const g=E.arena(),p=g.players[0]
let failures=0,total=0
for(const [x,y] of [[570,120],[570,360],[640,440],[28,337],[1160,660],[54,735],[775,755],[627,50]]){
 p.x=x;p.y=y;assert(!N.solid(g,p))
 const {queue}=N.routes(g)
 for(const i of queue){
  let a=N.at(i)
  if(a.x>15&&a.x<1185&&a.y>20&&a.y<780)continue
  total++
  for(let t=0;t<1100&&dist(a,p)>30;t++){
   const b=N.target(g,a,p),angle=Math.atan2(b.y-a.y,b.x-a.x)
   N.move(g,a,Math.cos(angle)*2,Math.sin(angle)*2)
  }
  if(dist(a,p)>30&&failures++<6)console.log(x,y,i,a,N.target(g,a,p))
 }
}
console.log('Tight routes',total,'failed',failures)
assert.equal(failures,0)
