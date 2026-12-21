import assert from 'node:assert/strict'
import {ride} from './ride.js'
import {moves,stations,lane,pierLevel,beginPier,pierEnd} from './parkour.js'
import {skating,parkKeys} from './guide.js'
import {demonstrate} from './demo.js'
for(const [name,key,code,start] of skating){
 assert.ok(demonstrate(false,start,{name,key,code},()=>{}),name)
}
for(const m of moves)assert.ok(demonstrate(true,m.id,{name:m.name,code:'KeyE'},()=>{}),m.name)
{
 const {r,p,tap,tick}=session(0)
 r.press('KeyW');tick(110);tap('Digit0')
 assert(p.foot&&p.v>2)
 tap('Space');tick(30);assert(p.action&&p.y>.4)
 tap('Digit0');assert(p.foot)
 tick(60);tap('Digit0');assert(!p.foot&&p.on&&p.v>2)
 tap('KeyK');tick(130);assert.equal(p.score,340)
}
function trial(route,controls,n=9600){
 const events=[],r=ride((key,value)=>events.push([key,value]))
 r.reset(route);r.press('KeyW')
 const actions=new Set(),p=r.p
 const once=(id,fn)=>{if(!actions.has(id)){fn();actions.add(id)}}
 for(let f=0;f<n&&!p.done;f++){
  controls(r,p,once,f);r.step(1/120)
  for(let key of ['x','y','z','spin','v','pitch','score'])assert.ok(Number.isFinite(p[key]))
 }
 return {p,events,labels:events.filter(a=>a[0]==='trick').map(a=>a[1])}
}
// Exercise the same buttons, fixed timestep and emitted score as the live game.
function session(route,station=0){
 const events=[],r=ride((...event)=>events.push(event)),p=r.p
 r.reset(route,false,station)
 const tap=key=>{r.press(key);r.release(key)}
 const tick=(count=1)=>{
  for(let f=0;f<count;f++){
   r.step(1/120)
   for(const key of ['x','y','z','spin','v','pitch','score'])assert.ok(Number.isFinite(p[key]),key)
  }
 }
 const byType=type=>events.filter(e=>e[0]===type)
 const checkScore=()=>{
  assert.deepEqual(byType('bail'),[])
  assert.ok(p.score>0)
  assert.equal(p.score,byType('trick').reduce((sum,e)=>sum+e[2],0))
 }
 return {r,p,tap,tick,byType,checkScore}
}
const expectedSkating={
 Space:'Ollie',KeyN:'Nollie',KeyJ:'Kickflip',KeyK:'Heelflip',KeyL:'Pop shove-it',KeyU:'Tre flip',
 KeyZ:'Manual',KeyG:'50–50 grind',KeyY:'Boardslide',KeyS:'Powerslide',KeyP:'Wallride',KeyV:'Boneless',
 Digit4:'180°',Digit5:'360°',KeyX:'Ollie Indy grab'
}
for(const [key,label] of Object.entries({...expectedSkating,KeyI:'Varial flip',KeyO:'Double kickflip'})){
 const entry=skating.find(a=>a[2]===key)
 if(key in expectedSkating)assert.ok(entry,'Missing guide entry for '+label)
 const {r,p,tap,tick,byType,checkScore}=session(0,entry?.[3])
 r.press('KeyW');tick(135)
 const hold=['KeyG','KeyY','KeyZ','KeyS','KeyX'].includes(key)
 if(hold)r.press(key)
 else tap(key)
 if(key==='KeyX')tap('Space')
 let active=false
 for(let f=0;f<290;f++){
  tick()
  if(p.rail)assert.equal(p.z,p.rail[2],label)
  switch(key){
   case 'KeyG': active||=!!p.rail&&!p.boardslide;break
   case 'KeyY': active||=!!p.rail&&p.boardslide&&p.slide>.9;break
   case 'KeyZ': active||=p.on&&p.manual<-.9;break
   case 'KeyS': active||=p.skid>.86&&p.brake>.5;break
   case 'KeyX': active||=!p.on&&p.grab>.8;break
   case 'KeyP': active||=!!p.wall&&!p.on&&p.y>1&&p.z<0;break
   case 'Digit4': active||=!p.on&&Math.abs(p.spin-Math.PI)<.01;break
   case 'Digit5': active||=!p.on&&Math.abs(p.spin-2*Math.PI)<.01;break
   case 'Space': active||=!p.on&&!!p.jump&&!p.jump.code&&p.y>.3;break
   default: active||=!p.on&&p.jump?.code===key&&p.y>.3
  }
 }
 assert.ok(active,label+' never entered its movement state')
 assert.ok(p.on&&!p.rail&&!p.wall&&!p.jump,label+' did not return to ground')
 const awards=byType('trick').filter(e=>e[1]===label)
 assert.ok(awards.length,label+' was not scored')
 if(!['KeyG','KeyY','KeyZ'].includes(key))assert.equal(awards.length,1,label)
 checkScore()
}
{
 const {r,p,tap,tick,byType}=session(0)
 tap('KeyP');r.press('KeyS');tick(110)
 assert.equal(p.wall,null)
 assert.equal(p.score,0)
 assert.equal(byType('trick').length,0)
 r.release('KeyS');r.press('KeyW');tick(135)
 const marker=p.x
 tap('KeyF');tap('KeyJ');tick(100)
 assert.ok(p.score>0&&p.x>marker)
 tap('Space');tick(25)
 assert.ok(p.jump)
 tap('KeyR')
 assert.equal(p.x,marker)
 assert.equal(p.jump,null)
 assert.equal(p.combo,0)
 assert.equal(p.score,0)
 assert.equal(r.held.size,0)
 tap('KeyT')
 assert.equal(p.x,0)
}
// A late flip on rail entry must miss the catch and restore the retry point.
{
 const {r,p,tap,tick,byType}=session(0,23.9)
 r.press('KeyW');r.press('KeyG')
 for(let f=0;f<300&&!p.jump;f++)tick()
 assert.ok(p.jump)
 tick(30);tap('KeyJ');tick(60)
 assert.ok(p.crash>0)
 assert.deepEqual(byType('bail'),[['bail','Board missed the catch']])
 assert.equal(byType('trick').length,0)
 tick(120)
 assert.deepEqual([p.x,p.score,p.combo,p.jump,p.rail],[23.9,0,0,null,null])
}
const expectedPark=['Precision jump','Safety roll','Kong vault','Speed vault','Dash vault','Lazy vault',
 'Wall run','Tic tac','Wall climb','Cat leap','Underbar','Laché','Frontflip','Backflip','Sideflip',
 'Wall flip','Gainer','Cork']
