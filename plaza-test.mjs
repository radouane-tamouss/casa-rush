import {upcoming} from './crossover.js'
import assert from 'node:assert/strict'
import {session,spots,bars,terrain,GET_UP,RUSH_LINKS,RUSH_TIME} from './plaza.js'
import {action} from './flow.js'
import {PerspectiveCamera,Vector3} from 'three'
import {makeCamera} from './camera.js'
const fake=()=>({append(){},classList:{toggle(){}},querySelector:fake,setAttribute(){}})
globalThis.document={getElementById:fake,createElement:fake}
globalThis.innerHeight=720
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null},configurable:true})
const cam=new PerspectiveCamera(55,16/9,.035,420)
const {follow}=makeCamera(cam,()=>{},()=>{})
const events=[],run=session((...a)=>events.push(a)),{p}=run
const tap=key=>{run.press(key);run.release(key)}
let samples=0
function tick(n,check=false){
 for(let t=0;t<n;t++){
  if(check&&upcoming(p)&&!p.vault)tap("KeyE")
  run.step(1/120)
  assert(Number.isFinite(p.x+p.z+p.y+p.dir+p.pitch+p.spin+p.v))
  if(!check||t%2)continue
  follow(1/60,p,0,0,0,t===0,false,false)
  cam.updateMatrixWorld()
  assert(cam.position.y>terrain(cam.position.x,cam.position.z))
  const pt=new Vector3(p.x,p.y+.87,p.z).project(cam)
  assert(Math.abs(pt.x)<.95&&Math.abs(pt.y)<.95&&pt.z<1)
  samples++
 }
}
for(let i=0;i<spots.length;i++){
 for(const aspect of [16/9,390/844]){
   cam.aspect=aspect
   run.reset(3,false,i);run.press('KeyW')
   tick(1960,true)
   assert(p.free&&!p.done&&p.travel>40,spots[i][0])
 }
}
console.log('Tracked free skate from each of nineteen starts',samples,'frames')
for(const r of bars)for(const sign of [-1,1])for(const [k,title] of [['KeyG','50–50 grind'],['KeyY','Boardslide']]){
 run.reset();events.length=0
 const x=(sign>0?r.x:r.X)-r.c*sign*2.85,z=(sign>0?r.z:r.Z)-r.s*sign*2.85
 Object.assign(p,{x,z,y:terrain(x,z),v:8,dir:Math.atan2(r.s*sign,r.c*sign)})
 tap(k);tick(75)
 assert(p.rail===r&&events.some(a=>a[1]===title),JSON.stringify({r,sign,k,x,z,events}))
 tap('KeyJ');tick(145)
 assert(p.on&&!p.rail,JSON.stringify({r,k,sign,x:p.x,z:p.z,events,j:p.jump}))
}
for(const code of ['Digit6','Digit7']){
 run.reset();events.length=0;run.press('KeyW');tick(255);tap(code)
 assert.equal(p.queue,code)
 tick(312);assert(p.jump?.code===code&&p.y>6)
 tick(220);assert(events.some(a=>a[1]===(code==='Digit6'?'Frontflip':'Backflip')))
 assert(p.score>800);assert(p.rail&&Math.abs(p.z-1)<.01,'roof line must reach the first rail')
}
run.reset(3,false,1);tap('Digit0');run.press('KeyW');tick(70);tap('Space');tick(20)
assert(p.foot&&p.action);tick(150);tap('Digit0');assert(!p.foot)
tap('KeyF');const x=p.x;tick(240);run.reset(3,true);assert.equal(x,p.x)
for(let i=0;i<3;i++){run.reset(i);assert(!p.free&&p.route===i)}
console.log('Free skate passed 160 rail approaches, two ramp flips, dismount, jump, marker and route changes')
run.reset(3,false,6);events.length=0;run.press('KeyW')
tick(1580,true)
assert.equal(p.cleared,3)
assert(!p.foot&&p.boost>0&&p.score>3000)
assert(events.some(a=>a[1]==='Switch Run complete'))
run.setAssist(false);run.reset(3,false,6);run.press('KeyW');tick(610)
assert(p.v===0&&upcoming(p))
tap('KeyE');tick(100);assert(!p.foot&&p.cleared===1)
for(const k of ['Digit4','Digit5','Digit6','Digit7','Digit8','ShiftLeft']){
 run.reset(3,false,6);tap('Digit0');tap(k);tick(40)
 assert(p.foot&&p.action&&!p.on)
 tick(140);assert(p.on&&!p.action&&p.score>0)
}
// A first-time player can complete the entire line with either push.
run.setAssist(true)
function benchmark(key){
 run.reset(3,false,6);events.length=0;run.press(key)
 let peak=0,frames=0
 while(p.cleared<3&&frames<2000){
   tick(1);peak=Math.max(peak,p.v);frames++
 }
 assert.equal(p.cleared,3)
 assert(!events.some(e=>e[1]==='Indy grab'))
 assert(!p.foot&&p.on&&p.assist)
 return {frames,peak}
}
const cruise=benchmark('KeyW'),fast=benchmark('KeyX')
assert(fast.peak>cruise.peak*1.2&&fast.frames<cruise.frames*.9)
console.log('Switch Run at 120 Hz',cruise,fast)
// A saved checkpoint must preserve the selected start on a subsequent retry.
run.reset(3,false,8);run.press('KeyW');tick(64);tap('KeyF')
run.reset(3,true);assert.equal(p.spot,8)
assert(p.x>spots[8][1])
run.reset(3,false,p.spot);assert.equal(p.x,spots[8][1])
// Stay still near a boundary and slide past a glancing hit on the barrier.
Object.assign(p,{x:63,z:-64,dir:0});tick(240);assert.equal(p.dir,0)
run.reset(3,false,6);Object.assign(p,{x:-26.8,z:-58.1,dir:.87,v:7})
run.press('KeyW');tick(130);assert(p.z>-57&&p.v>1)
// Verify the actual rendered mesh across both detail levels. The Jetty
// and south bowl used to fall outside the geometry despite valid physics.
const {pavingTiles}=await import('./district.js')
for(const low of [true,false]){
 const tiles=[...pavingTiles(low),...pavingTiles(low,-208)]
 for(const tile of tiles){
  tile.computeBoundingBox()
  const pos=tile.attributes.position
  assert(tile.index.array instanceof Uint16Array)
  for(let i=0;i<pos.count;i+=61)assert(Math.abs(pos.getY(i)-terrain(pos.getX(i),pos.getZ(i)))<.0001)
 }
 for(let x=-64;x<=64;x++)for(let z=-366;z<=38;z++){
  assert(tiles.some(({boundingBox:{min,max}})=>x>=min.x&&x<=max.x&&z>=min.z&&z<=max.z),'Missing paving at '+[x,z])
 }
 tiles.forEach(tile=>tile.dispose())
}
console.log('Park coverage, retry and glancing obstacle tests passed')
// A pop from the steep side of the rooftop obeys the same launch limit
// as the automatic kicker even with a large slope under the rear wheels.
run.reset(3,false,0)
Object.assign(p,{x:-57,z:6,dir:-Math.PI/2,slope:5.2,v:27,y:terrain(-57,6),prep:{age:.13,len:.13,code:'KeyJ'}})
const heightBefore=p.y
tick(1)
assert(p.y-heightBefore<.2&&p.vy<=13.9)

