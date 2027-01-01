import './style.css'
import {View} from './view.js'
import {url} from './models.js'
import {Race,cars,clock,step} from './race.js'
import {Mixer} from './audio.js'
import {hud,paint} from './hud.js'
import {clamp,wrap,length} from './track.js'
const $=id=>document.getElementById(id)
const storeKey='torque:tokyo:1'
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
let unable=false
function save(key,o){try{localStorage.setItem(key,JSON.stringify(o))}catch{unable=true}}
const settings={model:0,solo:false,music:46,fx:70,difficulty:1,quality:1,motion:true,ghost:true,view:0,records:{},...read(storeKey,{})}
const saveGame=()=>save(storeKey,settings)
const mixer=new Mixer(settings),app=$('app'),game=$('game')
let view,load,panel='home',back='home',race=null,held={},elapsed=0,last=0,selected=0,notice='',until=0,drag=null,actions=[]
const art=id=>url('art/'+id)
const font=new FontFace('Torque','url('+art('BarlowCondensed_700Bold_Italic.ttf')+')')
document.fonts.add(font);font.load().catch(console.warn)
const icons={car:'M3 17v-6l3-6h12l3 6v6H3 M4 11h16 M6 14h2m8 0h2 M5 17v2m14-2v2',cup:'M7 4h10v5a5 5 0 0 1-10 0V4 M7 6H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5m-4 1v6m-4 0h8',
settings:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4h4v4H8ZM14 10h4v4h-4ZM6 16h4v4H6Z',go:'m4 5 7 7-7 7m10-14 7 7-7 7',left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',play:'m7 4 12 8-12 8Z',restart:'M3 9a9 9 0 1 1 1 8M3 3v6h6'}
const icon=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[id]+'"/></svg>'
const button=(id,label,css='item',extra='')=>'<button class="'+css+'" data-do="'+id+'" '+extra+'>'+label+'</button>'
const item=(id,label,symbol)=>button(id,icon(symbol)+label)
const primary=(id,label)=>button(id,label+icon('go'),'cta')
const photo=()=>'<img class="photo" alt="" src="'+art('menu-tokyo.webp')+'"><div class="shade"></div>'
const screen=body=>'<div class="screen">'+photo()+body+'</div>'
const sheet=(body,bg=true,cls='')=>'<div class="modal">'+(bg?photo():'')+'<section class="sheet '+cls+'">'+body+'</section></div>'
const dataKey=(i=settings.model,solo=settings.solo)=>cars[i].id+(solo?'_TA':'_CIRCUIT')
const current=()=>settings.records[dataKey()]||{}
const hint=()=>'<div class="help">W / ↑　Accelerate<b>S / ↓　Brake · Reverse</b>A · D / ← →　Steer<b>SPACE　Handbrake drift</b>SHIFT　Nitro<b>R　Reset　 C　Camera</b></div>'
const diff=['ROOKIE','STREET','EXPERT'],cams=['CHASE','LOW','DRIVER','FAR']
const hintErr=()=>unable?'<p class="sub">LOCAL SAVE UNAVAILABLE</p>':''
function select(n){
 selected=wrap(n,actions.length||1)
 for(const b of app.querySelectorAll('[data-do],[data-level]'))b.classList.toggle('selected',actions[selected]===(b.dataset.do||b.dataset.level))
}
function show(page){
 panel=page;saveGame()
 if(page!=='race'){$('fx').width=innerWidth;mixer.drive(null);held={}}
 const m=cars[settings.model]
 if(page==='home'){
  actions=['start','mode','garage','records','settings']
  app.innerHTML=screen('<div class="title"><img src="'+art('wordmark.webp')+'" alt="Rebel Rush"><div class="edition">TOKYO STREET SERIES</div></div>'+
    '<div class="mapname"><span>01　/　TOKYO</span><b>SHIBUYA RUN</b></div>'+
    '<div class="actions">'+primary('start','Start race')+'<div class="mode">'+button('mode',icon('left'),'','aria-label="Previous mode"')+
    button('mode',settings.solo?'TIME ATTACK　·　SOLO':'CIRCUIT　·　3 LAPS','')+button('mode',icon('right'),'','aria-label="Next mode"')+'</div>'+
    item('garage','Garage','car')+item('records','Records','cup')+item('settings','Settings','settings')+
    '<div class="carname">ACTIVE CAR <strong>'+m.id+'</strong></div></div>'+
    '<div class="foot"><kbd>↑</kbd><kbd>↓</kbd> SELECT　<kbd>ENTER</kbd> CONFIRM <span class="end"> <kbd>H</kbd>　CONTROLS </span></div>')
 }else if(page==='garage'){
  actions=['start','home']
  const stats=[['TOP SPEED',m.top*3.6/3],['ACCELERATION',m.power*5.4],['DRIFT',m.drift*83],['HANDLING',m.turn*85],['TRACTION',m.grip*19]]
  app.innerHTML='<div class="orbit"></div><div class="garage"><div class="heading"><h1>GARAGE</h1><div class="sub">DRAG 360°　 /　 SCROLL TO ZOOM</div></div>'+
    '<div class="stats"><div class="tag"> 0'+(settings.model+1)+'　/　03</div><h1>'+m.id+'</h1><div class="sub">'+m.type+'</div>'+
    stats.map(([label,n])=>'<div class="stat"><b>'+label+'<span>'+Math.round(n)+'</span></b><i style="--n:'+Math.round(n)+'%"></i></div>').join('')+'</div>'+
    '<div class="choices">'+cars.map((c,i)=>button('car'+i,c.id+'<small>'+c.type+'</small>','plate choice '+(i===settings.model?'on':''),'style="--paint:'+c.color+'"')).join('')+'</div>'+
    '<div class="ga">'+button('home','‹ MENU','nav')+primary('start','RACE')+'</div></div>'
 }else if(page==='records'){
  actions=['home']
  app.innerHTML=sheet('<h1>RECORDS</h1><div class="sub">TOKYO　/　PERSONAL BEST</div>'+
   '<div class="row">CAR<span>TIME ATTACK</span>CIRCUIT</div>'+cars.map((c,i)=>'<div class="row">'+c.id+'<span>'+clock(settings.records[dataKey(i,true)]?.total)+'</span>'+clock(settings.records[dataKey(i,false)]?.total)+'</div>').join('')+
   '<div class="row">FASTEST LAP<span>'+clock(Math.min(...Object.values(settings.records).map(x=>x.lap??Infinity)))+'</span></div>'+hintErr()+button('home','‹ BACK','nav'))
 }else if(page==='settings'){
  actions=['difficulty','quality','motion','ghost','fx','music','back']
  const row=(id,label,v)=>'<div class="row">'+label+button(id,'‹　'+v+'　›','')+'</div>'
  app.innerHTML=sheet('<h1>SETTINGS</h1>'+row('difficulty','RIVALS',diff[settings.difficulty])+row('quality','GRAPHICS',['ECO','BALANCED','HIGH'][settings.quality])+row('motion','SPEED FX',settings.motion?'ON':'OFF')+row('ghost','BEST RUN GHOST',settings.ghost?'ON':'OFF')+
   ['fx','music'].map(k=>'<label class="row">'+(k==='fx'?'SOUND FX':'MUSIC')+'<input type="range" min="0" max="100" step="5" data-level="'+k+'" value="'+settings[k]+'"></label>').join('')+
   hint()+button('back','‹ BACK','nav'),back!=='pause')
 }else if(page==='pause'){
  actions=['resume','restart','settings','home']
  app.innerHTML=sheet('<h1>PAUSED</h1><div class="sub">TOKYO　/　'+m.id+'</div>'+primary('resume','RESUME')+item('restart','RESTART','restart')+item('settings','SETTINGS','settings')+item('home','MAIN MENU','left')+hint(),false)
 }else if(page==='race'){
  actions=[];app.innerHTML=hud(race.solo,settings.view===2,current().lap)
 }else if(page==='loading'){
  actions=[];app.innerHTML='<div class="loading"><div>SHIBUYA RUN<span>LOADING TOKYO ・ 3.94 KM</span></div></div>'
 }
 select(0)
}
function done(){
 const b=race.player,rec=current(),beat=b.finish<(rec.total||Infinity)
 const lap=Math.min(...b.splits),best=Math.min(lap,rec.lap||Infinity)
 settings.records[dataKey()]={total:Math.min(b.finish,rec.total||Infinity),lap:best}
 if(race.solo&&beat)save(dataKey()+'_log',race.log.map(r=>r.map(x=>Math.round(x*1000)/1000)))
 panel='result';saveGame();mixer.drive(null);mixer.beep(950,.46)
 $('fx').width=innerWidth
 const title=race.solo?(beat?'NEW RECORD':'TIME ATTACK'):race.rank===1?'VICTORY':'FINISH　P'+race.rank
 const rows=race.solo?'<div class="row">BEST TIME<span>'+clock(settings.records[dataKey()].total)+'</span></div>':
 race.order.map((a,i)=>'<div class="row '+(a.i?'':'you')+'">0'+(i+1)+'　'+a.name+'<span>'+a.car.id+'</span>'+(a.finish?clock(a.finish):Math.ceil(length*3-a.s)+' M LEFT')+'</div>').join('')
 app.innerHTML=sheet('<h1>'+title+'</h1><div class="sub">TOTAL　'+clock(b.finish)+'　 •　 BEST LAP　'+clock(lap)+'　 •　 DRIFT　'+b.score+'</div>'+rows+
  hintErr()+'<div class="links">'+button('home','‹ MENU','nav')+primary('restart','RETRY')+'</div>',false,'finish')
 actions=['restart','home'];select(0)
}
function prepare(){
 if(!load){
  view=new View(game);view.quality=settings.quality;resize();load=view.load()
 }
 return load
}
async function launch(page){
 show('loading')
 try{
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  await prepare()
  if(page==='garage'){view.orbit=-.82;view.zoom=1;show(page)}
  else{
   race=new Race(settings.model,settings.solo,settings.difficulty)
   const ghost=settings.solo&&settings.ghost?read(dataKey()+'_log',null):null
   view.start(race,ghost);elapsed=0;notice='';until=0
   view.draw(race,.016,settings.view,!settings.motion)
   last=performance.now();show('race')
  }
 }catch(e){
  console.error(e);panel='error'
  app.innerHTML='<div class="loading"><div>COULD NOT LOAD TOKYO<span>CHECK LOCAL ASSETS AND WEBGL 2</span>'+button('reload','RELOAD','')+'</div></div>'
 }
}
function perform(id,delta=1){
 if(!id||panel==='loading')return
 mixer.unlock();mixer.beep()
 if(id==='reload'){location.reload();return}
 if(id==='start'||id==='restart'){launch('race');return}
 if(id==='garage'){launch('garage');return}
 if(id==='settings')back=panel
 if(id==='back')id=back
 if(id==='resume'){last=performance.now();held={};show('race');return}
 if(id==='mode'){settings.solo=!settings.solo;show('home');select(1);return}
 if(/^car\d/.test(id)){settings.model=+id[3];show('garage');return}
 if(panel==='settings'&&actions.includes(id)&&id!=='back'){
  const n=actions.indexOf(id)
  if(['quality','difficulty'].includes(id))settings[id]=wrap(settings[id]+delta,3)
  else if(['fx','music'].includes(id))settings[id]=clamp(settings[id]+10*delta,0,100)
  else settings[id]=!settings[id]
  if(view){view.quality=settings.quality;view.resize()}
  mixer.update();show('settings');select(n);return
 }
 if(id==='home')race=null
 show(id)
}
function press(code){
 held[code]=true
 if(panel==='race'){
  if(code==='Escape'||code==='KeyP')perform('pause')
  if(code==='KeyR')race.reset()
  if(code==='KeyC'){settings.view=(settings.view+1)%4;show('race');notify(cams[settings.view])}
  return
 }
 if(code==='Escape'){if(panel==='settings')perform('back');else if(panel==='pause')perform('resume');else if(panel!=='home')perform('home');return}
 if(code==='KeyH'&&panel==='home')perform('settings')
 if(code==='Enter'||code==='Space')return perform(actions[selected])
 const d=code==='ArrowLeft'||code==='KeyA'?-1:code==='ArrowRight'||code==='KeyD'?1:0
 if(code==='ArrowUp'||code==='KeyW')select(selected-1)
 if(code==='ArrowDown'||code==='KeyS')select(selected+1)
 if(d){
  if(panel==='garage')perform('car'+wrap(settings.model+d,3))
  else if(panel==='home')perform('mode')
  else if(panel==='settings'&&actions[selected]!=='back')perform(actions[selected],d)
  else select(selected+d)
 }
}
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(e.code==='Tab')return
 if(e.target.tagName==='INPUT'&&['ArrowLeft','ArrowRight'].includes(e.code))return
 if(e.target.tagName==='BUTTON'&&['Enter','Space'].includes(e.code))return
 if(e.code.startsWith('Arrow')&&document.activeElement!==document.body)document.activeElement.blur()
 e.preventDefault();if(!e.repeat){mixer.unlock();press(e.code)}
})
document.addEventListener('keyup',e=>{held[e.code]=false})
app.addEventListener('click',e=>{const b=e.target.closest('button');if(b?.dataset.do){b.blur();perform(b.dataset.do)}})
app.addEventListener('input',e=>{
 const k=e.target.dataset.level
 if(k){settings[k]=+e.target.value;saveGame();mixer.update()}
})
app.addEventListener('pointerdown',e=>{
 const b=e.target.closest('[data-key]')
 if(b){b.setPointerCapture(e.pointerId);b.classList.add('down');press(b.dataset.key)}
 if(e.target.matches('.orbit')){e.target.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];view.drag=true}
})
app.addEventListener('pointermove',e=>{
 if(!drag)return
 view.orbit-=(e.clientX-drag[0])*.009
 view.tilt=clamp(view.tilt+(e.clientY-drag[1])*.004,.043,.86)
 drag=[e.clientX,e.clientY]
})
for(let ev of ['pointerup','pointercancel','lostpointercapture'])app.addEventListener(ev,e=>{
 if(e.target.dataset.key){held[e.target.dataset.key]=false;e.target.classList.remove('down')}
 if(drag){view.drag=false;drag=null}
})
app.addEventListener('wheel',e=>{if(panel==='garage')view.zoom=clamp(view.zoom+e.deltaY*.0008,.73,1.5)},{passive:true})
function blur(){held={};if(panel==='race')show('pause')}
addEventListener('blur',blur)
document.addEventListener('visibilitychange',()=>{if(document.hidden){blur();mixer.music?.pause()}else if(mixer.music)mixer.music.play().catch(()=>{})})
function resize(){
 $('fx').width=innerWidth;$('fx').height=innerHeight
 view?.resize()
}
addEventListener('resize',resize)
function notify(msg){notice=msg;until=race.t+1.18}
function frame(time){
 const dt=Math.max(0,Math.min(.12,(time-last)*.001));last=time
 if(panel==='garage')view.garage(settings.model,dt)
 if(panel==='race'){
  const k=held
  const input={x:Number(!!(k.KeyD||k.ArrowRight))-Number(!!(k.KeyA||k.ArrowLeft)),gas:k.KeyW||k.ArrowUp,stop:k.KeyS||k.ArrowDown,
   hand:k.Space,nitro:k.ShiftRight||k.ShiftLeft}
  elapsed+=dt
  while(elapsed>=step&&race.player.finish===null){race.tick(input);elapsed-=step}
  for(let [type,n] of race.events){
   if(type==='count')mixer.beep(n?440:932,n?.14:.32)
   if(type==='lap')notify(n===race.tours?'FINAL LAP':'LAP '+n)
   if(type==='drift'&&n>75)notify('BANKED +'+n)
   if(type==='land')mixer.beep(72,.15)
  }
  race.events.length=0
  mixer.drive(race.player)
  view.draw(race,dt,settings.view,!settings.motion)
  paint(race,settings,race.t<until?notice:'')
  if(race.player.finish!==null)done()
 }
 requestAnimationFrame(frame)
}
resize();show('home');requestAnimationFrame(frame)
// A local QA adapter, erased in production builds.
if(import.meta.env.DEV&&location.search==='?qa')window.testRace=()=>({view,race,panel,settings,perform,paint,done,press,frame})
