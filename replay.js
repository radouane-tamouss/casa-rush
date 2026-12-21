// State replay, sampled at 60 Hz. Never advances the simulation or re-awards points.
const $=s=>document.getElementById(s)
export function createReplay(open,close){
 const size=60*120,frames=new Array(size)
 let total=0,playing=false,cursor=0,speed=1,active=false
 let demo=null
 const at=i=>demo?demo[i]:frames[(total-length()+i)%size]
 const length=()=>demo?demo.length:Math.min(total,size)
 const timeline=$('scrub')
 function record(p,t){
   const sample={...p,time:t}
   for(const k of ['prep','jump','wall','action','practice'])if(p[k])sample[k]={...p[k]}
   frames[total%size]=sample;total++
 }
 function pause(flag){
   playing=!flag
   $('transport').textContent=playing?'Pause':'Play'
 }
 function exit(){
   if(!active)return
   active=false;$('replayBar').hidden=true
   const preview=!!demo;demo=null;close(preview)
 }
 function enter(clip=null,name='Run replay'){
   if(active)return exit()
   if(!clip&&total<6)return
   demo=clip
   $('clipTitle').textContent=name
   document.querySelector(clip?'[data-speed=".5"]':'[data-speed="1"]').click()
   active=true;cursor=0;timeline.max=length()-1;pause(false)
   $('replayBar').hidden=false;open()
 }
 function advance(dir){
  pause(true);cursor=Math.min(length()-1,Math.max(0,Math.round(cursor)+dir))
 }
 function toggle(){if(cursor>=length()-1)cursor=0;pause(playing)}
 function render(dt){
   if(playing)cursor+=dt*speed*60
   if(cursor>=length()-1){cursor=length()-1;pause(true)}
   const i=Math.round(cursor)
   timeline.value=i
   $('elapsed').textContent=(i/60).toFixed(2)+' / '+((length()-1)/60).toFixed(2)+' s'
   return at(i)
 }
 timeline.oninput=()=>{pause(true);cursor=Number(timeline.value)}
 $('transport').onclick=toggle
 $('stepBack').onclick=()=>advance(-1);$('stepNext').onclick=()=>advance(1)
 $('leave').onclick=exit;$('review').onclick=$('watch').onclick=()=>enter()
 for(const b of document.querySelectorAll('[data-speed]'))b.onclick=()=>{
  speed=Number(b.dataset.speed)
  for(const a of document.querySelectorAll('[data-speed]'))a.classList.toggle('active',a===b)
 }
 function key(code){
  if(code==='Escape'||code==='Digit9')exit()
  if(code==='Space')toggle()
  if(code==='ArrowLeft')advance(-1)
  if(code==='ArrowRight')advance(1)
 }
 return {record,enter,exit,render,key,clear(){total=0},get active(){return active},get ready(){return total>=6}}
}
