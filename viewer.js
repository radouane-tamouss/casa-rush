const $=s=>document.getElementById(s)
export function createPreview(open,close){
 let playing=false,cursor=0,speed=1,active=false
 let demo=null
 const at=i=>demo[i]
 const length=()=>demo.length
 const timeline=$('scrub')
 function pause(flag){
   playing=!flag
   $('transport').textContent=playing?'Pause':'Play'
 }
 function exit(){
   if(!active)return
   active=false;$('viewerBar').hidden=true
   const preview=!!demo;demo=null;close(preview)
 }
 function enter(clip,name){
   if(active)return exit()
   if(!clip?.length)return
   demo=clip
   $('clipTitle').textContent=name
   document.querySelector(clip?'[data-speed=".5"]':'[data-speed="1"]').click()
   active=true;cursor=0;timeline.max=length()-1;pause(false)
   $('viewerBar').hidden=false;open()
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
 $('leave').onclick=exit
 for(const b of document.querySelectorAll('[data-speed]'))b.onclick=()=>{
  speed=Number(b.dataset.speed)
  for(const a of document.querySelectorAll('[data-speed]'))a.classList.toggle('active',a===b)
 }
 function key(code){
  if(code==='Escape')exit()
  if(code==='Space')toggle()
  if(code==='ArrowLeft')advance(-1)
  if(code==='ArrowRight')advance(1)
 }
 return {enter,exit,render,key,get active(){return active}}
}
