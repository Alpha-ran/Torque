import {cockpit as instruments,updateCockpit} from './cockpit.js'
import {track,course,length,district} from './track.js'
import {clock} from './race.js'
const $=id=>document.getElementById(id)
export function hud(solo,cockpit,best){
 return '<div class="hud">'+(cockpit?instruments():'')+
 '<div id="position" class="pos plate"></div><div id="lap" class="lap plate"></div><div id="district" class="district"></div>'+
 '<div class="timer plate"><b id="timer"></b><small>BEST　'+clock(best)+'</small></div>'+
 '<div class="map plate"><canvas width="360" height="360" id="map"></canvas></div>'+
 '<div class="spd plate"><b id="speed">0</b> <span>KM/H</span></div><div class="tank plate">NITRO<div><i id="nitro"></i></div></div>'+
 '<div id="drift" class="drift plate"></div><div class="note" id="note"></div><div class="center" id="count"></div>'+
 '<button class="pause" data-do="pause">PAUSE</button><div class="touch"><div>'+[['ArrowLeft','◀'],['ArrowRight','▶'],['KeyR','R'],['KeyC','C'],['Space','DRIFT'],['ShiftLeft','NOS'],['KeyS','BRAKE'],['KeyW','GAS']].map(([key,n],i)=>(i===4?'</div><div>':'')+'<button data-key="'+key+'">'+n+'</button>').join('')+'</div></div></div>'
}
const sx=x=>139+x*.232,sy=z=>257+z*.232
const path=new Path2D()
for(let pt of course)path.lineTo(sx(pt.x),sy(pt.z))
path.closePath()
export function paint(r,settings,notice){
 const b=r.player
 if($('wheel')){ $('wheel').closest('.cabin').style.setProperty('--paint',b.car.color);updateCockpit(b) }
 const put=(id,val)=>{const n=$(id);if(n.textContent!==val)n.textContent=val}
 if($('position').dataset.val!=r.rank){
  $('position').dataset.val=r.rank;$('position').innerHTML=r.solo?'<b>TA</b>':'<b>'+r.rank+'</b> /8'
 }
 put('lap','LAP　'+Math.max(1,b.lap)+' / '+r.tours)
 put('district',district(b.s))
 put('timer',clock(Math.max(0,r.t)))
 put('speed',''+Math.round(Math.abs(b.v)*3.6))
 $('nitro').style.transform='scaleX('+b.nitro*.01+')'
 $('nitro').style.background=b.boost?'var(--y)':'var(--c)'
 put('drift',b.combo?'DRIFT +'+Math.floor(b.bank)+'　×'+b.combo:'')
 put('count',r.t>0?r.t<.59?'GO!':'':String(Math.min(3,Math.ceil(-r.t))))
 put('note',b.wrong?'REVERSE　·　R  RESET':notice||'')
 const c=$('map').getContext('2d')
 c.clearRect(0,0,360,360);c.lineJoin='round'
 for(const [color,w] of [['#090916',20],['#f7f9ff',10]]){c.lineWidth=w;c.strokeStyle=color;c.stroke(path)}
 c.fillStyle='#ffdd35';c.fillRect(sx(0)-14,sy(0),28,6)
 for(let a of [...r.racers].reverse()){
  const p=track(a.s,a.d)
  c.save();c.translate(sx(p.x),sy(p.z));c.rotate(p.a)
  c.beginPath();c.fillStyle=a.i?'#ff2b8a':'#1deaff';c.strokeStyle='#0e1425';c.lineWidth=3
  if(a.i)c.arc(0,0,7,0,Math.PI*2)
  else{c.moveTo(0,-17);c.lineTo(13,13);c.lineTo(0,8);c.lineTo(-13,13);c.closePath()}
  c.fill();c.stroke();c.restore()
 }
 const {width:w,height:h}=$('fx'),fx=$('fx').getContext('2d')
 fx.clearRect(0,0,w,h)
 if(settings.motion&&(b.boost||b.v>52)){
  fx.save();fx.translate(w/2,h*.4);const k=b.boost?1:Math.min(.31,(b.v-52)/94)
  fx.scale(w,h)
  for(let i=0;i<62;i++){
   const a=i*3.883,x=Math.sin(a),y=Math.cos(a)
   const d=.34+((r.t*1.25+i*.118)% .32)
   fx.fillStyle=i%2?'rgba(20,225,255,'+.69*k+')':'rgba(255,255,255,'+.72*k+')'
   fx.beginPath();fx.moveTo(x*d,y*d);fx.lineTo(x*(d+.19)+y*.0035,y*(d+.19)-x*.0035);fx.lineTo(x*(d+.19),y*(d+.19));fx.fill()
  }
  fx.restore()
 }
 if(b.impact>0){
  const g=fx.createRadialGradient(w/2,h/2,h*.25,w/2,h/2,w*.55)
  g.addColorStop(0,'transparent');g.addColorStop(1,'rgba(255,10,64,'+b.impact+')')
  fx.fillStyle=g;fx.fillRect(0,0,w,h)
 }
}
