// A compact vector instrument cluster stays legible at the lowest render scale.
export function cockpit(){
 const dial=Array.from({length:33},(_,i)=>{
  const color=i<25?'#19ecff':i<30?'#fff24d':'#ff1982'
  return '<rect x="'+(214+i*11)+'" y="'+(84-i*.45)+'" width="8" height="'+(9+i*.45)+'" fill="'+color+'"/>'
 }).join('')
 return `<div class="cabin"><div class="brow"></div>
 <svg class="instruments" viewBox="0 0 800 320" aria-hidden="true">
 <defs>
  <linearGradient id="vinyl" x2="0" y2="1"><stop stop-color="#435579"/><stop offset=".2" stop-color="#22273d"/><stop offset=".95" stop-color="#080912"/></linearGradient>
  <linearGradient id="leather" x2="0" y2="1"><stop stop-color="#4e5771"/><stop offset=".26" stop-color="#121426"/><stop offset="1" stop-color="#030616"/></linearGradient>
  <clipPath id="revs"><rect id="rpm" x="210" y="60" width="30" height="42"/></clipPath>
 </defs>
 <path d="M0 230L112 63Q123 47 151 45L238 43H562L649 45Q677 47 688 63L800 230V320H0Z" fill="url(#vinyl)" stroke="#0b1121" stroke-width="7"/>
 <path d="M128 224L181 64H619L672 224Z" stroke="#545c74" stroke-width="4" fill="#040517"/>
 <g transform="skewX(-10) translate(16)">
  <rect x="210" y="95" width="364" height="3" fill="#536692"/>
  <g clip-path="url(#revs)">${dial}</g>
 </g>
 <text x="387" y="178" font-size="89" fill="#fff" text-anchor="middle" id="dash-speed">0</text>
 <text x="484" y="170" font-size="24" fill="#11e4fe">KM/H</text>
 <text x="246" y="168" font-size="54" fill="#fff031" id="gear">N</text>
 <path d="M0 252L118 186L227 207H573L682 186L800 252V320H0Z" fill="#131529" stroke="#090c1a" stroke-width="10"/>
 <path d="M18 255L123 201L219 219H581L677 201L782 255" stroke="var(--paint)" stroke-width="7" fill="none"/>
 <g id="wheel">
  <circle cx="400" cy="348" r="306" fill="none" stroke="#050615" stroke-width="56"/>
  <circle cx="400" cy="348" r="306" fill="none" stroke="url(#leather)" stroke-width="46"/>
  <circle cx="400" cy="348" r="294" fill="none" stroke="#91acba" stroke-dasharray="4 8" stroke-width="1.8"/>
  <path d="M386 19H414V65H386Z" fill="#ffcf18"/>
  <path d="M100 267L259 275L370 347L254 362L99 327ZM700 267L541 275L430 347L546 362L701 327Z" fill="#222737" stroke="#090b18" stroke-width="12"/>
 </g></svg></div>`
}
export function updateCockpit(b){
 const el=id=>document.getElementById(id)
 el('wheel').setAttribute('transform','rotate('+(b.steer*79-b.drift*20)+' 400 348)')
 el('dash-speed').textContent=Math.round(Math.abs(b.v)*3.6)
 const v=Math.abs(b.v)
 el('gear').textContent=b.v<-.1?'R':v<.12?'N':Math.min(6,1+Math.floor(v/15))
 el('rpm').setAttribute('width',Math.min(370,36+Math.min(1,v/13)*78+Math.min(1,v/88)*63+(v%15)*13+(b.boost?36:0)))
}
