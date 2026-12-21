import {buildSync} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {url,pages,render,sitemap,icons,alternates} from './seo.mjs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=n=>readFileSync(n,'utf8')
const encode=(file,zip=false)=>{
 const data=readFileSync('assets/'+file)
 return (zip?gzipSync(data,{level:7}):data).toString('base64')
}
const js=buildSync({entryPoints:['game.js'],bundle:true,minify:true,write:false,target:'es2022',legalComments:'none'}).outputFiles[0].text
const files=['roll.pcm','pop.pcm','land.pcm','coast.glb','Amine.glb','Zellige.glb','pose.json','horizon.webp','concrete_floor_02_diff_1k.jpg','concrete_floor_02_nor_gl_1k.jpg','white_plaster_rough_01_diff_1k.jpg']
const assets=files.map(n=>'<script type="application/octet-stream" id="'+n+'">'+encode(n,n.endsWith('glb')||n.endsWith('json'))+'</script>').join('\n')
let html=read('index.html').replace(/@(\w+)@/g,(_,family)=>'data:font/woff2;base64,'+encode(family+'.woff2')).replace('<!--DATA-->',()=>assets).replace('/*MAIN*/',()=>js.replace(/<\/script/gi,'<\\/script'))
const license=read('NOTICES.txt')+'\n'+read(fileURLToPath(new URL('./LICENSE-three.txt',import.meta.url)))
html=html.replace('<!--NOTICES-->',()=>'<script type="text/plain">'+license+'\nRig based on MakeHuman MPFB2, CC0. Concrete Floor 02 and White Plaster Rough 01 by Rob Tuytel via Poly Haven, CC0.</script>')
writeFileSync(process.argv[2]||'Casa-Rush.html',html)
console.log('Built', (html.length/1048576).toFixed(1),'MiB')
if(process.argv[3]){
 const emit=(name,data)=>writeFileSync(process.argv[3]+'/'+name,data)
 const page=html.replace(/<script type="application\/octet-stream" id="([^"]+)">([^<]+)<\/script>/g,(_,name,b64)=>{
  const data=Buffer.from(b64,'base64')
  if(name.endsWith('.pcm'))return _
  emit(name+(/\.(glb|json)$/.test(name)?'.bin':''),data)
  return ''
 })
 emit('game.js',js)
 const start=page.lastIndexOf('<script>'),end=page.indexOf('</script>',start)
 if(start<0||end<0)throw Error('Missing game bundle')
 // Search tags belong to the hosted copy, not the offline file.
 emit('index.html',(page.slice(0,start)+'<script defer src="game.js"></script>'+page.slice(end+9)).replace('<style>',()=>alternates+icons+'\n<style>'))
 for(const name of pages)emit(name+'.html',render(name))
 for(const name of ['casa-rush.jpg','favicon.svg','favicon.ico','apple-touch-icon.png'])emit(name,readFileSync('assets/'+name))
 emit('robots.txt','User-agent: *\nAllow: /\nSitemap: '+url+'sitemap.xml\n')
 emit('sitemap.xml',sitemap(new Date().toISOString().slice(0,10)))
 emit('vercel.json',JSON.stringify({cleanUrls:true,redirects:[{source:'/index.html',destination:'/',permanent:true}]}))
}
