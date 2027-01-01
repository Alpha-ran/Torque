import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Vector3,Ray} from 'three'
import {buildCity} from '../src/city.js'
import {track,length} from '../src/track.js'

// Build the shipped geometry, including Blender landmarks, without a GPU.
// Only the decorative canvas sky needs DOM methods.
async function geometry(){
 const file=fs.readFileSync(new URL('../public/art/crossing.glb',import.meta.url))
 const {scene:buildings}=await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer,'')
 const ctx={createLinearGradient:()=>({addColorStop(){}}),fillRect(){},beginPath(){},ellipse(){},fill(){}}
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 try {return buildCity({buildings,walk:null,atlas:null,road:null})}finally{delete globalThis.document}
}

test('check the whole racing corridor against actual scenery and landmark meshes',async()=>{
 const {scene,sky}=await geometry()
 scene.updateMatrixWorld(true)
 const grid=new Map(),cell=n=>Math.floor(n/12)
 scene.traverse(o=>{
  if(!o.isMesh||o===sky||o.geometry.type==='PlaneGeometry')return
  const g=o.geometry,points=g.attributes.position
  const vertex=i=>new Vector3().fromBufferAttribute(points,g.index?g.index.getX(i):i).applyMatrix4(o.matrixWorld)
  for(let i=0;i<(g.index?.count||points.count);i+=3){
   const a=vertex(i),b=vertex(i+1),c=vertex(i+2)
   const bottom=Math.min(a.y,b.y,c.y),top=Math.max(a.y,b.y,c.y)
   if(top<.06||bottom>31)continue
   const x=cell(Math.min(a.x,b.x,c.x)),z=cell(Math.min(a.z,b.z,c.z))
   const X=cell(Math.max(a.x,b.x,c.x)),Z=cell(Math.max(a.z,b.z,c.z))
   const face={a,b,c,bottom,top,name:o.name||o.parent.name||o.id}
   for(let u=x;u<=X;u++)for(let v=z;v<=Z;v++){
    const k=u*1000+v
    if(!grid.has(k))grid.set(k,[])
    grid.get(k).push(face)
   }
  }
 })
 const hit=new Vector3(),ray=new Ray(),issues=new Map()
 function probe(a,b,h){
  ray.origin.set(a.x,a.y+h,a.z)
  ray.direction.set(b.x-a.x,0,b.z-a.z)
  const len=ray.direction.length();ray.direction.normalize()
  const y=ray.origin.y
  for(let j=0;j<=Math.ceil(len/4);j++){
   const d=Math.min(j*4,len)
   const k=cell(a.x+ray.direction.x*d)*1000+cell(a.z+ray.direction.z*d)
   for(const t of grid.get(k)||[]){
    if(y<t.bottom||y>t.top)continue
    if(ray.intersectTriangle(t.a,t.b,t.c,false,hit)&&hit.distanceTo(ray.origin)<len){
     const id=t.name+' / '+Math.floor(a.s/10)*10+'m'
     issues.set(id,[a.s,h,+hit.x.toFixed(2),+hit.z.toFixed(2)].map(n=>+n.toFixed(2)))
     return
    }
   }
  }
 }
 for(let s=0;s<length;s++){
  const w=track(s).w-.26
  for(const h of [.09,.55,1.35,2.25,3.4])probe(track(s,-w),track(s,w),h)
 }
 assert.deepEqual([...issues].slice(0,25),[])
})
