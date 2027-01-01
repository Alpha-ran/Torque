// Inline the local production assets so the game can run from file://.
import fs from 'node:fs'
import path from 'node:path'
const html=fs.readFileSync('dist/index.html','utf8')
const read=f=>fs.readFileSync(path.join('dist',f),'utf8')
const types={webp:'image/webp',ttf:'font/ttf',glb:'model/gltf-binary',mp3:'audio/mpeg'}
const files={}
for(const f of fs.readdirSync('dist',{recursive:true})){
 const mime=types[f.split('.').pop()]
 if(mime)files[f.replaceAll('\\','/')]='data:'+mime+';base64,'+fs.readFileSync(path.join('dist',f)).toString('base64')
}
const notices=read('THREE-LICENSE.txt')+'\n'+read('art/OFL.txt')
const result=html.replace('</body>',()=>'<script type="text/plain" id="licenses">'+notices+'</script></body>')
 .replace(/<link[^>]+href="([^"]+\.css)"[^>]*>/g,(_,src)=>'<style>'+read(src)+'</style>')
 .replace(/<script[^>]+src="([^"]+\.js)"[^>]*><\/script>/,(_,src)=>'<script type="module">window.gameFiles='+JSON.stringify(files)+';\n'+read(src).replaceAll('</script','<\\/script')+'</script>')
fs.mkdirSync('artifacts',{recursive:true})
fs.writeFileSync('artifacts/REBEL-RUSH.html',result)
