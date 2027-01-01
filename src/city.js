import * as T from 'three'
import {Batch,blockTools} from './blocks.js'
import {track,course,length,wrap} from './track.js'
import {canvasTexture} from './models.js'
const PI=Math.PI
const V=(x,y,z)=>new T.Vector3(x,y,z)
function roadways(scene,assets){
 const surface=new Batch(),lines=new Batch(),walks=new Batch(),kerbs=new Batch(),walls=new Batch()
 const roadpt=(s,d,h=0)=>{const p=track(s,d);return [p.x,p.y+h,p.z]}
 const edge=(s,k,h=0)=>roadpt(s,Math.sign(k)*(track(s).w+Math.abs(k)-1),h)
 const N=Math.ceil(length/2.25),ds=length/N
 const stripe=(u,v,l,r,col=0xf8f5e9,h=.012)=>lines.quad(roadpt(u,l,h),roadpt(u,r,h),roadpt(v,r,h),roadpt(v,l,h),col)
 for(let i=0;i<N;i++){
  const u=i*ds,v=u+ds
  const p=track(u),q=track(v)
  const crossing=u>35&&u<91
  const shade=u>3130&&u<3385 ? .42:1
  surface.quad(edge(u,-1),edge(u,1),edge(v,1),edge(v,-1),0xd6deeb,null,shade,[0,u/8,2,ds/8])
  if(!crossing){
   for(const sign of [-1,1]){
    const curb=(s,d,h)=>edge(s,sign*(1+d),h)
    const bridge=u>1670&&u<2830
    const depth=bridge?1.52:7
    walks.quad(curb(u,0,.145),curb(u,depth,.145),curb(v,depth,.145),curb(v,0,.145),0xf2f5ff,null,1,[0,u/4,depth/4,ds/4])
    kerbs.quad(curb(u,depth,.145),curb(v,depth,.145),curb(v,depth,-1.5),curb(u,depth,-1.5),0x404a65)
    if(!bridge){
     kerbs.quad(curb(u,7,.083),curb(v,7,.083),curb(v,25,-.36),curb(u,25,-.36),0x828aa2)
    }else{
     kerbs.quad(curb(u,1.25,.14),curb(v,1.25,.14),curb(v,1.25,1.23),curb(u,1.25,1.23),0x344966)
     kerbs.quad(curb(u,1.25,1.23),curb(v,1.25,1.23),curb(v,1.25,1.31),curb(u,1.25,1.31),0xffde48)
    }
    kerbs.quad(curb(u,0,-.04),curb(v,0,-.04),curb(v,0,.16),curb(u,0,.16),0x9096ac)
    kerbs.quad(curb(u,-.0,.161),curb(v,0,.161),curb(v,.31,.161),curb(u,.31,.161),i%4<2?0xff3063:0xffffff)
    if(!bridge)kerbs.quad(curb(u,2.4,.16),curb(v,2.4,.16),curb(v,2.63,.16),curb(u,2.63,.16),0xffc456)
    stripe(u,v,sign*(p.w-.35),sign*(p.w-.17))
    if(i%4===0)stripe(u,v,sign*4.45,sign*4.59)
    if(u>1610&&u<2870||u>3100&&u<3390||Math.abs(p.k)>.009){
     const [l,r]=sign>0?[v,u]:[u,v]
     walls.quad(curb(l,.05,.14),curb(r,.05,.14),curb(r,.05,1.1),curb(l,.05,1.1),0xeeeeff,
       Math.abs(p.k)>.009?(p.k>0?'turn-right':'turn-left'):Math.floor(i/9)%2?'wall-pink':'wall-aqua')
    }
   }
   if(i%4<2)stripe(u,v,-.086,.086)
  }
 }
 for(let i=0;i<8;i++){
  const s=-5-i*4.8,d=i%2?2.35:-2.35
  stripe(s+2.7,s+2.91,d-1.58,d+1.58);stripe(s+2.3,s+2.5,d-.7,d+.7,0xffdb33)
  for(const e of [-1,1])stripe(s+1.42,s+2.71,d+1.41*e,d+1.58*e)
 }
 for(let j=0;j<3;j++)for(let i=0;i<40;i++)stripe(j*.46,(j+1)*.46,(i-20)*.46,(i-19)*.46,(i+j)%2?0x151928:0xffffff,.028)
 // Flat station plaza, inset roads and five crossing bands. No change to the physical surface.
 const flat=(x,z,X,Z,h,col)=>lines.quad([x,h,z],[X,h,z],[X,h,Z],[x,h,Z],col)
 flat(-61,-92,58,-34,-.045,0x415069)
 function zebra(x,z,X,Z,w,n){
  const a=Math.atan2(Z-z,X-x)
  const point=(i,k)=>[x+(X-x)*i/n-Math.sin(a)*k,.034,z+(Z-z)*i/n+Math.cos(a)*k]
  for(let i=0;i<n;i++)lines.quad(point(i,-w),point(i+.56,-w),point(i+.56,w),point(i,w),0xfafafa)
 }
 zebra(-14,-42,12,-42,2.6,17);zebra(14,-46,15,-77,2.6,19);zebra(-25,-81,10,-81,2.6,22)
 zebra(-19,-46,-31,-76,2.5,19);zebra(-16,-76,9,-48,2.7,21)
 for(const [g,map] of [[surface,assets.road],[walks,assets.walk],[lines,null],[kerbs,null],[walls,assets.atlas]]){
  const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true})
  const o=g.mesh(mat);scene.add(o)
 }
}
function skyline(scene){
 const sky=canvasTexture(2048,512,(c,w,h)=>{
  const gr=c.createLinearGradient(0,0,0,h)
  gr.addColorStop(0,'#1164ec');gr.addColorStop(.35,'#238eff');gr.addColorStop(.67,'#8ee2ff');gr.addColorStop(.84,'#fff5e6')
  c.fillStyle=gr;c.fillRect(0,0,w,h)
  let r=98,random=()=>((r=48271*r%2147483647)/2147483647)
  for(let n=0;n<34;n++){
   let x=random()*w,y=155+random()*206,s=.4+random()*.75
   for(let j=0;j<24;j++){
    const a=(random()-.5)*144*s
    c.fillStyle=j<8?'#cdeaff':'#f9ffff';c.beginPath()
    c.ellipse(x+a,y+Math.abs(a)*.2-random()*13*s,(8+random()*38)*s,(4+random()*23)*s,0,0,Math.PI*2);c.fill()
   }
  }
 })
 const dome=new T.Mesh(new T.SphereGeometry(640,48,32),new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false,depthWrite:false}))
 dome.renderOrder=-10;scene.add(dome);return dome
}
export function buildCity(assets){
 const scene=new T.Scene(),sky=skyline(scene)
 scene.fog=new T.FogExp2(0xaedaf7,.00445);scene.environment=assets.env;scene.environmentIntensity=.54
 const hemi=new T.HemisphereLight(0xf5fbff,0x9fb4e7,1.64);scene.add(hemi)
 const sun=new T.DirectionalLight(0xfff2dc,2.24);scene.add(sun,sun.target)
 sun.castShadow=true;sun.shadow.mapSize.set(1536,1536)
 Object.assign(sun.shadow.camera,{left:-65,right:65,top:70,bottom:-70,near:2,far:310})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.055;sun.shadow.bias=-.00018
 const ocean=new T.Mesh(new T.PlaneGeometry(4200,4200),new T.MeshBasicMaterial({color:0x159aca}))
 ocean.rotation.x=-PI/2;ocean.position.y=-4;scene.add(ocean)
 roadways(scene,assets)
 const {builder:B,finish}=blockTools(scene,assets.atlas)
 let seed=90071
 const rand=()=>((seed=48271*seed%2147483647)/2147483647)
 const pick=a=>a[Math.floor(rand()*a.length)]
 const blue=0x263555,silver=0xb1c4d5,cream=0xe7e3dc,ink=0x1d273a,hot=0xff2479,gold=0xffcd21,sea=0x00e4eb
 const trim=[hot,sea,gold,0xf83d26,0x512cae,0x4b93ed]
 const shops=['f-record','f-kissa','f-arcade','f-ramen','A1','A2','A3','A4']
 const ads=['d-helmet','kitsune','d-tiger','koi']
 const signs=['s-diner','s-book','s-play','s-sound','tea','shoes','noodle','lens']
 const towers=['office-blue','tower-x','apartment-brick','B4','B2','B3']
 const floors=[0x9daacc,0xffedc9,0xccd6e0,0x6685a5,0xb79594,0xece4e5]
 const roadGrid=course.filter((_,i)=>i%3===0)
 function valid(x,z,r){
  for(const p of roadGrid)if((x-p.x)**2+(z-p.z)**2<(p.w+r)**2)return false
  return true
 }
 function street(x,z,y,a,w,h,d,art,near=true){
  const {box,wall,p,t}=B(x,z,a,y),base=pick(floors)
  box(0,-6,-d/2,w,h+6,d,base)
  wall(0,.05,.034,w-.19,h-.15,art)
  const col=pick(trim)
  for(const e of [-1,1]){
   for(let j=0;j<2;j++){
    const k=e*(w/2+.02),q=-d*j*.5
    t.quad(p(k,0,q),p(k,0,q-d*.5),p(k,h,q-d*.5),p(k,h,q),0xffffff,near?'office-blue':art,e>0?.74:.54)
   }
  }
  box(0,h-.4,-d*.5,w+.45,.48,d+.39,silver)
  box(.13*w,h,-d*.51,w*.5,2+rand()*4,d*.38,pick(floors))
  if(!near)return
  const foyer=h*.236
  box(0,foyer-.53,.52,w*.97,.48,1.21,col)
  box(0,foyer-.62,.65,w*.99,.13,1.25,ink)
  for(const e of [-1,1])box((w*.5-.09)*e,0,.14,.21,h,.25,cream)
  for(let n=-1;n<=1;n++)box(n*w*.28,.12,.095,.088,foyer-.72,.14,blue)
  if(rand()<.71){
   const k=(w*.5-.43)*(rand()<.5?-1:1)
   box(k,foyer+.51,.62,1.7,6.64,1.33,ink)
   wall(k,foyer+.58,1.31,1.62,6.46,pick(signs))
  }
  if(rand()<.46){
   const high=w*.52
   for(const e of [-1,1])box(e*w*.31,h,-1.25,.2,high+1,.25,blue)
   box(0,h+.64,-1,w,high+.2,.32,blue);wall(0,h+.74,-.81,w-.2,high,pick(ads))
  }else box(-w*.25,h,-d*.39,.09,6,.09,ink)
  if(rand()<.38){box(w*.31,0,1.05,1.22,2.05,.86,0xccdbee);wall(w*.31,0,1.5,1.21,2.04,pick(['coffee','soda']))}
 }
 function tree(x,z,y,s,a=0){
  const {box,wall,b,p}=B(x,z,a,y)
  box(0,0,0,.26*s,4.9*s,.26*s,0x643748)
  box(0,0,0,1.5,.37,1.5,0xadb1b4);box(0,.37,0,1.32,.22,1.32,0x407345)
  const art=rand()<.22?'sakura':'zelkova'
  for(let j=0;j<4;j++){
   const br=B(x,z,a+j*PI/2,y)
   br.wall(s*.67,s*1.98,0,4.68*s,4.78*s,art,1.08)
   br.wall(-s*.35,s*2.94,.15,3.24*s,4.1*s,art,1.17)
  }
 }
 // Station: real depth on the closed approaches, uninterrupted line of sight to the next turn.
 const hero=(name,x,z,yaw,y=0)=>{
  const o=assets.buildings.getObjectByName(name).clone();o.rotation.y=yaw;o.position.set(x,y,z);scene.add(o)
 }
 hero('QFront',10,-114,-.12)
 hero('Vibe',-22,-121,.13)
 const cyl=track(172,24)
 hero('109',cyl.x,cyl.z,-.54,cyl.y-.45)
 let pl=B(0,0)
 pl.box(0,-2.2,-72,156,2.11,94,0x545e78)
 // Ground under the crossing, stepped city blocks and the port. Keep the bay open.
 pl.box(-441,-12,-330,1492,11.7,1700,0x66758b)
 pl.box(637,-12,225,664,11.6,650,0x606e84)
 pl.box(637,-12,-1110,664,11.6,140,0x687899)
 pl.box(-12,5.1,-109,8.3,1.6,.4,ink);pl.wall(-12,5.13,-108.77,8.23,1.57,'s-center-gai')
 for(const k of [-16,-8])pl.box(k,-.5,-109,.2,6.5,.3,silver)
 for(let i=0;i<4;i++)street(-13+(i%2?4.7:-4.75),-114-i*5,0,i%2?-1.1:1.1,6,24+i*3,6,shops[i])
 street(28,-79,0,-.7,23,39,23,'f-mall-panels',false)
 const m=B(28,-79,-.7);m.box(0,0,.4,20,9,1.1,blue);m.wall(0,.2,1,19.8,8.6,'f-book-lobby')
 m.box(-2,11,.4,16,24,1,ink);m.wall(-2,11.25,1,15.6,23.4,'A2')
 for(let i=0;i<4;i++)street(18+i*11,-37,0,0,10.6,24+rand()*31,11,shops[i+3])
 for(let i=0;i<4;i++)street(-36-i*11,-63+i*5,0,.5,10.8,23+rand()*19,11,shops[i])
 for(let x of [-1,1]){
  let corner=B(x*18,-54,-x*1.4)
  for(let i=0;i<4;i++){
   if(x<0&&i>1)continue
   corner.box(i*4-4,.03,-4,3.98,1.25,.54,ink)
   corner.wall(i*4-4,.14,-3.715,3.86,.89,'turn-left')
  }
  for(let i=0;i<3;i++){
   const k=B(x*(18+5*i),-39,.4);k.box(0,0,0,.18,6.6,.18,ink)
   k.box(-x*1.9,6.36,0,4,.11,.12,ink);k.box(-x*3,5.8,0,1.45,.55,.3,ink)
   k.box(-x*3-.46,5.91,.156,.3,.3,.02,0x3affb6)
  }
 }
 // Shop fronts and offices are set back according to the complete footprint.
 const plots=[]
 for(let side of [-1,1]){
  let last=-1
  for(let s=0;s<length;){
   const shop=s<500||s>length-225||s>840&&s<1220
   const w=shop?8+rand()*5:13+rand()*9
   const u=s+w/2;s+=w+rand()*2+.75
   if(u>28&&u<(side===1?216:105)||u>1750&&u<2710||u>3130&&u<3385)continue
   const h=shop?w*(2.12+rand()*1.08):32+rand()*39
   const d=shop?10:14,loc=track(u),radius=Math.hypot(d,w)/2
   let distance=loc.w+(shop?5.4:7)+d/2
   if(loc.k*side>.004)distance+=3
   const pos=track(u,distance*side),q=track(u,(distance-d/2)*side)
   if(!valid(pos.x,pos.z,radius+.6)||plots.some(b=>Math.hypot(b.x-pos.x,b.z-pos.z)<(b.w+w)*.46))continue
   plots.push({x:pos.x,z:pos.z,w})
   let id=shop?shops[(last+1+Math.floor(rand()*7))%8]:pick(towers)
   last=shops.indexOf(id)
   street(q.x,q.z,q.y-.17,-loc.a-side*PI/2,w,h,d,id,true)
  }
 }
 // Second and third blocks fill sightlines without crossing the driveable corridor or bay.
 for(let x=-560;x<920;x+=36)for(let z=-1170;z<530;z+=36){
  if((x>305&&z< -95&&z> -1040)||(x>500&&z<0)||!valid(x,z,34)||rand()>.78)continue
  if(x>-95&&x<65&&z< -30&&z> -223)continue
  const w=18+rand()*13,h=38+rand()*87
  street(x,z,-1,Math.round(rand()*3)*PI/2,w,h,24,pick(towers),false)
 }
 for(let s=0;s<length;s+=9.25){
  const p=track(s)
  if(s>28&&s<104)continue
  for(const e of [-1,1]){
   const q=track(s,e*(p.w+.62)),a=-p.a
   if(s>1640&&s<2850||s>3120&&s<3385){
    const {box}=B(q.x,q.z,a,q.y)
    box(e*1.15,-1.75,0,2.45,1.13,10.4,blue)
    if(s%36<9.25)box(e*.7,-28,0,1.65,27.4,2.7,silver)
   }else{
    const b=B(q.x,q.z,a,q.y)
    // Each rail follows the actual outside edge, even where the plaza narrows quickly.
    const post=u=>{
     const pt=track(u,e*(track(u).w+.62))
     return B(pt.x,pt.z,-pt.a,pt.y)
    }
    for(let n=0;n<3;n++){
     const t=s+(n-1.5)*9.25/3
     const left=post(t),right=post(t+9.25/3)
     left.box(0,0,0,.094,1.22,.104,blue)
     for(let h of [.52,1.15]){
      left.b.quad(left.p(0,h,0),right.p(0,h,0),right.p(0,h+.085,0),left.p(0,h+.085,0),silver)
      left.b.quad(left.p(-.045,h+.085,0),right.p(-.045,h+.085,0),right.p(.045,h+.085,0),left.p(.045,h+.085,0),cream)
     }
    }
    if(rand()<.56&&s>5){
     const xy=track(s,e*(p.w+3.6))
     tree(xy.x,xy.z,p.y,.81+rand()*.52,a)
    }
   }
   if(s%37<9.25&&!(s>3110&&s<3395)){
    const b=B(q.x,q.z,a,q.y)
    b.box(e*.53,.12,0,.163,7.6,.16,ink);b.box(-e*.42,7.52,0,2.1,.114,.36,blue)
    b.box(-e*.95,7.44,0,1.1,.1,.34,0xffede0)
    if(s<1600||s>3430)b.wall(e*1.09,3.6,0,1.02,3.4,pick(signs))
   }
  }
  if(s<1820||s>2610){
   const b=B(p.x,p.z,-p.a,p.y)
   b.box(0,-8.6,0,Math.min(100,45+2*p.w),6,12,0x596378,false)
  }else{
   const b=B(p.x,p.z,-p.a,p.y)
   b.box(0,-1.92,0,p.w*2+1,1.23,11,0x596478)
  }
 }
 for(let s=3127;s<3390;s+=6){
  const q=track(s),b=B(q.x,q.z,-q.a,q.y)
  b.box(0,8.4,0,27,1.1,7,blue)
  for(let e of [-1,1]){
   b.box(e*(q.w+.8),-.4,0,1.16,9.4,7.4,blue)
   b.box(e*(q.w+.14),3.9,0,.21,.18,7.1,sea);b.box(e*5.6,8.24,0,.48,.16,4.01,0xfff2c0)
  }
 }
 for(let s of [375,930,1500,3550]){
  const p=track(s),b=B(p.x,p.z,-p.a,p.y)
  b.box(0,8.5,0,78,2.1,7,blue)
  for(let j=-2;j<=2;j++){
   b.wall(j*15,8.5,3.54,15,2.1,'d-girder')
   b.box(j*15,10.64,0,15,3.3,3,silver);b.wall(j*15,10.68,1.53,14.9,3.24,'d-train-jade')
  }
  for(const e of [-1,1])b.box(e*12.4,-1,0,1.81,9.6,3.44,silver)
 }
 // Follow the bridge profile. Both ends of each sloped stay meet a post.
 for(let s=1960;s<2360;s+=115){
  const p=track(s),b=B(p.x,p.z,-p.a,p.y)
  for(const e of [-1,1]){
   b.box(e*13,-34,0,1.84,61,3.7,cream)
   b.box(e*13,23.95,1.92,1.83,2.34,.23,hot)
   b.box(e*13,26.8,0,.73,.96,.73,hot)
   const cable=j=>{
    const pt=track(s+j*9.58,e*13)
    const h=3.4+21.8*(1-Math.abs(j)/6)**2
    return B(pt.x,pt.z,-pt.a,pt.y+h)
   }
   for(let j=-6;j<6;j++){
    const a=cable(j),k=cable(j+1)
    a.box(0,-3.4-21.8*(1-Math.abs(j)/6)**2,0,.133,3.4+21.8*(1-Math.abs(j)/6)**2,.133,cream)
    for(const t of [-.18,.18])a.b.quad(a.p(t,0,0),k.p(t,0,0),k.p(t,.34,0),a.p(t,.34,0),cream)
    a.b.quad(a.p(-.18,0,0),k.p(-.18,0,0),k.p(.18,0,0),a.p(.18,0,0),silver)
   }
  }
  b.box(0,24,0,26,2.3,3.2,cream)
  b.box(0,24.18,1.63,24.2,.27,.12,blue)
 }
 // Entry lights flank the road instead of blocking the landmark.
 const lights=[]
 for(let e of [-1,1]){
  const b=B(e*9.97,0)
  b.box(0,0,0,1,6,.9,ink);b.box(e*.4,0,.51,.18,6,.06,e>0?hot:sea)
  b.wall(0,1.02,.49,.69,2.7,e>0?'s-play':'s-sound')
  for(let i=0;i<3;i++){
   let o=new T.Mesh(new T.SphereGeometry(.265,12,8),new T.MeshBasicMaterial({color:hot}))
   o.position.set(e*9.94,5.58-i*.67,.48);scene.add(o);lights.push(o)
  }
 }
 finish()
 return {scene,sky,sun,lights}
}
