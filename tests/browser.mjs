import {offline} from './offline.mjs'
import assert from 'node:assert/strict'

await offline(async ({page,click,wait,snap,press,frame,errors})=>{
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
})
