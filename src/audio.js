import {url} from './models.js'
export class Mixer {
 constructor(state){this.state=state}
 unlock(){
  try{
   if(this.ctx){if(this.ctx.state!=='running')this.ctx.resume();return}
   const c=this.ctx=new AudioContext()
   this.bus=c.createGain();this.bus.connect(c.destination)
   this.engine=c.createGain();this.engine.gain.value=0;this.engine.connect(this.bus)
   this.music=new Audio(url('art/overdrive.mp3'));this.music.loop=true
   this.revs=[1,1.019,2,3.01].map((m,i)=>{
    const osc=c.createOscillator(),g=c.createGain();osc.type=i===1?'sawtooth':'triangle'
    g.gain.value=[.51,.13,.23,.13][i];osc.connect(g);g.connect(this.engine);osc.start();return osc
   })
   const buf=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
   const dat=buf.getChannelData(0);for(let j=0;j<dat.length;j++)dat[j]=Math.random()*2-1
   this.noise=(freq,q)=>{
    const b=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain()
    b.buffer=buf;b.loop=true;f.type='bandpass';f.frequency.value=freq;f.Q.value=q;g.gain.value=0
    b.connect(f);f.connect(g);g.connect(this.bus);b.start();return g.gain
   }
   this.tire=this.noise(1800,4);this.air=this.noise(720,.91);this.crash=this.noise(185,.4)
   this.update();this.music.play().catch(()=>{})
  }catch(e){console.warn('Audio failed',e)}
 }
 update(){
  if(!this.music)return
  this.bus.gain.value=this.state.fx/100
  this.music.volume=this.state.music*.005
 }
 beep(freq=618,d=.082){
  if(!this.ctx)return
  const c=this.ctx,g=c.createGain(),o=c.createOscillator()
  o.frequency.value=freq;o.type='triangle';o.connect(g);g.connect(this.bus)
  g.gain.setValueAtTime(.19,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+d)
  o.start();o.stop(c.currentTime+d)
 }
 drive(b){
  if(!this.ctx||!this.engine)return
  const t=this.ctx.currentTime
  const v=b?Math.abs(b.v):0,k=v/80
  this.engine.gain.setTargetAtTime(b?.12+k*.08:0,t,.055)
  this.revs.forEach((o,i)=>o.frequency.setTargetAtTime((41+52*k+Math.min(v,16)*2.9+(v%15)*2.9)*[1,1.013,2,3.011][i]*[1,.79,1.18][b?.model??0],t,.085))
  this.tire.setTargetAtTime(Math.abs(b?.drift||0)*.36,t,.05)
  this.air.setTargetAtTime(k*k*.085+(b?.boost?.32:0),t,.09)
  this.crash.setTargetAtTime((b?.impact||0)*1.28,t,.023)
 }
}