assert.deepEqual(moves.map(m=>m.name),expectedPark)
for(const [index,m] of stations.entries()){
 const {r,p,tap,tick,byType,checkScore}=session(2,index)
 const key=parkKeys[m.id]
 r.press('KeyW');tick(220)
 assert.ok(p.ready&&p.next.id===m.id,m.name+' approach')
 tap(({Space:'Space',Shift:'ShiftLeft'})[key]||(/^\d$/.test(key)?'Digit':'Key')+key)
 tick()
 assert.ok(p.action?.timed&&p.action.id===m.id,m.name+' input')
 let peak=0,side=0,frames=0
 while(p.action&&frames<220){
  assert.ok(!p.on&&p.score===0,m.name+' scored early')
  peak=Math.max(peak,p.y);side=Math.max(side,lane-p.z)
  tick();frames++
 }
 assert.ok(Math.abs(frames/120-m.time)<.01,m.name+' duration')
 assert.ok(peak>.1,m.name+' motion')
 if(m.type==='wall')assert.ok(side>.75,m.name+' wall contact')
 if(m.type==='flat')assert.ok(peak>.85,m.name+' clearance')
 // The vault root follows the hips beneath the lifted feet. Check actual clearance in rig-test.mjs.
 assert.ok(p.on&&p.lastId===m.id&&p.station===index+1,m.name+' landing')
 assert.ok(Math.abs(p.x-m.x-m.out)<1e-6&&Math.abs(p.z-lane)<1e-6,m.name+' landing position')
 assert.equal(p.y,pierLevel(p.x),m.name)
 assert.deepEqual(byType('trick'),[['trick',m.name,m.pts]])
 assert.equal(byType('land').length,1)
 checkScore()
 tap('KeyR')
 assert.equal(p.station,index+1,m.name+' checkpoint')
 assert.equal(p.next,stations[index+1])
 assert.equal(p.y,0,m.name+' safe restart')
 assert.equal(p.action,null)
}
// A roll buffered during a vault earns a combo without consuming the next station.
{
 const {r,p,tap,tick,byType,checkScore}=session(2,2)
 r.press('KeyW');tap('KeyE')
 for(let f=0;f<300&&!(p.action?.t>.5);f++)tick()
 tap('ShiftLeft')
 for(let f=0;f<200&&p.action;f++)tick()
 assert.deepEqual(byType('trick').map(e=>e[1]),['Kong vault','Safety roll'])
 assert.equal(p.station,3)
 assert.equal(p.combo,2)
 checkScore()
}
{
 const {r,p,tap,tick,byType}=session(2)
 r.press('KeyW');r.press('KeyD');tap('KeyE')
 for(let f=0;f<400&&!p.crash;f++)tick()
 assert.ok(p.crash>0)
 r.blur();tick(100)
 assert.equal(byType('bail').length,1)
 assert.deepEqual([p.x,p.z,p.station,p.score],[beginPier,lane,0,0])
}
{
 const {r,p,tap,tick,byType,checkScore}=session(2)
 r.press('KeyW')
 for(let f=0;f<11500&&!p.done;f++){
  if(p.next&&p.next.x-p.x<4&&!p.action&&!p.queued)tap('KeyE')
  tick()
 }
 assert.equal(pierEnd-beginPier,340)
 assert.equal(stations.length,38)
 assert.ok(p.done&&p.station===stations.length&&p.x>=pierEnd&&p.x<pierEnd+.06)
 assert.deepEqual(byType('trick').map(e=>e[1]),stations.map(m=>m.name))
 checkScore()
 const finish=[p.x,p.score]
 tap('KeyE');tick(120)
 assert.deepEqual([p.x,p.score],finish)
 assert.equal(byType('clear').length,1)
}
console.log('Passed 15 skate moves, 2 bonus flips, 18 parkour moves, retries and pier finish')
const pop=r=>{r.press('Space');r.release('Space')}
const line=trial(0,(r,p,once)=>{
 if(p.x>=16.4)once(1,()=>pop(r))
 if(p.x>=29.7)once(2,()=>{pop(r);r.press('KeyG')})
 if(p.x>=40)once(3,()=>r.press('KeyJ'))
})
assert.ok(line.p.done&&line.labels.includes('Four stair Ollie')&&line.labels.includes('50–50 grind')&&line.labels.includes('Kickflip'))
const hill=trial(1,(r,p,once)=>{
 if(p.x>-65)once(1,()=>r.press('KeyO'))
 if(p.x>-21)once(2,()=>r.press('KeyJ'))
 if(p.x>3)once(3,()=>r.press('ShiftLeft'))
 if(p.x>15)once(4,()=>r.release('ShiftLeft'))
})
assert.ok(hill.p.done&&hill.labels.includes('Transfer Double kickflip')&&hill.labels.includes('Transfer Kickflip')&&hill.labels.includes('Nose manual'))
const spin=trial(0,(r,p,once,f)=>{if(f===121){pop(r);r.press('KeyQ')}},230)
assert.ok(Math.abs(spin.p.stance)>3.1)
const miss=trial(1,(r,p,once)=>{if(p.x>-77)once(1,()=>{r.release('KeyW');r.press('KeyS')});if(p.x> -68)once(2,()=>r.release('KeyS'))})
console.log('Line',line.p.score, line.labels,'Drop',hill.p.score,hill.labels,'Failed jump',miss.events.filter(e=>e[0]==='bail'))
assert.ok(miss.events.some(e=>e[0]==='bail')&&miss.p.x===-104)

// Continue through the old finish, retry the bridge, and cross the stripe once.
for(const route of [0,1]){
 const {r,p,tick,tap,byType}=session(route)
 r.press('KeyW')
 for(let i=0;i<4800&&p.x<215;i++)tick()
 assert(p.x>=215&&!p.done)
 tap('KeyR')
 assert.equal(p.x,204)
 r.press('KeyW')
 for(let i=0;i<5700&&!p.done;i++){
  if(p.x>267&&p.x<268&&!p.queue)tap('Digit7')
  tick()
 }
 assert(p.done&&p.x>=520&&p.x<520.1)
 assert(byType('trick').some(e=>e[1]==='Backflip'))
 assert.equal(byType('clear').length,1)
 assert.equal(byType('bail').length,0)
}
