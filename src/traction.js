import * as T from 'three'
import {track} from './track.js'

// Both rear tyres write to one ring of strips. An interrupted slide cannot
// leave a long diagonal joining two different parts of the course.
export class TyreMarks {
 constructor(scene){
  const g=new T.BufferGeometry()
  this.pos=new T.BufferAttribute(new Float32Array(384*4*3),3).setUsage(T.DynamicDrawUsage)
  const indices=[]
  for(let j=0;j<this.pos.count;j+=4)indices.push(j,j+1,j+2,j+2,j+1,j+3)
  g.setAttribute('position',this.pos)
  g.setIndex(indices)
  this.mesh=new T.Mesh(g,new T.MeshBasicMaterial({color:0x060515,side:T.DoubleSide,transparent:true,opacity:.67,depthWrite:false}))
  this.mesh.frustumCulled=false
  scene.add(this.mesh)
  this.clear()
 }
 clear(){this.cursor=0;this.count=0;this.last=null;this.mesh.geometry.setDrawRange(0,0)}
 update(b){
  if(b.air||b.impact>0||Math.abs(b.drift)<.2){this.last=null;return}
  if(this.last&&Math.abs(b.s-this.last.s)<.42)return
  const pair=[]
  for(const side of [-1,1]){
   const x=side*(b.car.W/2-.16),z=b.car.L*.304
   for(const shift of [-.108,.108]){
    const t=track(b.s-z*Math.cos(b.slip)+(x+shift)*Math.sin(b.slip),
     b.d-z*Math.sin(b.slip)+(x+shift)*Math.cos(b.slip))
    pair.push([t.x,t.y+.042,t.z])
   }
  }
  if(this.last&&Math.abs(b.s-this.last.s)<10){
   for(let i of [0,2]){
    for(const point of [this.last.pair[i],this.last.pair[i+1],pair[i],pair[i+1]]){
     this.pos.setXYZ(this.cursor,...point)
     this.cursor=(this.cursor+1)%this.pos.count
    }
   }
   this.pos.needsUpdate=true
   this.count=Math.min(this.count+12,this.pos.count*1.5)
   this.mesh.geometry.setDrawRange(0,this.count)
  }
  this.last={s:b.s,pair}
 }
}

// Inky brush strokes, anchored beside the rear wheels. The attack and release
// envelopes use simulation time, independent of the renderer frame rate.
export function boostBrush(){
 const group=new T.Group()
 for(const sign of [-1,1]){
  const layer=(points,color,z)=>{
   const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x*sign,y)))
   const m=new T.Mesh(new T.ShapeGeometry(path),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false}))
   m.position.set(sign*.86,.38,1.89+z)
   m.rotation.y=-sign*.41;m.renderOrder=3+z*100;group.add(m)
  }
  layer([[0,0],[.53,.55],[1.02,.59],[.82,.51],[1.37,.48],[.51,.24],[.72,.12],[.13,.04]],0x0a1026,0)
  layer([[.06,.06],[.59,.52],[.91,.55],[.7,.46],[1.17,.45],[.49,.29]],0x1befff,.01)
  layer([[.05,.045],[.46,.25],[.65,.15],[.32,.1]],0xff1a76,.02)
  layer([[.49,.02],[.97,.18],[.74,.05]],0xffea31,.03)
  layer([[.27,.45],[.78,.77],[.65,.63]],0xffffff,.04)
 }
 group.visible=false
 return group
}
