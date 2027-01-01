import {clamp,track,length,wrap,angle} from './track.js'
export const cars=[
 {id:'KAZE-86',type:'JDM WIDEBODY',color:'#06edee',top:72,power:16,grip:4.3,turn:1.12,drift:1.08,L:4.265,W:1.91,H:1.28},
 {id:'VULCAN-GT-R',type:'AMERICAN MUSCLE',color:'#ff8a28',top:75,power:18,grip:3.9,turn:0.96,drift:1.18,L:5.02,W:2.01,H:1.44},
 {id:'APEX-V12',type:'EUROPEAN EXOTIC',color:'#bf78ff',top:81,power:14.5,grip:5,turn:1.04,drift:.9,L:4.94,W:2.1,H:1.14}
]
const names=['YOU','REI','AKI','NOVA','RIN','ZEN','LUCKY','KAI']
export const step=1/120
export const clock=t=>Number.isFinite(t)?String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')+'.'+String(Math.floor(t*100)%100).padStart(2,'0'):'--:--.--'
const approach=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt))
function racer(i,model,solo){
 const index=solo?0:i?i-1:7
 return {i,name:names[i],model,car:cars[model],s:-5-index*4.8,d:solo?0:index%2?2.35:-2.35,
 v:0,vy:0,drift:0,steer:0,slip:0,brake:false,boost:false,nitro:60,spin:0,lap:0,next:0,
 time:0,splits:[],finish:null,impact:0,flash:0,score:0,chain:0,combo:0,bank:0,
 avoidance:0,cool:0,contact:0,wrong:false,locked:false,roll:0,
 air:0,lift:0,landing:0}
}
export class Race {
 constructor(model=0,solo=false,difficulty=1){
  this.solo=solo;this.tours=solo?1:3;this.difficulty=difficulty
  this.racers=Array.from({length:solo?1:8},(_,i)=>racer(i,i?(model+i)%3:model,solo))
  this.player=this.racers[0];this.t=-3.35;this.rank=solo?1:8;this.events=[];this.log=[]
 }
 get order(){return [...this.racers].sort((a,b)=>a.finish!=null||b.finish!=null?
   (a.finish??Infinity)-(b.finish??Infinity):b.s-a.s||a.i-b.i)}
 reset(){
  const c=this.player;if(this.t<0||c.finish!=null)return
  // Recover in the same longitudinal position. Moving forward here would allow skipping gates.
  const lane=[0,-4,4,-6.5,6.5].find(d=>!this.racers.some(b=>b.i&&Math.abs(b.d-d)<2.3&&Math.abs(this.gap(c,b))<7))
  Object.assign(c,{d:lane??0,v:Math.max(0,Math.min(16,c.v)),vy:0,steer:0,drift:0,slip:0,contact:1.3,impact:0,chain:0,combo:0,bank:0,roll:0,air:0,lift:0,landing:0})
 }
 gap(a,b){return wrap(b.s-a.s+length/2,length)-length/2}
 inputAI(b,dt,p){
  const s=b.s, k=track(s+18).k
  const next=track(s+53)
  let goal=0,base=difficultySpeed[this.difficulty]+(8-b.i)*1.13,limit=base
  for(let ahead of [0,25,50,80,115]){
   const cur=Math.abs(track(s+ahead).k)
   limit=Math.min(limit,Math.sqrt(43/Math.max(.001,cur)+ahead*42))
  }
  goal=clamp(k*170-next.k*100,-3.8,3.8)+Math.sin(s*.016+b.i*6.9)*1.5
  let threat=null,dist=35
  for(const c of this.racers){
   if(c===b||c.contact>0||c.finish!=null)continue
   const diff=this.gap(b,c)
   if(diff>0&&diff<dist&&Math.abs(c.d-b.d)<3.1){dist=diff;threat=c}
  }
  b.cool-=dt
  if(threat){
   if(b.cool<=0){
    const choices=[threat.d-3.45,threat.d+3.45].filter(v=>Math.abs(v)<p.w-1.55)
    const cost=v=>this.racers.reduce((sum,c)=>c!==b&&Math.abs(this.gap(b,c))<17&&Math.abs(c.d-v)<2.4?sum+12:sum,Math.abs(v-b.d))
    b.avoidance=choices.sort((a,z)=>cost(a)-cost(z))[0]??0;b.cool=.65
   }
   if(dist<9)limit=Math.min(limit,Math.max(11,threat.v-1))
  }
  if(b.cool>0)goal=b.avoidance
  if(this.t<1.5)goal=b.d
  b.steer=approach(b.steer,clamp((goal-b.d)*.31,-1,1),6,dt)
  b.vy=approach(b.vy,b.steer*8,5,dt)
  b.brake=b.v>limit+2
  b.v+=clamp(limit-b.v,-26*dt,(13.6-b.i*.48)*dt)
  b.slip=approach(b.slip,b.vy*.025+clamp(k*b.v*.14,-.21,.21),5,dt)
 }
 drive(b,input,dt,p){
  let {car}=b
  b.steer=approach(b.steer,input.x||0,input.x?10:14,dt)
  const hand=input.hand&&b.v>10&&!b.air, dir=Math.sign(b.v)||1
  b.drift=approach(b.drift,hand?b.steer*car.drift:0,hand?5.3:7.7,dt)
  b.brake=input.stop||hand
  if(!input.nitro||b.nitro>=20)b.locked=false
  b.boost=!!input.nitro&&!b.locked&&b.v>4&&b.nitro>0&&!b.brake
  const max=car.top+(b.boost?19:0)
  if(b.boost){b.nitro-=dt*24;if(b.nitro<=0)b.locked=true}
  let drive=input.gas?car.power*(b.v<0?1.8:1-.65*Math.max(0,b.v/max)**2):0
  if(input.stop)drive=b.v>0?-31:-8
  else if(!input.gas)drive=-Math.sign(b.v)*Math.min(Math.abs(b.v)/dt,5.5)
  drive+=(b.boost?21:0)-(hand?12:0)-p.grade*15-((b.v>max)?19:0)
  b.v=clamp(b.v+drive*dt,-12,Math.max(b.v,max))
  if(Math.abs(b.v)<.08&&!input.gas&&!input.stop)b.v=0
  b.wrong=b.v<-2
  // In a road frame, the unfollowed fraction of corner force pushes toward the outside.
  const speed=Math.abs(b.v),side=b.steer*car.turn*(hand?.24:.205)+b.drift*.075
  const load=clamp(p.k*speed*speed*.18,-22,22)
  const target=clamp(side*b.v-load,-26,26)
  if(!b.air)b.vy=approach(b.vy,target,hand?3.6:car.grip*(input.x?1.25:1.7),dt)
  b.slip=approach(b.slip,(b.steer*.14*dir+b.drift*.46)*clamp(speed/14,0,1),hand?7:11,dt)
  if(hand&&Math.abs(b.drift)>.25&&b.impact<.1){
   b.chain+=dt
   b.combo=1+Math.min(4,Math.floor(b.chain/1.15))
   b.bank+=speed*Math.abs(b.drift)*dt*7*b.combo
   b.nitro+=dt*17*Math.abs(b.drift)
  }else if(Math.abs(b.drift)<.18&&b.combo){
   b.score+=Math.floor(b.bank);this.events.push(['drift',Math.floor(b.bank)]);b.bank=0;b.combo=0;b.chain=0
  }
  b.nitro=clamp(b.nitro+((speed>25&&!b.boost)?1.45*dt:0),0,100)
 }
 hit(b,s){
  if(!b.i&&b.impact<.12)this.events.push(['crash',s])
  b.impact=.38;b.chain=b.bank=b.combo=0
 }
 advance(b,oldS,dt){
  // Sequential gates every 1/16 lap. A gate can be credited only on a forward crossing.
  let gate=b.next*length/16
  while(oldS<gate&&b.s>=gate&&b.finish==null){
   if(b.next%16===0){
    const time=this.t-dt*(b.s-gate)/(b.s-oldS)
    if(b.lap>0)b.splits.push(time-b.time)
    if(b.lap===this.tours){b.finish=time;if(!b.i)this.events.push(['finish',time])}
    else{b.lap++;if(b.lap>1&&!b.i)this.events.push(['lap',b.lap])}
    b.time=time
   }
   gate=(++b.next)*length/16
  }
 }
 tick(input,dt=step){
  const prev=this.t
  this.t+=dt
  if(Math.ceil(-prev)!==Math.ceil(-this.t)&&prev<0)this.events.push(['count',Math.max(0,Math.ceil(-this.t))])
  if(this.t<0)return
  for(const b of this.racers){
   if(b.finish!=null)continue
   const p=track(b.s),oldS=b.s
   b.impact=Math.max(0,b.impact-dt);b.contact=Math.max(0,b.contact-dt)
   if(b.i)this.inputAI(b,dt,p);else this.drive(b,input,dt,p)
   b.d+=b.vy*dt
   b.roll=approach(b.roll,clamp(-b.steer*b.v*.00095,-.065,.065),6,dt)
   b.s+=b.v*dt*Math.cos(b.drift*.3)/clamp(1-b.d*p.k,.81,1.19)
   // Carry vertical momentum over the expressway crest. Ignore tiny differences
   // between the smoothed tangent and the piecewise linear asphalt mesh.
   const next=track(b.s),ds=b.s-oldS
   b.landing=Math.max(0,b.landing-dt*3.3)
   if(!b.air && p.s>2128 && p.s<2159 && b.v>48 &&
      (p.grade-track(oldS+3).grade)*b.v*b.v>54){
    b.lift=p.grade*ds/dt
    b.air=.003
   }
   if(b.air){
    const above=b.air+p.y+b.lift*dt-9*dt*dt-next.y
    b.lift-=18*dt
    if(above<=0){
     b.landing=clamp((next.grade*b.v-b.lift)/7,0,1)
     if(!b.i&&b.landing>.3)this.events.push(['land',b.landing])
     b.lift=0
    }
    b.air=Math.max(0,above)
   }
   b.spin-=b.v*dt/.34
   this.advance(b,oldS,dt)
  }
  for(let i=0;i<this.racers.length;i++){
   const a=this.racers[i];if(a.finish!=null||a.contact>0)continue
   for(const b of this.racers.slice(i+1)){
    if(b.finish!=null||b.contact>0||Math.abs(b.air-a.air)>1.45)continue
    const sep=this.gap(a,b),side=b.d-a.d
    const pen=(a.car.W+b.car.W)/2+.05-Math.abs(side)
    if(pen<=0||Math.abs(sep)>(a.car.L+b.car.L)*.49)continue
    const dir=side>=0?1:-1
    const [back,front]=sep>=0?[a,b]:[b,a]
    if(back.v>front.v+1){
     const diff=back.v-front.v
     back.v-=diff*.63;front.v+=diff*.28
     if(diff>4)this.hit(a,diff)
    }
    a.d-=dir*pen*.51;b.d+=dir*pen*.51
    a.vy-=dir*1.2;b.vy+=dir*1.2
   }
  }
  for(const b of this.racers){
   let border=track(b.s).w-b.car.W/2-.16-Math.abs(Math.sin(b.slip))*b.car.L*.37
   if(Math.abs(b.d)>border){
    if(!b.impact&&Math.abs(b.vy)>1.05){b.v*=.70;this.hit(b,Math.abs(b.vy))}
    b.v*=1-1.3*dt;b.d=Math.sign(b.d)*(border-.09);b.vy=-Math.sign(b.d)*Math.max(1.4,Math.abs(b.vy)*.31)
    b.drift*=.55
   }
  }
  this.rank=this.order.indexOf(this.player)+1
  if(this.solo&&this.log.length<36000&&this.t>=this.log.length*.05)this.log.push([this.player.s,this.player.d,this.player.slip,this.player.air])
 }
}
const difficultySpeed=[50,59,67]
