import {Vector3,CatmullRomCurve3} from 'three'

export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export const wrap=(n,m)=>(n%m+m)%m
export const angle=a=>wrap(a+Math.PI,Math.PI*2)-Math.PI
export const ease=(lo,hi,x)=>{const a=clamp((x-lo)/(hi-lo),0,1);return a*a*(3-2*a)}

// Tokyo in race order. Forward is local -Z, positive lane offsets go to the right.
const knots=[
[0,0],[0,-34],[-4,-63],[-28,-95],[-90,-134],[-135,-165],[-166,-210],
[-181,-304],[-210,-370],[-299,-434],[-322,-500],[-270,-597],[-286,-670],
[-348,-745],[-341,-827],[-230,-896],[-130,-893],[-22,-837],[99,-846],
[203,-934],[304,-950],[398,-900],[441,-775],[460,-539],[505,-435],
[642,-358],[701,-285],[696,-150],[649,-59],[491,-38],[419,31],
[400,169],[344,262],[217,294],[50,287],[-8,233],[0,108],[0,46]
]
const curve=new CatmullRomCurve3(knots.map(([x,z])=>new Vector3(x,0,z)),true)
curve.arcLengthDivisions=12000
export const length=curve.getLength()
const N=Math.ceil(length/1.2)
const samples=curve.getSpacedPoints(N)
const hill=(a,b,c,d,s)=>ease(a,b,s)*(1-ease(c,d,s))
const height=s=>7*hill(130,341,455,620,s)+13*hill(740,1060,1260,1560,s)+
  23*hill(1650,1910,2500,2820,s)+5.1*hill(2096,2160,2210,2290,s)+6*hill(3000,3120,3230,3420,s)
const width=s=>9.4+6.2*hill(29,62,77,122,s)+1.8*hill(1670,1900,2460,2690,s)-1.1*hill(459,580,1010,1140,s)
export const course=samples.slice(0,N).map(({x,z},i)=>{
 const s=i*length/N,prev=samples[wrap(i-1,N)],next=samples[(i+1)%N]
 return {s,x,z,y:height(s),a:Math.atan2(next.x-prev.x,prev.z-next.z),w:width(s)}
})
course.forEach((p,i)=>{
 const prev=course[wrap(i-4,N)],next=course[(i+4)%N]
 p.k=angle(next.a-prev.a)*N/(8*length)
 p.grade=(next.y-prev.y)*N/(8*length)
})
export function track(s,d=0){
 const u=wrap(s,length)*N/length, i=Math.floor(u)%N, t=u-Math.floor(u), p=course[i],q=course[(i+1)%N]
 const a=p.a+angle(q.a-p.a)*t,rx=Math.cos(a),rz=Math.sin(a)
 return {s:wrap(s,length),x:p.x+t*(q.x-p.x)+d*rx,y:p.y+t*(q.y-p.y),z:p.z+t*(q.z-p.z)+d*rz,
 a,rx,rz,w:p.w+t*(q.w-p.w),k:p.k+t*(q.k-p.k),grade:p.grade+t*(q.grade-p.grade)}
}
export function district(s){
 s=wrap(s,length)
 return s<115||s>length-180?'SHIBUYA CROSSING':s<470?'DOGENZAKA':s<1090?'SHINJUKU S-CURVES':
 s<1670?'METRO LOOP':s<2610?'WANGAN EXPRESS':s<3040?'PORTSIDE':s<length-490?'AZURE TUNNEL':'SAKURA AVENUE'
}
