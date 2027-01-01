import {offline} from './offline.mjs'
import assert from 'node:assert/strict'

await offline(async ({page,click,wait,snap,errors})=>{
 // Generate keyboard inputs against a separate copy of the public simulator.
 // In the browser, only key events are injected. The race state is never touched.
 const {Race,step}=await import('../src/race.js')
 const {track,clamp}=await import('../src/track.js')
 const r=new Race(),b=r.player,keys=[]
 let elapsed=0,xsum=0
 while(!b.finish&&r.t<250){
  const k=track(b.s+13).k
  xsum+=clamp((k*b.v*b.v*.18-b.d*1.8-b.vy*.42)/(Math.max(1,b.v)*.205*b.car.turn),-1,1)
  const x=Math.round(xsum),nitro=Math.abs(k)<.006&&b.v>40
  xsum-=x
  keys.push({x,nitro})
  elapsed+=.12
  while(elapsed>=step&&!b.finish){r.tick({gas:true,x,nitro});elapsed-=step}
 }
 assert.equal(r.rank,1)
 await click('start');await wait('.hud')
 await page.keyboard.down('w')
 for(let i=0;i<keys.length;i+=100){
  await page.evaluate(block=>{
   const set=(code,down)=>{
    window.keysDown??={}
    if(!!window.keysDown[code]===down)return
    window.keysDown[code]=down
    document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
   }
   for(let j=0;j<block.length;j++){
    const {x,nitro}=block[j]
    set('KeyA',x<0);set('KeyD',x>0);set('ShiftLeft',nitro)
    window.advanceFrames(1,j===block.length-1)
    if(document.querySelector('.finish'))break
   }
  },keys.slice(i,i+100))
  console.log(i,await page.locator('#position').allTextContents())
  if(i===700){
   assert.equal(await page.locator('#position b').textContent(),'1')
   await snap('16-lead')
  }
 }
 await page.keyboard.up('w')
 await wait('.finish')
 await snap('17-victory')
 console.log(await page.locator('.finish h1').textContent(),await page.locator('.finish .row').first().textContent())
 assert.equal(await page.locator('.finish h1').textContent(),'VICTORY')
 assert.match(await page.locator('.finish .row').first().textContent(),/YOU/)
 assert.deepEqual(errors,[])
})
