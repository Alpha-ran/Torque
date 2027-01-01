import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { cars } from './race.js'
export const url=path=>window.gameFiles?.[path]??'./'+path
export const tex=async path=>{
 const img=await new T.TextureLoader().loadAsync(url('art/'+path+'.webp'))
 img.colorSpace=T.SRGBColorSpace;img.anisotropy=4;return img
}
export function canvasTexture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;return m
}
export function billboard(map,w,h,opacity=1){
 return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false}))
}
const loader=new GLTFLoader()
export async function assets(){
 const images=['tokyo','road','walk',...cars.map(c=>c.id)]
 const [textures,models]=await Promise.all([Promise.all(images.map(tex)),Promise.all(['art/crossing',...cars.map(c=>'cars/'+c.id)].map(async path=>(await loader.loadAsync(url(path+'.glb'))).scene))])
 const [atlas,road,walk,...paints]=textures
 for(const t of [road,walk])t.wrapS=t.wrapT=T.RepeatWrapping
 const buildings=models.shift(),wall=atlas.clone()
 wall.flipY=false;wall.needsUpdate=true
 buildings.traverse(o=>{if(o.isMesh){
  o.castShadow=true;o.receiveShadow=true
  const m=o.material
  if(m.name==='Atlas'){o.material=new T.MeshBasicMaterial({map:wall,alphaTest:.48,side:T.DoubleSide})}
  else{m.side=T.DoubleSide;m.metalness=0}
 }})
 const stamp=canvasTexture(256,128,(ctx,w,h)=>{
  const g=ctx.createRadialGradient(128,64,1,128,64,64)
  g.addColorStop(0,'#030514ff');g.addColorStop(.55,'#040616e0');g.addColorStop(1,'#07091800')
  ctx.scale(2,1);ctx.translate(-64,0);ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
 })
 const plate=canvasTexture(256,72,c=>{
  c.fillStyle='#f5f3ff';c.fillRect(0,0,256,72);c.fillStyle='#141526';c.textAlign='center';c.font='italic 900 58px Arial';c.fillText('RUSH',128,58)
 })
 // A single sky/ground reflection studio is shared by the three enamel finishes.
 const env=canvasTexture(512,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h)
  for(const [t,v] of [[0,'#618bdd'],[.25,'#a2d8fa'],[.38,'#fff'],[.4,'#c2e6fc'],[.5,'#283752'],[.53,'#12233d'],[.72,'#324061'],[1,'#1b2338']])g.addColorStop(t,v)
  c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fff'
  for(let i of [15,135,296,412])c.fillRect(i,42,53,72)
 })
 env.mapping=T.EquirectangularReflectionMapping
 models.forEach((root,i)=>{
  paints[i].flipY=false
  root.traverse(o=>{
   if(!o.isMesh)return
   o.castShadow=true
   const m=o.material
   m.side=T.DoubleSide
   if(m.name==='Livery'){m.map=paints[i];m.color.set(0xffffff)}
   if(m.name==='Glass'){m.color.set(0x173055);m.metalness=.67}
   if(['LED','Tail'].includes(m.name))m.emissive.copy(m.color).multiplyScalar(1.7)
   if(m.name==='Tyre')m.roughness=.89
  })
  const tag=billboard(plate,.426,.115);tag.position.set(0,.433,cars[i].L/2+.047);root.add(tag)
 })
 return {road,walk,atlas,buildings,models,env,stamp}
}
export function vehicle(a,i){
 const car=new T.Group(),body=a.models[i].clone(),chassis=body.getObjectByName('Chassis')
 car.add(body)
 const wheels=['FL','FR','BL','BR'].map(k=>body.getObjectByName('Wheel'+k))
 const brakes=[]
 chassis.traverse(o=>{
  if(o.material?.name==='Tail'){
   o.material=o.material.clone()
   brakes.push(o.material)
  }
 })
 const shadow=billboard(a.stamp,cars[i].L*1.7,cars[i].W*1.85,.94)
 shadow.rotation.order='YXZ';shadow.rotation.set(-Math.PI/2,Math.PI/2,0);shadow.position.y=.032;car.add(shadow)
 const flames=[]
 for(const x of [[-.58,.58],[-.65,.65],[-.1,.1]][i]){
  const g=new T.Group()
  for(const [r,h,color] of [[.116,1.2,0xff1675],[.085,.72,0x29edff],[.053,.46,0xffffe3]]){
   const jet=new T.Mesh(new T.ConeGeometry(r,h,9),new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
   jet.rotation.x=Math.PI/2;jet.position.z=h/2;g.add(jet)
  }
  g.position.set(x,.24,cars[i].L/2+.09);g.visible=false;car.add(g);flames.push(g)
 }
 const trim=[]
 for(const wheel of wheels)wheel.traverse(o=>{
  if(o.isMesh&&!['Tyre','Rim'].includes(o.material.name))trim.push(o)
 })
 return {car,body,wheels,chassis,flames,shadow,brakes,trim}
}
