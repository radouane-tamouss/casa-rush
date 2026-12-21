import assert from 'node:assert/strict'
import {sprint,fences} from './sprint.js'
for(let miss=0;miss<=fences.length;miss++){
 const r=sprint(),p=r.p
 r.action()
 let wait=0,falls=0
 for(let i=0;i<5000&&p.state!=='result';i++){
  if(r.cue()&&p.gate<miss&&++wait===18){r.action();wait=0}
  if(p.state==='fall'){falls++;r.action()}
  r.step(1/120)
  assert(Number.isFinite(p.y))
 }
 assert.equal(p.state,'result')
 assert.equal(p.gate,miss)
 if(miss<fences.length){assert(falls>=175);assert.equal(p.failed,miss)}
 else assert.equal(p.score,6950)
 r.action()
 assert.equal(p.state,'run')
 assert.equal(p.gate+p.score+p.fall,0)
}
console.log('14 collision and retry cases plus a perfect finish passed')
