import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'

const dir='artifacts/screens'
fs.mkdirSync(dir,{recursive:true})
export async function offline(run){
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
  await run({page,click,wait,snap,press,frame,errors})
 }finally{await browser.close()}
}
