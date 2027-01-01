import * as T from 'three'
import tiles from './tiles.json' with { type: 'json' }
// Small static mesh builder. Cells are frustum-culled independently.
const colors=new Map()
function rgb(hex){
 if(!colors.has(hex))colors.set(hex,new T.Color(hex))
 return colors.get(hex)
}
export class Batch{
 constructor(){
  this.pos=[];this.uv=[];this.color=[];this.idx=[]
 }
 quad(a,b,c,d,base=0xffffff,id=null,shade=1,repeat=null){
  const k=this.pos.length/3,t=rgb(base)
  for(const v of [a,b,c,d]){
   this.pos.push(...v);this.color.push(t.r*shade,t.g*shade,t.b*shade)
  }
  const [u,y,w,h]=repeat??(id?tiles[id]:[0,0,1,1])
  this.uv.push(u,1-y-h,u+w,1-y-h,u+w,1-y,u,1-y)
  this.idx.push(k,k+1,k+2,k,k+2,k+3)
 }
 mesh(mat){
  const g=new T.BufferGeometry()
  for(const [n,a,k] of [['position',this.pos,3],['color',this.color,3],['uv',this.uv,2]])g.setAttribute(n,new T.Float32BufferAttribute(a,k))
  g.setIndex(this.idx);g.computeVertexNormals();g.computeBoundingSphere()
  const m=new T.Mesh(g,mat);m.receiveShadow=true;return m
 }
}
export function blockTools(group,atlas){
 const M=(map=null)=>new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:map? .46:0})
 const solid=M(),tex=M(atlas),cells=new Map()
 function builder(x,z,a=0,y=0){
  const key=Math.floor(x/90)+':'+Math.floor(z/90)
  if(!cells.has(key))cells.set(key,[new Batch(),new Batch()])
  const [b,t]=cells.get(key),co=Math.cos(a),sn=Math.sin(a)
  const p=(i,j,k)=>[x+co*i+sn*k,y+j,z+co*k-sn*i]
  function wall(i,j,k,w,h,id,mult=1){
   t.quad(p(i-w/2,j,k),p(i+w/2,j,k),p(i+w/2,j+h,k),p(i-w/2,j+h,k),0xffffff,id,mult)
  }
  function box(i,j,k,w,h,d,color,top=true){
   let l=i-w/2,r=i+w/2,u=j+h,f=k+d/2,g=k-d/2
   let v=[p(l,j,f),p(r,j,f),p(r,u,f),p(l,u,f),p(l,j,g),p(r,j,g),p(r,u,g),p(l,u,g)]
   const facet=(a,e,c,d,f)=>b.quad(v[a],v[e],v[c],v[d],color,null,f)
   facet(0,1,2,3,.85);facet(5,4,7,6,.74);facet(1,5,6,2,.55);facet(4,0,3,7,.78)
   if(top){facet(3,2,6,7,1.1);facet(4,5,1,0,.46)}
  }
  return {b,t,p,wall,box}
 }
 function finish(){
  for(const [b,t] of cells.values())for(const [g,m] of [[b,solid],[t,tex]])if(g.idx.length){
   const mesh=g.mesh(m);mesh.castShadow=true;group.add(mesh)
  }
  cells.clear()
 }
 return {builder,finish}
}
