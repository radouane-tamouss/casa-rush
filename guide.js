import {moves} from './parkour.js'
export const skating=[
 ['Ollie','Space','Space',0],['Nollie','N','KeyN',0],['Kickflip','J','KeyJ',0],['Heelflip','K','KeyK',0],
 ['Pop shove-it','L','KeyL',0],['Tre flip','U','KeyU',0],['Manual','Hold Z','KeyZ',0],['Grind','Hold G','KeyG',23.9],
 ['Boardslide','Hold Y','KeyY',23.9],['Powerslide','S at speed','KeyS',0],['Wallride','P at wall','KeyP',0],
 ['Boneless','V','KeyV',0],['180°','4','Digit4',0],['360°','5','Digit5',0],['Indy grab','Hold X + ollie','KeyX',0]
]
export const parkKeys=['Space','Shift','J','K','L','U','E','E','E','E','E','E','4','5','6','E','7','8']
export function setupGuide(begin,push,pause,resume,p,preview){
 const $=id=>document.getElementById(id)
 const guide=$('guide')
 function open(){
  if($('menu').hidden)pause()
  $('menu').hidden=true;guide.hidden=false
  $('catalog').scrollTop=0
 }
 function close(){
   guide.hidden=true;resume()
 }
 $('moves').onclick=$('allMoves').onclick=open
 $('closeGuide').onclick=close
 for(let park of [false,true]){
   const grid=$(park?'pkMoves':'skMoves')
   const list=park?moves.map((m,i)=>[m.name,parkKeys[i],'KeyE',i]):skating
   list.forEach(([name,key,code,start],i)=>{
     const btn=document.createElement('button')
     btn.innerHTML='<span>'+name+'</span><kbd>'+key+'</kbd>'
     btn.onclick=()=>{
      guide.hidden=true
      if($('demo').checked)return preview(park,start,{name,key,code})
      begin(park?2:0,false,start)
      p.practice={name,key,code}
      push()
     }
     grid.append(btn)
   })
 }
 return {open,close}
}
