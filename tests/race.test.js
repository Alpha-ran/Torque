import {test} from 'node:test'
import assert from 'node:assert/strict'
import {track,length,angle,course,clamp} from '../src/track.js'
import {Race,step,cars} from '../src/race.js'

function run(r,seconds,keys={}){
 for(let i=0;i<Math.round(seconds/step);i++)r.tick(keys)
}
function drive(b){
 const k=track(b.s+10).k
 return {gas:true,x:clamp((k*b.v*b.v*.18-b.d*1.7-b.vy*.36)/(Math.max(1,b.v)*.205*b.car.turn),-1,1),nitro:Math.abs(k)<.006&&b.v>40}
}
test('closed road frame, height, lane width and curvature stay continuous',()=>{
 for(const {s} of course){
  const a=track(s),b=track(s+.5),p=track(s,a.w)
  assert.ok(Math.abs(angle(b.a-a.a))<.04)
  assert.ok(Math.abs(a.y-b.y)<.15)
  assert.ok(Math.abs(Math.hypot(p.x-a.x,p.z-a.z)-a.w)<.01)
  assert.ok(a.w>7)
 }
 assert.ok(Math.hypot(track(-.01).x-track(.01).x,track(-.01).z-track(.01).z)<.03)
})
test('countdown, start line, reverse crossing, missed gate and reset',()=>{
 const r=new Race(0,true),b=r.player
 run(r,2,{gas:true});assert.equal(b.v,0)
 run(r,3,{gas:true});assert.equal(b.lap,1)
 const gate=b.next
 run(r,4,{stop:true});assert.ok(b.v<0);assert.equal(b.next,gate)
 r.reset();assert.equal(b.d,0);assert.equal(b.next,gate)
 b.s=length-.03;b.v=40;r.tick({gas:true});assert.equal(b.finish,null)
})
test('nitro spends reserve and cannot run while depleted',()=>{
 const r=new Race(1,true),b=r.player
 r.t=0;b.nitro=2
 run(r,1,{gas:true,nitro:true});assert.ok(!b.boost&&b.nitro<2)
})
for(const [idx,car] of cars.entries()){
 test(car.id+' left/right release clears body slip without snapping position',()=>{
  for(const d of [-1,1]){
   const r=new Race(idx,true),b=r.player
   r.t=0;b.v=32
   run(r,.51,{hand:true,x:d,gas:true});assert.ok(d*b.slip>.27)
   const prev=b.s;run(r,.81,{gas:true})
   assert.ok(Math.abs(b.slip)<.01&&Math.abs(b.drift)<.01)
   assert.ok(b.s>prev&&b.nitro>60);assert.ok(b.score>0)
  }
 })
 test(car.id+' solo time trial uses a whole lap and captures replay samples',()=>{
  const r=new Race(idx,true)
  while(!r.player.finish&&r.t<140)r.tick(drive(r.player))
  assert.ok(r.player.finish>0)
  assert.equal(r.player.splits.length,1)
  assert.equal(r.player.next,17)
  assert.ok(r.log.length>800)
 })
}
test('three-lap race: overtake from eighth to first, everyone finishes in elapsed order',()=>{
 const r=new Race()
 assert.equal(r.rank,8)
 let best=8
 while(r.t<290&&r.racers.some(a=>a.finish==null)){
  r.tick(drive(r.player));best=Math.min(best,r.rank)
  for(const b of r.racers)assert.ok(Math.abs(b.d)<track(b.s).w)
 }
 assert.equal(best,1);assert.equal(r.rank,1)
 for(const b of r.racers){
  assert.equal(b.splits.length,3);assert.equal(b.next,49)
  assert.ok(b.finish>=b.splits.reduce((a,c)=>a+c,0)-.001)
 }
 console.log('3 laps / seconds',r.order.map(b=>b.name+' '+b.finish.toFixed(2)).join(' | '))
})
test('rail riding should lose to a competitor',()=>{
 const r=new Race()
 while(!r.player.finish&&r.t<380)r.tick({gas:true})
 assert.ok(r.player.finish&&r.rank>1)
})
for(const [idx,car] of cars.entries()){
 test(car.id+' the expressway crest launches at speed, lands, and stays grounded at low speed',()=>{
  const pass=fast=>{
   const r=new Race(idx,true),b=r.player
   r.t=0;b.s=2110;b.v=fast?car.top:23
   let peak=0
   while(b.s<2340&&r.t<12){
    r.tick({gas:fast,nitro:fast})
    peak=Math.max(peak,b.air)
    if(!fast)b.v=23
   }
   assert.ok(b.s>=2340)
   assert.equal(b.air,0)
   if(fast)assert.equal(r.events.filter(([k])=>k==='land').length,1)
   return peak
  }
  assert.equal(pass(false),0)
  const air=pass(true)
  assert.ok(air>.21&&air<3.6,'peak = '+air)
 })
}
