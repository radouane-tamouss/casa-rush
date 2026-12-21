import assert from 'node:assert/strict'
import {createController} from './controller.js'
import {ride} from './ride.js'

const pad = {mapping:'standard', index:0, id:'mock', connected:true,
  buttons:Array.from({length:16}, () => ({value:0, pressed:false})), axes:[0,0,0,0]}
let ms = 0, paused = false, denied = false
const events = [], game = ride(() => {}), {p, held} = game
const poll = createController(code => {
  events.push(code)
  if (code === 'Escape') { paused = !paused; game.blur() }
  else game.press(code)
}, game.release, () => {
  if (denied) throw Error('unavailable')
  return [null,pad]
}, () => ms)

function sample(buttons = [], right = [0,0], left = [0,0], delay = 16) {
  ms += delay
  pad.axes = [...left,...right]
  pad.buttons.forEach((b,i) => { b.pressed = buttons.includes(i) })
  poll(p, paused)
}
const up = [0,-1], down = [0,1], left = [-1,0], right = [1,0]

game.press('KeyD')
sample()
assert.ok(held.has('KeyD')) // untouched keyboard
game.release('KeyD')
sample([0],[0,0],[-1,-1])
assert.deepEqual([...held],['KeyW','KeyA'])
sample([0,1],[0,0],[0,-1])
assert.deepEqual([...held],['KeyS'])
sample([0,6])
pad.connected = false
sample()
assert.equal(held.size, 0)
pad.connected = true
sample([7])
assert.ok(held.has('KeyY'))
denied = true
sample()
assert.equal(held.size, 0)
denied = false

for (const [from,to,key] of [[down,up,'Space'],[up,down,'KeyN'],[down,left,'KeyJ'],
  [down,right,'KeyK'],[up,left,'KeyU'],[up,right,'KeyL']]) {
  game.reset()
  sample()
  sample([], from)
  sample()
  sample([], to)
  sample([], to)
  assert.equal(events.at(-1), key)
  assert.equal(p.prep.code, key === 'Space' ? null : key)
  for (let i=0;i<28;i++) game.step(1/120)
  assert.ok(!p.on)
  assert.equal(held.size, 0)
}
sample()
game.reset()
sample([],down)
sample([],down,[0,0],260)
assert.ok(held.has('KeyZ'))
sample()
sample([],up,[0,0],200)
assert.equal(p.prep,null) // slow reversal does not trigger ollie
sample([],up,[0,0],240)
assert.ok(held.has('ShiftLeft'))
sample([9])
sample([9])
assert.equal(paused,true)
assert.equal(held.size,0)
sample([14])
assert.equal(events.at(-1),'Home')
sample([9,14])
assert.equal(paused,false)
sample([14])
assert.equal(held.has('Digit4'),false)
game.reset(2)
for (const [dir,key] of [[up,'Digit4'],[down,'Digit5'],[left,'Digit6'],[right,'Digit7']]) {
  sample()
  const count = events.length
  sample([],dir)
  sample([],dir)
  assert.deepEqual(events.slice(count), [key])
}
sample([0,3])
assert.deepEqual([...held],['KeyW','KeyE'])
sample([4,5,6,7,11])
assert.deepEqual([...held],['KeyJ','KeyK','KeyL','KeyU','Digit8'])
console.log('Controller tests passed')
