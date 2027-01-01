import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'

const dir='artifacts/screens'
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({
 executablePath:process.env.CHROMIUM_PATH||undefined,
 args:JSON.parse(process.env.CHROMIUM_ARGS||'["--enable-unsafe-swiftshader"]')
})
try {
 const page=await browser.newPage({viewport:{width:1140,height:642}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message.slice(0,180)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Network request '+r.url().slice(0,90))})
 await page.context().setOffline(true)
 page.setDefaultTimeout(90000)
 // Drive the production animation loop with a test clock. Process every simulation
 // step and keyboard event. Skip rasterizing intermediate frames on software GPUs.
 await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=fn=>{
   if(fn.length===1&&fn.name){window.renderNext=fn;return 12345}
   return raf(fn)
  }
  const gl=WebGL2RenderingContext.prototype
  for(const key of ['drawElements','drawArrays','clear']){
   const real=gl[key]
   gl[key]=function(...args){if(!window.skipRaster)return real.apply(this,args)}
  }
  window.advanceFrames=(frames,finalImage)=>{
   window.clockTime=Math.max(window.clockTime||0,performance.now())
   for(let i=0;i<frames;i++){
    window.skipRaster=!finalImage||i+1<frames
    window.renderNext(window.clockTime+=120)
    if(document.querySelector('.finish'))break
   }
   window.skipRaster=false
  }
 })
 await page.goto(pathToFileURL('artifacts/REBEL-RUSH.html').href)
 const press=key=>page.keyboard.press(key)
 const click=key=>page.locator('[data-do="'+key+'"]').first().click({force:true})
 const wait=selector=>page.waitForFunction(s=>document.querySelector(s),selector,{polling:150})
 const frame=(n=1,shot=true)=>page.evaluate(([n,shot])=>window.advanceFrames(n,shot),[n,shot])
 const snap=async id=>{
  await page.screenshot({path:dir+'/'+id+'.jpg',quality:94})
  console.log(id,await page.evaluate(()=>['timer','position','lap','speed','district','drift'].map(k=>document.getElementById(k)?.textContent).filter(Boolean).join(' / ')))
 }
 await wait('.title')
 await page.evaluate(()=>document.fonts.ready)
 assert.equal(await page.evaluate(()=>typeof window.testRace),'undefined')
 await snap('01-menu')
 await press('h');await press('ArrowDown');await press('ArrowRight')
 await snap('02-settings')
 await press('ArrowLeft');await press('Escape');await click('garage');await wait('.orbit')
 for(let i of [0,1,2]){
  await click('car'+i);await frame();await snap('03-car'+i)
 }
 await click('car0');await click('start');await wait('.hud');await frame()
 await snap('04-grid')
 await press('Escape');await wait('.sheet')
 await snap('05-pause')
 await press('Escape');await wait('.hud')
 for(let i of [1,2,3,0]){
  await press('c');await frame();if(i)await snap('06-camera'+i)
 }
 await page.keyboard.down('w')
 await frame(55);await snap('07-crossing')
 await frame(13);await snap('08-exit')
 await frame(46,false)
 await page.keyboard.down('a');await page.keyboard.down('Space')
 await frame(4);await snap('09-drift')
 await page.keyboard.up('a');await page.keyboard.up('Space')
 await frame(9,false);await press('r');await frame(35,false)
 await page.keyboard.down('Shift');await frame(10);await snap('10-boost')
 await page.keyboard.up('Shift')
 const passed=new Set()
 for(let i=0;i<66;i++){
  await frame(45,false)
  const sector=await page.evaluate(()=>document.getElementById('district')?.textContent)
  if(!sector)break
  if(!passed.has(sector)&&['WANGAN EXPRESS','AZURE TUNNEL','SAKURA AVENUE'].includes(sector)){
   await frame();await snap('11-'+sector.split(' ')[0]);passed.add(sector)
  }
 }
 await page.keyboard.up('w')
 await wait('.finish');await snap('12-finish')
 const rows=await page.locator('.finish .row').allTextContents()
 console.log(rows)
 assert.equal(rows.length,8)
 assert.ok(rows.some(r=>r.includes('YOU')))
 await click('restart');await wait('.hud');await frame()
 assert.equal(await page.locator('#timer').textContent(),'00:00.00')
 await press('Escape');await click('home');await click('mode');await click('start')
 await wait('.hud');await frame()
 assert.equal(await page.locator('#position').textContent(),'TA')
 await page.keyboard.down('w')
 for(let i=0;i<20;i++){
  await frame(55,false)
  if(await page.locator('.finish').count())break
 }
 await page.keyboard.up('w');await wait('.finish')
 await snap('13-personal-best')
 await click('restart');await wait('.hud');await page.keyboard.down('w')
 await frame(55);await page.keyboard.up('w')
 await snap('14-ghost')
 await press('Escape');await click('home');await click('records')
 await snap('15-records')
 const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('torque:tokyo:1')).records)
 assert.ok(stored['KAZE-86_TA'].total>0&&stored['KAZE-86_CIRCUIT'].total>0)
 console.log(stored)
 assert.deepEqual(errors,[])
 console.log('Offline circuit and time attack complete, zero browser errors.')
}finally{await browser.close()}
