import * as T from 'three'
import {assets,vehicle,billboard,canvasTexture} from './models.js'
import {buildCity} from './city.js'
import {track,clamp,angle} from './track.js'
import {TyreMarks,boostBrush} from './traction.js'
import {blockTools} from './blocks.js'
import {cars} from './race.js'
const PI=Math.PI
function studio(a){
 const scene=new T.Scene()
 scene.background=new T.Color(0x101123);scene.fog=new T.Fog(0x1a1632,12,30)
 scene.environment=a.env;scene.environmentIntensity=.85
 const {builder,finish}=blockTools(scene,a.atlas)
 for(let i=0;i<4;i++){
  const yaw=i*PI/2,b=builder(-Math.sin(yaw)*8,-Math.cos(yaw)*8,yaw)
  b.box(0,-.4,-.38,16,7,.6,0x222338)
  b.wall(0,.34,.01,11,5,i%2?'dragon':'shutter',.40)
  for(let e of [-1,1]){
   b.box(e*6,0,0,.5,7,.52,0x070e21)
   b.box(e*5.6,.65,0,.055,5,.28,e>0?0x06eaff:0xff138c)
   b.box(e*3,5.2,2.73,4,.1,.62,0xddfbff)
  }
  for(let j of [.14,.3,5.8])b.box(0,j,.13,16,.041,.086,0x55d4ef)
 }
 finish()
 scene.add(new T.HemisphereLight(0xfbfcff,0xa4b6ea,1.59))
 for(let [x,y,z,c,f] of [[-4,6,-3,0xfff1de,2.49],[3,3,5,0xb6edff,1.6],[0,1,6,0xff359b,.72]]){
  let l=new T.DirectionalLight(c,f);l.position.set(x,y,z);scene.add(l)
 }
 const mesh=(geom,c,y,lit=true)=>{
  const mat=lit?new T.MeshStandardMaterial({color:c,roughness:.61,metalness:.3}):new T.MeshBasicMaterial({color:c})
  const o=new T.Mesh(geom,mat);o.position.y=y;scene.add(o);return o
 }
 mesh(new T.CylinderGeometry(16,16,.2,64),0x13172a,-.53)
 mesh(new T.CylinderGeometry(3.69,3.79,.37,128),0x323951,-.188)
 mesh(new T.CylinderGeometry(3.756,3.77,.044,128),0x04eafa,-.245,false)
 for(let [r,t,c] of [[3.4,.026,0x59efff],[3.55,.036,0x151830],[3.59,.045,0xff3189],[3.11,.012,0xa9b6d8]]){
  mesh(new T.RingGeometry(r,r+t,160),c,.005,false).rotation.x=-PI/2
 }
 return scene
}
function mist(){
 const map=canvasTexture(96,96,c=>{
  const grad=c.createRadialGradient(48,48,4,48,48,46)
  grad.addColorStop(0,'#ffffffff');grad.addColorStop(.48,'#ffffff93');grad.addColorStop(1,'#ffffff00')
  c.fillStyle=grad;c.fillRect(0,0,96,96)
 })
 return Array.from({length:48},()=>{const o=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,transparent:true}));o.visible=false;return o})
}
export class View{
 constructor(el){
  const r=this.r=new T.WebGLRenderer({canvas:el,alpha:false,antialias:true,powerPreference:'high-performance'})
  r.shadowMap.type=T.PCFSoftShadowMap
  this.cam=new T.PerspectiveCamera(58,1,.08,770)
  this.quality=1;this.resize()
 }
 async load(){
  this.a=await assets()
  this.studio=studio(this.a)
  this.fleet=cars.map((c,i)=>vehicle(this.a,i))
  for(let o of this.fleet)this.studio.add(o.car)
  this.orbit=-.82;this.tilt=.23;this.zoom=1
 }
 resize(){
  const w=innerWidth,h=innerHeight
  this.r.setPixelRatio(Math.min(devicePixelRatio,[.82,1.28,1.75][this.quality]))
  this.r.setSize(w,h,false);this.cam.clearViewOffset()
  this.r.shadowMap.enabled=this.quality>0
  this.cam.aspect=w/h;this.cam.updateProjectionMatrix()
 }
 garage(i,dt){
  for(let j=0;j<3;j++)this.fleet[j].car.visible=j===i
  const cam=this.cam
  cam.clearViewOffset()
  if(!this.drag)this.orbit+=dt*.095
  const d=6.9*this.zoom*(cars[i].L/4.6)*Math.max(1,1.73/cam.aspect)
  cam.fov=41;cam.position.set(Math.sin(this.orbit)*d,.64+this.tilt*d,-Math.cos(this.orbit)*d);cam.lookAt(0,.7,0)
  cam.setViewOffset(innerWidth,innerHeight,innerWidth*(cam.aspect<.8?0:.145),innerHeight*(cam.aspect<.8?.105:-.012),innerWidth,innerHeight)
  this.r.render(this.studio,cam)
 }
 start(race,ghost){
  if(!this.city){
   this.city=buildCity(this.a)
   this.traces=new TyreMarks(this.city.scene);this.paintBurst=boostBrush()
   this.fumes=mist();this.fumes.forEach(f=>this.city.scene.add(f))
   this.pIndex=0
   this.players=new Map()
  }
  this.cam.clearViewOffset();this.yaw=null;this.ghostLog=ghost
  this.traces.clear();this.burst=0
  this.fumes.forEach(f=>f.visible=false)
  for(const v of this.players.values())v.car.visible=false
  this.vo=race.racers.map(({i,model})=>{
   const id=i+'-'+model
   if(!this.players.has(id)){
    const v=vehicle(this.a,model)
    this.players.set(id,v);this.city.scene.add(v.car)
   }
   return this.players.get(id)
  })
  this.vo[0].body.add(this.paintBurst)
  if(this.ghost){
   this.city.scene.remove(this.ghost.car)
   this.ghost.car.traverse(o=>{if(o.isMesh)o.material.dispose()})
   this.ghost=null
  }
  if(ghost){
   this.ghost=vehicle(this.a,race.player.model)
   this.ghost.car.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.transparent=true;o.material.depthWrite=false;o.material.opacity=.28;o.material.color.set(0x68f6ff)}})
   this.city.scene.add(this.ghost.car)
  }
 }
 place(o,b){
  const pt=track(b.s,b.d)
  o.car.position.set(pt.x,pt.y+.016,pt.z)
  const grade=pt.grade/Math.max(.8,1-b.d*pt.k)
  o.car.rotation.set(Math.atan(grade),-pt.a,0,'YXZ')
  o.car.rotateY(-b.slip)
  o.body.position.y=b.air||0
  o.chassis.rotation.z=b.roll
  o.chassis.rotation.x=b.air?Math.atan((b.lift||0)/Math.max(20,b.v||0))-Math.atan(grade):b.brake?-.018:0
  o.chassis.position.y=-(b.landing||0)*.048
  for(const mat of o.brakes)mat.emissiveIntensity=b.brake?2.8:.59
  o.shadow.material.opacity=Math.max(.25,.94-(b.air||0)*.34)
  for(let i=0;i<4;i++)o.wheels[i].rotation.set(b.spin,i<2?-b.steer*.28:0,0,'YXZ')
  for(const jet of o.flames){jet.visible=b.boost;jet.scale.z=.79+Math.random()*.47}
  o.car.updateMatrixWorld()
  return pt
 }
 draw(race,dt,view,lessMotion){
  const cam=this.cam,me=race.player,c=this.city
  const {sun,sky,scene}=c
  const car=this.vo[0],pt=this.place(car,me)
  car.car.visible=view!==2
  this.traces.update(me)
  this.burst+=((me.boost&&!lessMotion?1:0)-this.burst)*(1-Math.exp(-dt*12))
  this.paintBurst.visible=this.burst>.03
  if(this.paintBurst.visible){
   for(const o of this.paintBurst.children)o.material.opacity=this.burst
   this.paintBurst.scale.set(.9+Math.sin(race.t*32)*.08,.6+this.burst*.38,1)
  }
  for(let i=1;i<race.racers.length;i++){
   const b=race.racers[i],o=this.vo[i]
   const distance=race.gap(me,b)
   o.car.visible=distance<175&&distance>-22&&b.finish==null
   if(o.car.visible){
    for(const detail of o.trim)detail.visible=distance<39
    this.place(o,b)
   }
  }
  if(this.ghost){
   const t=Math.max(0,race.t)*20,j=Math.floor(t),a=this.ghostLog[j],b=this.ghostLog[j+1]
   this.ghost.car.visible=!!b&&race.t>0
   if(b)this.place(this.ghost,{s:a[0]+(b[0]-a[0])*(t-j),d:a[1]+(b[1]-a[1])*(t-j),slip:a[2],spin:-a[0]*3,steer:0,roll:0,air:a[3]})
  }
  c.lights.forEach((o,i)=>o.material.color.set(race.t>=0?0x1affac:race.t>-3+i%3?0xff1a45:0x38001b))
  const v=Math.max(0,me.v)/80
  const [gap,h,base]=[[7.18,2.29,57],[5.9,1.21,63],[.35,1.05,74],[10.8,4.68,54]][view]
  const boost=me.boost&&!lessMotion,look=track(me.s+12),vel=lessMotion?0:v
  const aim=pt.a+me.slip*(view===2?.75:.27)+angle(look.a-pt.a)*.35
  this.yaw=this.yaw===null?aim:this.yaw+angle(aim-this.yaw)*(1-Math.exp(-dt*12))
  const yaw=this.yaw,camZ=gap+(boost?.45:0)
  const shake=lessMotion?0:me.impact*.14+me.landing*.078
  cam.position.set(pt.x-camZ*Math.sin(yaw),pt.y+h+me.air*(view===2?1:.6)-camZ*pt.grade+shake*Math.sin(race.t*70),pt.z+camZ*Math.cos(yaw))
  const rear=track(me.s-camZ)
  const offset=(cam.position.x-rear.x)*rear.rx+(cam.position.z-rear.z)*rear.rz
  const correction=clamp(offset,-rear.w+.57,rear.w-.57)-offset
  cam.position.x+=correction*rear.rx;cam.position.z+=correction*rear.rz
  cam.position.y=Math.max(cam.position.y,rear.y+.9)
  const ahead=track(me.s+16)
  const pitch=view===2?-.04:view===3?-.25:view===1?-.065:-.094
  cam.rotation.set(pitch+Math.atan((ahead.y-pt.y)/16),-yaw,lessMotion?0:-me.steer*.017*v,'YXZ')
  const f=base+vel*7+(boost?6:0)+(cam.aspect<1.28?10:0)
  cam.fov=this.lastMode!==view?f:cam.fov+(f-cam.fov)*(1-Math.exp(-dt*7))
  this.lastMode=view
  cam.updateProjectionMatrix();sky.position.copy(cam.position)
  const lx=Math.round((pt.x+26*pt.rz)*2)/2,lz=Math.round((pt.z-26*pt.rx)*2)/2
  sun.position.set(lx-64,pt.y+125,lz+41);sun.target.position.set(lx,pt.y,lz)
  if(!me.air&&(Math.abs(me.drift)>.18||me.impact>.27||me.landing>.69)){
   for(let i of [-1,1]){
    const f=this.fumes[this.pIndex++%this.fumes.length],hit=me.impact>.27
    f.position.copy(car.car.localToWorld(new T.Vector3(i*.83,.24,1.63)))
    f.visible=true;f.material.color.set(hit?0xff8821:i>0?0xff3a9f:0x66ecff)
    f.velocity=i*(hit?5:.33);f.life=.5;f.scale.setScalar(hit?.26:.65)
   }
  }
  for(const f of this.fumes)if(f.visible){
   f.life-=dt;f.material.opacity=f.life*1.42
   if(f.life<=0){f.visible=false;continue}
   f.position.y+=dt*1.24;f.position.x+=dt*f.velocity;f.scale.addScalar(dt*1.53)
  }
  this.r.render(scene,cam)
 }
}