{
 const tricks=[]
 const sky=session((event,name)=>{if(event==='trick')tricks.push(name)})
 sky.reset(3,false,15)
 sky.press('KeyW')
 for(let frame=0;frame<730;frame++){
   if(frame===228)sky.press('Digit7')
   sky.step(1/120)
 }
 assert(tricks.includes('Backflip'),'Sky Launch must retain its queued flip through the lip')
}

{
 const make=()=>{const events=[],g=session(e=>events.push(e));g.reset(3,false,6);return {events,g,p:g.p}}
 const steps=(g,n)=>{for(let i=0;i<n;i++)g.step(1/120)}
 // A moderate barrier hit is a stumble: still riding, score kept, combo gone.
 let {events,g,p}=make()
 Object.assign(p,{x:-27,z:-60,v:11,dir:0,score:500,combo:4})
 g.press('KeyD');steps(g,30)
 assert(events.includes('stumble')&&!events.includes('bail'))
 assert(!p.fall&&p.combo===0&&p.score===500)
 // A fast one puts him down, then he gets up in place with the score.
 ;({events,g,p}=make())
 Object.assign(p,{x:-27,z:-60,v:18,dir:0,score:500})
 g.press('KeyD');steps(g,60)
 assert(events.includes('bail')&&p.fall>0&&p.crash>0)
 steps(g,Math.ceil(GET_UP*120))
 assert(events.includes('recover')&&!p.fall&&!p.crash)
 assert(p.score===500&&p.x<-29&&p.x>-32&&p.safe>0)
 // Back up and pushing, he clears the barrier without falling again.
 events.length=0;g.press('KeyW');steps(g,480)
 assert(!events.includes('bail')&&p.x>-25)
 // An almost finished flip stumbles; a barely started one slams.
 for(const [flipAge,expected] of [[.25,'stumble'],[.05,'bail']]){
   ;({events,g,p}=make())
   Object.assign(p,{on:false,y:.01,vy:-3,v:6,jump:{age:.3,flipAge,flipLen:.5,spin:0,base:0,code:'KeyJ',grab:0,total:.31,x:p.x,z:p.z,y:0}})
   steps(g,6)
   assert(events.includes(expected),expected+' '+events)
 }
 console.log('Stumble, slam and get-up tests passed')
}
{
 // Tapping the on-screen trick like a new player: Rush must be reachable.
 const log=[],g=session(event=>log.push([event])),p=g.p
 g.reset(3,false,6);g.press('KeyW')
 for(let i=1;i<=90*120;i++){
   if(i%48===0){const m=action(p);if(m){g.press(m[0]);g.release(m[0]);p.sequence++}}
   g.step(1/120)
   assert(p.rush>=0&&p.rush<=RUSH_TIME&&p.meter<RUSH_LINKS)
 }
 const count=n=>log.filter(e=>e[0]===n).length
 console.log('Bot 90 s run',{score:p.score,rush:count('rush'),ended:count('rush-end'),stumble:count('stumble'),bail:count('bail')})
 assert(count('rush')>0&&count('rush-end')>=count('rush')-1)
 // One mistake ends it.
 g.reset(3,false,6);log.length=0
 Object.assign(p,{x:-27,z:-60,v:11,dir:0,rush:5,meter:3})
 g.press('KeyD');for(let i=0;i<30;i++)g.step(1/120)
 assert(!p.rush&&!p.meter&&log.some(e=>e[0]==='rush-end'))
 console.log('Rush tests passed')
}
