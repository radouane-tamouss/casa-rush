import {banks,bars,spots,pods} from './plaza.js'
import {hurdles} from './crossover.js'

const goals=[
 ['Air','Land a backflip','Backflip'],['Bowls','Land an Indy grab','Indy grab'],['Bowls','Land a 360','360°'],
 ['Rails','Land a boardslide','Boardslide'],['Air','Land a heelflip','Heelflip'],['Rails','Grind a rail','50–50'],
 ['Vaults','Clear all 3 barriers','Switch Run complete'],['Bowls','Land a kickflip','Kickflip'],['Air','Land a tre flip','Tre flip'],
 ['Rails','Land a boardslide','Boardslide'],['Air','Land a frontflip','Frontflip'],['Vaults','Land a lazy vault','Lazy vault'],
 ['Bowls','Land a 180','180°'],['Air','Land a double kickflip','Double kickflip'],['Rails','Grind a rail','50–50'],
 ['Air','Land a backflip','Backflip'],['Vaults','Land a Kong vault','Kong vault'],['Bowls','Land an Indy grab','Indy grab'],
 ['Rails','Land a boardslide','Boardslide']
]
const $=id=>document.getElementById(id)
const number=i=>String(i+1).padStart(2,'0')
const stars=bits=>[1,2,4].map(b=>bits&b?'★':'☆').join('')
export function atlas(p,begin,pause,resume,ring){
 const map=$('cityMap'),pins=$('pins'),list=$('destinations'),key='casa-spot-stars-1'
 let active=0,filter='All',returnMenu=false,types=new Set(),current=0
 const scores=spots.map(()=>({bits:0,best:0}))
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  scores.forEach((v,i)=>{v.bits=(saved[i].bits|0)&7;v.best=Math.max(0,saved[i].best|0)})
 }catch{}
 const goal=()=>{
   const i=p.spot
   if(!p.free||!goals[i])return
   const task=current&1?current&2?current&4?'Line complete':'Score 2,000':'3 tricks · '+types.size+'/3':goals[i][1]
   $('target').textContent=stars(scores[i].bits)+'  '+task
 }
 function reset(){
   types.clear();current=0
   $('target').hidden=!p.free
   goal()
 }
 function trick(label){
   if(!p.free||!goals[p.spot])return
   const i=p.spot,score=scores[i],old=score.bits
   types.add(label.split(' · ')[0])
   if(label.includes(goals[i][2]))current|=1
   if(types.size>=3)current|=2
   if(p.score>=2000)current|=4
   score.bits|=current
   if(old!==score.bits||p.score>score.best){
     score.best=Math.max(score.best,p.score)
     try{localStorage.setItem(key,JSON.stringify(scores))}catch{}
   }
   goal()
   if(score.bits!==old){ring();return score.bits===7?'★★★  Spot mastered':'★  New star'}
 }
 // Project game coordinates directly. The ocean is to the right.
 const X=z=>44-z,Y=x=>70+x
 let features='<rect width="416" height="140" rx="6" fill="#183e44"/>'
 for(let i=0;i<4;i++)features+='<rect x="'+(i*104+1)+'" y="1" width="102" height="138" rx="4" fill="'+['#205158','#215c60','#234c56','#215861'][i]+'"/>'
 for(const b of banks){
   const props=' fill="'+(b.h<0?'#0e3245':'#479291')+'" stroke="#93cebe" stroke-width=".65"'
   features+='<g transform="translate('+X(b.z)+' '+Y(b.x)+') rotate('+b.a*180/Math.PI+')">'+(b.kind===1?'<ellipse rx="'+b.w+'" ry="'+b.l+'"'+props+'/>':'<rect x="'+(-b.w)+'" y="'+(-b.l)+'" width="'+2*b.w+'" height="'+2*b.l+'" rx="1.5"'+props+'/>')+'</g>'
 }
 for(const b of bars)features+='<path d="M'+X(b.z)+' '+Y(b.x)+'L'+X(b.Z)+' '+Y(b.X)+'" stroke="#ffaf58" stroke-width="1.6"/>'
 for(const [x,z] of pods)features+='<circle cx="'+X(z)+'" cy="'+Y(x)+'" r="1.9" fill="#9ac781"/>'
 for(const [x,z] of hurdles)features+='<rect x="'+(X(z)-3)+'" y="'+(Y(x)-1)+'" width="6" height="2" fill="#ff6948"/>'
 $('plan').innerHTML=features
 function select(i){
   active=i
   const [name]=spots[i],{bits,best}=scores[i]
   $('selectedSpot').textContent=name
   $('selectedBest').textContent=stars(bits)+'   /   Best '+best.toLocaleString()
   $('tasks').replaceChildren()
   ;[goals[i][1],'Land 3 different tricks','Score 2,000 points'].forEach((task,n)=>{
     const el=document.createElement('div')
     el.textContent=(bits&(1<<n)?'★  ':'☆  ')+task
     $('tasks').append(el)
   })
   for(const el of map.querySelectorAll('[data-spot]'))el.classList.toggle('active',+el.dataset.spot===i)
 }
 function show(category,preferred){
   filter=category
   pins.replaceChildren();list.replaceChildren()
   const matches=[]
   spots.forEach(([name,x,z],i)=>{
     if(category!=='All'&&category!==goals[i][0])return
     matches.push(i)
     for(const dest of [pins,list]){
       const b=document.createElement('button')
       b.dataset.spot=i;b.title=name
       b.textContent=dest===pins?number(i):number(i)+'   '+name
       b.setAttribute('aria-label',(dest===pins?'Pin ':'Select ')+name)
       if(dest===pins){b.style.left=100*X(z)/416+'%';b.style.top=100*Y(x)/140+'%'}
       b.onclick=()=>select(i);dest.append(b)
     }
   })
   for(const b of $('filters').children)b.classList.toggle('active',b.textContent===category)
   select(matches.includes(preferred)?preferred:matches[0])
 }
 for(const category of ['All','Air','Rails','Bowls','Vaults']){
   const b=document.createElement('button');b.textContent=category;b.onclick=()=>show(category,active)
   $('filters').append(b)
 }
 function close(){
   map.hidden=true
   if(returnMenu)$('menu').hidden=false
   else resume()
 }
 function open(){
   if(!map.hidden)return close()
   returnMenu=!$('menu').hidden
   if(!returnMenu)pause()
   $('menu').hidden=true;map.hidden=false
   $('here').hidden=!p.free
   $('here').style.left=100*X(p.z)/416+'%';$('here').style.top=100*Y(p.x)/140+'%'
   $('totalStars').textContent=scores.reduce((n,s)=>n+stars(s.bits).split('★').length-1,0)+' / '+3*spots.length+' stars'
   show('All',p.free?p.spot:0)
   $('travel').focus({preventScroll:true})
 }
 $('travel').onclick=()=>{map.hidden=true;begin(3,false,active)}
 $('mapClose').onclick=close
 $('mapButton').onclick=$('mapMenu').onclick=open
 return {open,close,reset,trick,get visible(){return !map.hidden}}
}
