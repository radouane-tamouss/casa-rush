// Plain pages that search engines can read without running the game, plus the
// sitemap and icon links. build.mjs writes them into the web build.
import {moves} from './parkour.js'
import {skating,parkKeys} from './guide.js'

export const url='https://casarush.vercel.app/'
export const pages=['how-to-play','fr','ar']
export const icons='<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="theme-color" content="#10262a">'

const rows=list=>list.map(([a,b])=>'<tr><td>'+a+'</td><td><kbd>'+b+'</kbd></td></tr>').join('')
// The home page and its two translations point at each other.
const alternates='<link rel="alternate" hreflang="en" href="'+url+'"><link rel="alternate" hreflang="fr" href="'+url+'fr"><link rel="alternate" hreflang="ar" href="'+url+'ar"><link rel="alternate" hreflang="x-default" href="'+url+'">'
export {alternates}

function page({path,lang,dir='ltr',title,description,translated,body}){
 return `<!DOCTYPE html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${url+path}">${translated?alternates:''}
<meta property="og:type" content="website"><meta property="og:site_name" content="Casa Rush">
<meta property="og:url" content="${url+path}"><meta property="og:title" content="${title}">
<meta property="og:description" content="${description}"><meta property="og:image" content="${url}casa-rush.jpg">
<meta name="twitter:card" content="summary_large_image">${icons}
<style>
body{margin:0;background:#10262a;color:#fff8eb;font:17px/1.65 system-ui,sans-serif}
main{max-width:760px;margin:auto;padding:28px 20px 60px}
h1{line-height:1.2;font-size:clamp(28px,6vw,42px)}h2{margin-top:36px;color:#e1ff69}
a{color:#e1ff69}img{width:100%;height:auto;border-radius:14px}
.play{display:inline-block;background:#e1ff69;color:#10262a;font-weight:800;padding:14px 26px;border-radius:10px;text-decoration:none}
table{width:100%;border-collapse:collapse}td{padding:7px 0;border-bottom:1px solid #ffffff22}td+td{text-align:end}
nav{margin-top:40px;font-size:15px}nav a{margin-inline-end:16px}
</style></head><body><main>
${body}
<nav><a href="/">Casa Rush</a><a href="/how-to-play">How to play</a><a href="/fr" hreflang="fr" lang="fr">Français</a><a href="/ar" hreflang="ar" lang="ar">العربية</a></nav>
</main></body></html>`
}
const picture=alt=>`<img src="/casa-rush.jpg" width="1200" height="630" alt="${alt}">`

export function render(path){
 if(path==='how-to-play')return page({path,lang:'en',
  title:'How to Play Casa Rush – Controls, Tricks and Parkour Moves',
  description:'Controls for Casa Rush, the free browser skateboarding game: score run, Rush mode, all skate tricks and parkour moves on keyboard, phone and controller.',
  body:`<h1>How to play Casa Rush</h1>
<p>Casa Rush is a free 3D skateboarding and parkour game set on Casablanca’s waterfront. It runs in your browser, with nothing to install and no account.</p>
<p><a class="play" href="/">Play Casa Rush</a></p>
${picture('Amine grinding a rail on the Casablanca waterfront')}
<h2>The 90-second score run</h2>
<p>You have 90 seconds to chain tricks. Each linked trick raises the multiplier. A small mistake is a stumble that costs the combo. A hard hit puts Amine down, then he gets up and the run continues. Your five best runs are saved in your browser.</p>
<h2>Rush mode</h2>
<p>Link 8 tricks to start Rush mode: 10 seconds of double points with more speed and height. One mistake ends it.</p>
<h2>Basic controls</h2>
<table>${rows([['Start and do a trick','Space'],['Steer','A / D'],['Go faster','Shift'],['Pause and more modes','Escape']])}</table>
<p>On a phone, use the two arrows to steer, the Trick button for tricks and Fast for speed. Standard gamepads work too.</p>
<h2>Skateboard tricks</h2>
<p>Practise any trick from the Moves menu, with a slow-motion preview.</p>
<table>${rows(skating.map(([name,key])=>[name,key]))}</table>
<h2>Parkour moves</h2>
<table>${rows(moves.map((m,i)=>[m.name,parkKeys[i]]))}</table>`})
 if(path==='fr')return page({path,lang:'fr',translated:true,
  title:'Casa Rush – Jeu de skate 3D gratuit en ligne à Casablanca',
  description:'Jouez à Casa Rush, un jeu de skateboard 3D gratuit sur la corniche de Casablanca. Grinds, flips et parkour dans le navigateur, sans téléchargement.',
  body:`<h1>Casa Rush : jeu de skate 3D gratuit en ligne</h1>
<p>Skatez avec Amine sur la corniche de Casablanca. Enchaînez les grinds, les kickflips et les sauts de parkour. Le jeu se lance directement dans le navigateur : rien à télécharger, pas de compte.</p>
<p><a class="play" href="/">Jouer maintenant</a></p>
${picture('Amine en grind sur un rail de la corniche de Casablanca')}
<h2>90 secondes pour marquer un maximum</h2>
<p>Chaque figure enchaînée augmente le multiplicateur. Reliez 8 figures pour lancer le mode Rush : 10 secondes de points doublés. Après une grosse chute, Amine se relève et la partie continue.</p>
<h2>Commandes</h2>
<table>${rows([['Démarrer et faire une figure','Espace'],['Diriger','A / D'],['Accélérer','Maj'],['Pause et autres modes','Échap']])}</table>
<p>Sur téléphone, les boutons à l’écran remplacent le clavier. Les manettes standard fonctionnent aussi. Les menus du jeu sont en anglais.</p>`})
 if(path==='ar')return page({path,lang:'ar',dir:'rtl',translated:true,
  title:'Casa Rush – لعبة سكيت ثلاثية الأبعاد مجانية على الإنترنت في الدار البيضاء',
  description:'العب Casa Rush، لعبة تزلج ثلاثية الأبعاد مجانية على كورنيش الدار البيضاء. حركات وباركور مباشرة في المتصفح دون تحميل.',
  body:`<h1>Casa Rush: لعبة سكيت مجانية على كورنيش الدار البيضاء</h1>
<p>تزلّج مع أمين على كورنيش الدار البيضاء، وانزلق على القضبان، واقلب اللوح، واقفز فوق الحواجز بحركات الباركور. تعمل اللعبة مباشرة في المتصفح دون تحميل ودون حساب.</p>
<p><a class="play" href="/">العب الآن</a></p>
${picture('أمين يتزلج على قضيب في كورنيش الدار البيضاء')}
<h2>90 ثانية لتحقيق أعلى نتيجة</h2>
<p>كل حركة متتالية ترفع مضاعف النقاط. اربط 8 حركات لتشغيل وضع Rush: عشر ثوانٍ من النقاط المضاعفة. بعد السقوط القوي ينهض أمين وتستمر الجولة.</p>
<h2>التحكم</h2>
<table>${rows([['البدء وأداء حركة','Space'],['التوجيه','A / D'],['زيادة السرعة','Shift'],['الإيقاف المؤقت والأوضاع الأخرى','Escape']])}</table>
<p>على الهاتف استخدم أزرار الشاشة، وتعمل أيضاً أذرع التحكم القياسية. قوائم اللعبة باللغة الإنجليزية.</p>`})
 throw Error('Unknown page '+path)
}

export function sitemap(date){
 return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
  ['',...pages].map(p=>'<url><loc>'+url+p+'</loc><lastmod>'+date+'</lastmod></url>').join('')+'</urlset>'
}
