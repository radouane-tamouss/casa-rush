import {action,ranks} from './flow.js'
import {scoreRun,clock,SPOT} from './run.js'
import {share,message,url} from './share.js'
import {trail} from './trail.js'
import {atlas} from './atlas.js'
import {upcoming} from './crossover.js'
import {moves} from './parkour.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {locals} from './locals.js'
import {session,nearest,kicker,spots,RUSH_LINKS,RUSH_TIME} from './plaza.js'
import {pierEnd} from './parkour.js'
import {courses,starts,clamp,lip,end,nextRail,atRamp} from './ride.js'
import {wind} from './wind.js'
import {sound} from './audio.js'
import {rigged} from './amine.js'
import {city} from './city.js'
import {makePier} from './pier.js'
import {setupGuide} from './guide.js'
import {angles,makeCamera,FIRST} from './camera.js'
import {firstPersonBody} from './first-person.js'
import {createPreview} from './viewer.js'
import {createController} from './controller.js'
import {demonstrate} from './demo.js'
const $=id=>document.getElementById(id)
const loading=$('load'),hud=$('hud'),menu=$('menu'),canvas=$('world')
const {cos,sin,exp,min,max,abs,round,PI}=Math
function fatal(err){
 console.error(err);$('loading').hidden=false
 loading.textContent='Unable to start · '+err.message;$('again').hidden=false
}
async function raw(name){
 if(!$(name)){
  const res=await fetch(name+'.bin')
  if(!res.ok)throw Error('Could not load '+name)
  return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 }
 const tag=$(name),str=tag.textContent.trim();tag.remove()
 let bytes
 if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(str)
 else{const b=atob(str);bytes=new Uint8Array(b.length);for(let i=0;i<b.length;i++)bytes[i]=b.charCodeAt(i)}
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
async function model(name){return (await new GLTFLoader().parseAsync(await raw(name+'.glb'),'')).scene}
async function map(name){
 if(!$(name))return new T.TextureLoader().loadAsync(name)
 const tag=$(name),data='data:image/'+(name.endsWith('webp')?'webp':name.endsWith('png')?'png':'jpeg')+';base64,'+tag.textContent.trim()
 tag.remove();return new T.TextureLoader().loadAsync(data)
}
async function boot(){
 const gl=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance',alpha:false})
 if(!gl)throw Error('WebGL 2 is unavailable. Open in Chrome or Safari with hardware acceleration.')
 const ext=gl.getExtension('WEBGL_debug_renderer_info')
 const low=!!ext&&/swiftshader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
 const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.035,420)
 const phone=matchMedia('(pointer:coarse)').matches
 let optics
 function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  const quality=optics?.opts.quality??1
  // Phones have dense screens and small batteries. Balanced stays light there.
  const pixels=[600000,low?930000:phone?1600000:3100000,6200000][quality]||1500000
  renderer.setPixelRatio(min(quality===2?max(devicePixelRatio,1.33):devicePixelRatio,2,Math.sqrt(pixels/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight,false)
 }
 resize()
 const [amine,deck,data,coast,maps]=await Promise.all([model('Amine'),model('Zellige'),raw('pose.json').then(buf=>JSON.parse(new TextDecoder().decode(buf))),model('coast'),Promise.all(['horizon.webp','concrete_floor_02_diff_1k.jpg','concrete_floor_02_nor_gl_1k.jpg','white_plaster_rough_01_diff_1k.jpg'].map(map))])
 loading.textContent='Opening the Corniche…'
 const streaks=wind(scene),ribbon=trail(scene)
 const neighbors=locals(scene,amine,deck,data,low)
 const pose=rigged(scene,amine,deck,data),light=city(renderer,scene,camera,coast,maps,low||phone)
 const obstacles=new T.Group();scene.add(obstacles)
 const courseView=makePier(obstacles,maps[1],maps[3],maps[2])
 const dress=firstPersonBody(amine,scene,camera)
 const options={mute:false},audio=sound(options)
 let paused=false,auto=false,view=0,drag=null,orbit=0,raise=0,hold=0,reset=true
 let stamp=0,playTime=0,acc=0,last=performance.now(),best=0
 const status=$('status')
 function notify(label,extra='',sec=1.35){
   status.textContent=label;const small=document.createElement('small');small.className='lime'
   small.textContent=extra;status.appendChild(small);status.style.opacity=1;stamp=playTime+sec
 }
 const rank=ranks(),timed=scoreRun()
 // Back to the player's chosen light once Rush is over.
 let day=true
 function calm(){light.day(day);document.body.classList.remove('rush')}
 let inRun=false,overAt=0
 function signal(ev,what,n){
  if(ev==='reset'){reset=true;return}
  if(ev==='rush'){
    if(inRun)timed.rushes++
    light.day(false);document.body.classList.add('rush')
    notify(what,'Double points  ·  Don’t fall',2)
  }
  if(ev==='rush-end')calm()
  if(ev==='hint')notify(what)
  // Keep the push going after he gets back up.
  if(ev==='recover'){if(auto)game.press('KeyW');return}
  if(ev==='stumble')notify(what,'Combo lost')
  if(ev==='bail'){
    if(inRun)timed.falls++
    notify(what,p.free?'Combo lost · Getting up…':'Retrying…')
  }
  if(ev==='trick'){
   if(inRun)timed.chain=max(timed.chain,p.combo)
   const medal=cityMap.trick(what)
   notify(what,(medal?medal+'  ·  ':'')+'+'+n+' pts'+(p.combo>1?'   ·   '+p.combo+' linked':''))
   if(p.practice&&what.toLowerCase().includes(p.practice.name.toLowerCase()))p.practice=null
  }
  if(ev==='clear')showMenu(true,what)
  audio.play(ev,p)
 }
 const game=session(signal),p=game.p
 let fromPause=false,footUI=false,priorView=0,tripod=false,previousFrame=-1,parkView=false
 let parkFirst=false
 function setCourse(park,free=false){
  obstacles.visible=!free
  $('progress').hidden=free
  parkView=park
  courseView(park)
  if(!park&&view===FIRST)view=0
  updateViews()
 }
 function updateViews(){
  $('pov').hidden=!parkView
  $('pov').textContent=view===FIRST?'Rear':'First person'
  $('pov').title=view===FIRST?'Return to rear view (V)':'First-person view (V)'
  $('tripod').disabled=view===FIRST
  optics?.mark(view,parkView)
 }
 function lockCamera(lock){
  tripod=lock
  $('tripod').classList.toggle('active',lock)
  $('tripod').setAttribute('aria-pressed',String(lock))
  reset=true
 }
 $('tripod').onclick=()=>lockCamera(!tripod)
 const viewer=createPreview(()=>{
  fromPause=paused;paused=true;game.blur();audio.roll(null);menu.hidden=true
  document.body.classList.add('reviewing');reset=true
 },preview=>{
  lockCamera(false)
  document.body.classList.remove('reviewing');reset=true;last=performance.now()
  if(preview){
    view=priorView;setCourse(p.walking,p.free);orbit=raise=0
    $('guide').hidden=false
    draw(0);return
  }
  if(p.walking)parkFirst=view===FIRST
  if(fromPause||p.done){paused=true;menu.hidden=false}else resume()
  draw(0)
 })
 try{$('assist').checked=localStorage.getItem('rush-assist')!=='off'}catch{}
 function setAssist(){
  game.setAssist($('assist').checked)
 }
 $('assist').onchange=()=>{
  setAssist()
  try{localStorage.setItem('rush-assist',p.assist?'on':'off')}catch{}
 }
 setAssist()
 const spotList=$('spots')
 spots.forEach(([name],i)=>{
  const button=document.createElement('button')
  button.textContent=name;button.onclick=()=>begin(3,false,i)
  spotList.append(button)
 })
 function progress(){
  $('remaining').hidden=p.free
  if(p.free)return
  const goal=p.walking?pierEnd:end
  const start=starts[p.route]
  $('progress').style.width=(100*clamp((p.x-start)/(goal-start)))+'%'
  $('remaining').textContent=Math.max(0,Math.ceil(goal-p.x))+' m left'
 }
 function begin(i,marker=false,station=0,scored=false){
  footUI=false;inRun=scored;timed.reset();calm()
  game.reset(i,marker,station);p.ranked=0;$('ranks').textContent=rank(p,'');$('hud').classList.toggle('flow',p.free);cityMap.reset();p.wind=0;paused=false;auto=false;playTime=stamp=acc=0;orbit=raise=0
  $('dismount').hidden=p.walking
  if(p.walking&&parkFirst)view=FIRST
  setCourse(p.walking,p.free);p.practice=null
  $('skHelp').hidden=p.walking;$('pkHelp').hidden=!p.walking
  $('guide').hidden=true
  $('push').firstChild.textContent=p.walking?'Run ':'Push off '
  $('start').querySelector('small').textContent=p.walking?'W run   ·   E next move   ·   V first person   ·   H practice   ·   1 skate':p.free?'A / D steer   ·   Space trick   ·   Shift speed':'W push   ·   A / D steer   ·   Space ollie   ·   3 parkour   ·   H moves'
  document.querySelector('[data-key=KeyW]').textContent=p.walking?'Run':'Push'
  document.querySelectorAll('#touch div:last-child button').forEach((b,i)=>{
    b.hidden=false
    b.dataset.key=(p.walking?['KeyE','Digit5','ShiftLeft','Space']:['KeyG','KeyQ','KeyJ','Space'])[i]
    b.textContent=(p.walking?['Action','Flip','Roll','Jump']:['Grind','Spin','Flip','Ollie'])[i]
  })
  progress()
  $('speed').textContent=$('score').textContent='0'
  $('title').textContent='Paused'
  status.textContent='';status.style.opacity=0;menu.hidden=true;$('start').hidden=false
  $('spotPicker').hidden=!p.free
  $('location').textContent=' /  '+courses[i]+' ⌄'
  try{best=Number(localStorage.getItem('rush-best-'+i))||0}catch{}
  if(inRun){
    best=timed.best
    $('push').firstChild.textContent='Start run '
    $('start').querySelector('small').textContent='90 seconds   ·   Space trick   ·   A / D steer   ·   Shift speed'
    $('location').textContent=' /  Score run ⌄'
    $('ranks').textContent=board()
  }
  $('clock').hidden=!inRun;$('share').hidden=true
  $('resume').textContent='Resume'
  $('best').textContent='Best  '+best.toLocaleString()
  document.querySelectorAll('[data-route]').forEach(b=>b.classList.toggle('active',Number(b.dataset.route)===i))
  last=performance.now()
 }
 function board(){
  return ['BEST RUNS   /   THIS DEVICE',...timed.top.map((n,i)=>(i+1)+'   '+n.toLocaleString()+(i===timed.rank?'   •  this run':'')),...(timed.top.length?[]:['Finish a run to set a score'])].join('\n')
 }
 function startRun(){begin(3,false,SPOT,true)}
 function finishRun(){
  paused=true;overAt=performance.now();game.blur();audio.roll(null);audio.play('clear',p)
  menu.hidden=false;$('stepOff').hidden=true
  $('title').textContent=timed.rank===0?'New best!':'Time!'
  $('summary').textContent=p.score.toLocaleString()+' PTS  /  best combo '+timed.chain+'  /  falls '+timed.falls+'  /  rushes '+timed.rushes
  $('ranks').textContent=board()
  $('resume').textContent='Run again · Space'
  $('share').hidden=!p.score;$('share').textContent='Challenge a friend'
 }
 const cityMap=atlas(p,begin,()=>showMenu(),resume,()=>audio.play('ring'))
 startRun()
 function showMenu(done=false,time=0){
  if(paused&&!done){resume();return}
  paused=true;game.blur();audio.roll(null);menu.hidden=false
  $('stepOff').hidden=done||p.walking||!p.free&&p.x< -5.7||!p.on||!!p.rail||!!p.prep||!!p.crash
  $('stepOff').textContent=p.foot?'Get on board · 0':'Step off board · 0'
  $('title').textContent=done?'Line complete':'Paused'
  $('summary').textContent=(inRun?'Score run':courses[p.route])+'  /  '+p.score.toLocaleString()+' PTS'+(done?'  /  '+time.toFixed(2)+' S':'')
  $('resume').textContent=done?'Ride again':'Resume'
 }
 function resume(){
  // A short pause so a held or mashed key does not skip the result.
  if(timed.state==='over'){if(performance.now()-overAt>900)startRun();return}
  if(p.done)return begin(p.route)
  paused=false;menu.hidden=true;last=performance.now()
  if(auto)game.press('KeyW')
 }
 function toggleSound(){
  options.mute=!options.mute;audio.start()
  $('wave').setAttribute('d',options.mute?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14')
 }
 function changeView(i=(view+1)%(parkView?angles.length:FIRST)){
  if(i===FIRST&&!parkView)return
  lockCamera(false);view=i;updateViews();orbit=raise=0
  if(parkView&&!viewer.active)parkFirst=view===FIRST
  if(!viewer.active&&$('lens').hidden)notify(angles[view],'Camera',.8)
 }
 optics=makeCamera(camera,changeView,resize)
 const panel=$('lens')
 function toggleLens(show=panel.hidden){
   panel.hidden=!show;$('view').classList.toggle('active',show)
   $('view').setAttribute('aria-expanded',show)
  if(show)updateViews()
 }
 $('lensClose').onclick=()=>toggleLens(false)
 $('pov').onclick=()=>{changeView(view===FIRST?0:FIRST);toggleLens(false)}
 function push(){auto=true;audio.start();game.press('KeyW');$('start').hidden=true}
 function preview(park,start,move){
  const clip=[]
  demonstrate(park,start,move,(state,time)=>clip.push({...structuredClone(state),time}))
  priorView=view;orbit=raise=0
  if(park&&parkFirst)view=FIRST
  setCourse(park);viewer.enter(clip,move.name)
 }
 const guide=setupGuide(begin,push,()=>showMenu(),resume,p,preview)
 light.day(day)
 function toggleLight(){day=!day;light.day(day&&!p.rush);notify(day?'Daylight':'Sunset','',.68)}
 $('day').onclick=toggleLight;$('location').onclick=()=>showMenu()
 $('push').onclick=push;$('view').onclick=()=>toggleLens();$('mute').onclick=toggleSound;$('pause').onclick=()=>showMenu()
 $('resume').onclick=resume;$('retry').onclick=()=>inRun?startRun():begin(p.route,true);$('restart').onclick=()=>inRun?startRun():begin(p.route,false,p.free?p.spot:0)
 $('share').onclick=async()=>{
  const result=await share(p.score)
  // With no share sheet or clipboard, show the text to copy by hand.
  if(result==='failed')prompt('Copy your challenge',message(p.score)+' '+url)
  if(result==='copied')$('share').textContent='Copied · paste it to a friend'
 }
 $('runMode').onclick=startRun;$('freeMode').onclick=()=>begin(3,false,SPOT)
 document.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>begin(+b.dataset.route))
 const aliases={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD',ShiftRight:'ShiftLeft'}
 function press(code){
  if(cityMap.visible){if(code==='Escape'||code==='Tab')cityMap.close();return}
  if(code==='Escape'&&!panel.hidden){toggleLens(false);return}
  if(code==='KeyV'&&parkView&&(!paused||viewer.active))return $('pov').onclick()
  if(viewer.active){
    if(code==='KeyC')return changeView()
    if(code==='KeyB')return toggleLight()
    return viewer.key(code)
  }
  if(!$('guide').hidden){if(code==='KeyH'||code==='Escape')guide.close();return}
  if(code==='Tab'){toggleLens(false);cityMap.open();return}
  if(code==='KeyH')return guide.open()
  if(code==='Escape')return showMenu()
  if(code==='Home')return begin(3)
  if(['Digit1','Digit2','Digit3'].includes(code))return begin(Number(code.at(-1))-1)
  if(inRun&&(code==='KeyR'||code==='KeyT'))return startRun()
  if(code==='KeyR'||code==='KeyT')return begin(p.route,code==='KeyR',p.free?p.spot:0)
  if(code==='KeyM')return toggleSound()
  if(code==='KeyB')return toggleLight()
  if(paused){if(code==='Enter'||code==='Space'&&timed.state==='over')resume();return}
  if(code==='KeyC')return changeView()
  if(code==='Enter')return push()
  audio.start()
  if(p.free&&code==='Space'){
    if(!p.travel&&p.v<.1){push();return}
    const move=action(p)
    if(move){game.press(move[0]);game.release(move[0]);p.sequence++}
    return
  }
  if(code==='KeyS'||code==='KeyW'){if(auto)game.release('KeyW');auto=false}
  if(code==='KeyW'||p.walking&&code==='KeyE')$('start').hidden=true
  game.press(code)
 }
 const poll=createController(press,game.release)
 $('dismount').onclick=()=>{press('Digit0');game.release('Digit0')}
 $('stepOff').onclick=()=>{resume();$('dismount').onclick()}
 const keyboard=new Map()
 addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return
  if(e.shiftKey&&e.code==='KeyC'&&!e.repeat&&(!paused||viewer.active))return toggleLens()
  if(panel.contains(e.target)&&e.code.startsWith('Arrow'))return
  if(e.code==='Enter'&&e.target.tagName==='BUTTON')return
  if(e.code==='Tab'&&!viewer.active&&$('guide').hidden||e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
  if(!e.repeat&&!paused&&!viewer.active&&!p.walking&&!p.foot){
   const key=e.code==='ShiftLeft'?'BoostLeft':e.code==='ShiftRight'?'BoostRight':e.code==='Comma'?'ShiftLeft':p.free&&e.code==='Slash'?'Space':null
   if(key){e.preventDefault();keyboard.set(e.code,key);audio.start();game.press(key);return}
  }
  if(!e.repeat)press(viewer.active?e.code:aliases[e.code]||e.code)
 })
 addEventListener('keyup',e=>{if(!paused)game.release(keyboard.get(e.code)||aliases[e.code]||e.code);keyboard.delete(e.code)})
 addEventListener('blur',()=>{if(!paused&&p.travel>.05)showMenu()})
 let cueKey=null,touchKey=null
 for(const button of document.querySelectorAll('[data-rail]')){
   button.onclick=()=>{const key=button.dataset.rail;press(key);game.release(key)}
 }
 $('prompt').onpointerdown=e=>{
  if(!cueKey)return
  e.preventDefault();touchKey=cueKey;$('prompt').setPointerCapture(e.pointerId)
  if(touchKey==='KeyX'&&p.on&&!p.free){press('Space');game.release('Space')}
  press(touchKey)
  if(!['KeyG','KeyY','KeyS','KeyZ','KeyX'].includes(touchKey)){game.release(touchKey);touchKey=null}
 }
 $('prompt').onlostpointercapture=()=>{if(touchKey)game.release(touchKey);touchKey=null}
 document.querySelectorAll('[data-key]').forEach(b=>{
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.dataset.pressed=b.dataset.key;press(b.dataset.key);b.classList.add('active')}
  b.onlostpointercapture=()=>{game.release(b.dataset.pressed||b.dataset.key);b.classList.remove('active')}
 })
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
 canvas.onpointermove=e=>{
   if(!drag)return
   orbit=clamp(orbit+(e.clientX-drag[0])*.006,-PI,PI)
   raise=clamp(raise+(e.clientY-drag[1])*.005,view===FIRST?-.98:-.15,.89)
   drag=[e.clientX,e.clientY];hold=1.35
 }
 canvas.onlostpointercapture=()=>drag=null
 function follow(dt,p=game.p){
  if(!drag&&!viewer.active&&(hold-=dt)<0&&p.v>.3){
   orbit*=exp(-dt*4);raise*=exp(-dt*4)
  }
  optics.follow(dt,p,view,orbit,raise,reset,viewer.active,tripod)
  dress(view===FIRST&&p.walking,p)
  neighbors(p,p.time??playTime,camera,optics.opts.quality)
  ribbon(p)
  streaks(p,p.time??playTime,camera,view===1||tripod||abs(orbit)>.55)
  courseView.clearSight(p,camera)
  reset=false
 }
 function draw(dt){
  if(!p.vault&&footUI!==p.foot){
    footUI=p.foot
    document.querySelector('[data-key=KeyW]').textContent=p.foot?'Run':'Push'
    document.querySelectorAll('#touch div:last-child button').forEach((b,i)=>{
      b.dataset.key=(p.foot?['Digit0','ShiftLeft','Digit5','Space']:['KeyG','KeyQ','KeyJ','Space'])[i]
      b.hidden=p.foot&&!p.free&&(i===1||i===2)
      b.textContent=(p.foot?['Ride','Roll','Flip','Jump']:['Grind','Spin','Flip','Ollie'])[i]
    })
    $('push').firstChild.textContent=p.foot?'Run ':'Push off '
    $('start').querySelector('small').textContent=p.foot?'W run   ·   Space flip   ·   0 get on':p.free?'A / D steer   ·   Space trick   ·   Shift speed':'W push   ·   A / D steer   ·   Space ollie'
  }
  pose(p,playTime);follow(dt);light(p,playTime);renderer.render(scene,camera)
  if(playTime>stamp)status.style.opacity=0
  if(inRun){
    $('time').textContent=clock(timed.left)
    $('clock').classList.toggle('late',timed.left<=10)
  }
  const linked=p.free&&(p.rush>0||p.meter>0&&p.comboTime>0)
  $('combo').hidden=!linked
  if(linked){
    $('multiplier').textContent=p.rush?'Rush ×2  ·  '+Math.ceil(p.rush)+' s':
      '×'+(1+.25*(p.combo-1)).toFixed(2)+'  ·  '+p.meter+' / '+RUSH_LINKS+' to Rush'
    $('drain').style.width=100*(p.rush?p.rush/RUSH_TIME:p.comboTime/3.2)+'%'
  }
  if(!inRun&&p.score&&p.score!==p.ranked){p.ranked=p.score;$('ranks').textContent=rank(p,p.free?spots[p.spot][0]:courses[p.route])}
  if(p.score>best){
    best=p.score;if(!inRun)try{localStorage.setItem('rush-best-'+p.route,String(best))}catch{}
    $('best').textContent='Best  '+best.toLocaleString()
  }
  $('speed').textContent=round(p.v*3.6);$('score').textContent=p.score.toLocaleString()
  $('fast').hidden=p.walking||p.foot&&!p.vault
  $('pace').textContent=p.free&&!p.foot?(p.fast>.5?' · FAST':p.v>1?' · HOLD SHIFT':''):''
  const challenge=$('challenge')
  challenge.hidden=!p.free||!(p.z< -53&&p.z> -67||p.boost>0)
  if(!challenge.hidden)challenge.textContent=(p.boost>0?'BOOST  ·  ':p.assist?'AUTO  ·  ':'')+'SWITCH RUN   '+p.cleared+' / 3'
  const flight=$('flight'),jump=p.jump
  flight.hidden=!(jump&&!jump.target&&!p.foot&&jump.total>.86)
  if(!flight.hidden){
    const distance=p.free?Math.hypot(p.x-jump.x,p.z-jump.z):p.x-jump.start
    flight.textContent=distance.toFixed(1)+' m   /   '+jump.age.toFixed(1)+' s'
  }
  progress()
  let cue='',offerRail=false;cueKey=null
  if(p.walking){
    if(p.next&&!p.action&&!p.crash&&(p.v>.1||p.ready||auto||p.queued)){
      cue=p.queued?'Ready  ·  '+p.next.name:'E  ·  '+p.next.name
      cueKey='KeyE'
    }
  }else if(p.free){
    if(p.floor<-.4&&p.on&&!p.foot){cue=p.pumping>.3?'Pumping':'Hold Shift  ·  Pump';cueKey='KeyX'}
    if(p.on&&!p.rail&&!p.foot){
      offerRail=!!nearest(p,8)&&!p.charge&&!p.prep&&!p.requested&&p.v>1.75
      $('railJump').hidden=false
      if(kicker(p)){cue=p.queue?'Queued for takeoff':'7  ·  Backflip at the lip';cueKey=p.queue?null:'Digit7'}
      else if((p.slope>.1||p.floor>.45)&&p.v>5&&!p.prep){cue='7  ·  Backflip';cueKey='Digit7'}
      if(p.charge){cue='Release to ollie';cueKey=null}
    }
  }else if(p.on&&!p.crash&&p.v>.1){
   if(p.x>lip-max(7,p.v*.93)&&p.x<lip&&p.z> -1.2){cue='Ollie  ·  Space';cueKey='Space'}
   const rail=nextRail(p)
   if(rail&&p.x<rail[1]-max(1,p.v*.23)){
     offerRail=!p.practice&&!p.charge&&!p.foot&&!p.prep&&!p.requested&&p.v>1.75
     $('railJump').hidden=rail[3]===rail[4]
   }
   if(!p.queue&&atRamp(p.x)&&p.v>6){cue='Ramp  ·  J kickflip  ·  7 backflip';cueKey='KeyJ'}
   if(auto&&p.x<5&&p.x>=0)cue='Auto push  ·  S to brake'
   if(p.x>=2&&p.x<=12&&p.v>=3&&!rail){cue='P  ·  Wallride';cueKey='KeyP'}
   if(p.charge)cue='Release to ollie'
  }
  if(p.foot){cue=p.free?'0 ride  ·  4–8 flip  ·  Shift roll':'0  ·  Get on board';cueKey='Digit0'}
  const h=upcoming(p)
  if(h&&!p.vault){cue='E  ·  '+moves[h.id].name+(p.assist?' · Bonus':' + ride out');cueKey='KeyE';offerRail=false}
  if(p.vault){cue='';offerRail=false}
  if(!p.walking&&!p.foot&&p.practice&&!p.crash&&!p.wall&&!p.jump&&!p.prep){
   cue=p.practice.key+'  ·  '+p.practice.name;cueKey=p.practice.code
   if(cueKey==='KeyP'&&p.x<2)cue='Approach the wall'
  }
  if(p.rail){cue=(p.boardslide?'Boardslide':'50–50')+'  ·  J to flip out';cueKey='KeyJ'}
  if(!p.crash&&!p.rail&&(p.requested||p.jump?.target)){
    cue=(p.jump?.key||p.railKey)==='KeyY'?'Boardslide queued':'Grind queued'
    cueKey=null
  }
  if(p.free){
   offerRail=false
   const move=action(p)
   cue=move&&move[1]!=='Trick'&&(p.v>1||move[0]==='KeyE')&&!p.queue&&!p.requested?'Space · '+move[1]:''
   if(p.rim)cue='Ready at the rim'
   cueKey=cue&&!p.rim?'Space':null
   document.querySelector('#touch div:last-child button:last-child').textContent=move?.[1]||'Trick'
  }else if(touchKey&&!cue)cue='Hold'
  $('railActions').hidden=!offerRail
  $('prompt').hidden=!cue||offerRail;$('prompt').textContent=cue
  audio.roll(paused||p.foot||p.walking?null:p)
 }
 function frame(now){
   let dt=clamp((now-last)/1000,0,.13);last=now
   poll(p,paused)
   if(viewer.active){
    const sample=viewer.render(dt)
    if(abs(previousFrame-sample.time)>.15)reset=true
    previousFrame=sample.time
    pose(sample,sample.time);follow(dt,sample);light(sample,sample.time);renderer.render(scene,camera)
   }else if(!paused){
    acc+=dt
    while(acc>=1/120&&!paused){
     const priorSpeed=p.v
     game.step(1/120)
     if(inRun){
      // Any first movement starts the clock: key, touch or controller.
      if(p.travel>0)timed.start()
      if(timed.step(1/120,p.score))finishRun()
     }
     const acceleration=clamp((p.v-priorSpeed)*120/9)
     p.wind+=(acceleration-p.wind)*(acceleration>p.wind?.09:.025)
     playTime+=1/120;acc-=1/120
    }
    $('start').hidden=!!(p.v||p.crash||!p.on||auto||p.free&&upcoming(p)||p.ready||p.queued||p.prep)
    draw(dt)
   }
   requestAnimationFrame(frame)
 }
 addEventListener('resize',()=>{
  resize()
  reset=true
  follow(0,viewer.active?viewer.render(0):p)
  renderer.render(scene,camera)
 })
 resize();draw(0);hud.hidden=false;$('loading').hidden=true;last=performance.now()
 requestAnimationFrame(frame)
}
boot().catch(fatal)
