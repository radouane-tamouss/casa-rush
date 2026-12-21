import assert from 'node:assert/strict'
const store={}
globalThis.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}}
const {scoreRun,clock,LENGTH}=await import('./run.js')
const run=scoreRun()
assert(!run.step(10,100)&&run.left===LENGTH,'clock waits for the first push')
function play(score){
 run.reset();run.start()
 let ends=0
 for(let i=0;i<LENGTH*120+240;i++)if(run.step(1/120,score))ends++
 assert.equal(ends,1);assert.equal(run.state,'over');assert.equal(run.left,0)
}
play(400);assert.equal(run.rank,0)
play(900);assert.equal(run.rank,0)
play(600);assert.equal(run.rank,1)
play(0);assert.equal(run.rank,-1)
for(const n of [1000,800,700])play(n)
assert.deepEqual(run.top,[1000,900,800,700,600])
play(100);assert.equal(run.rank,-1)
assert.deepEqual(scoreRun().top,run.top,'scores survive a reload')
assert.equal(clock(90),'1:30');assert.equal(clock(9.2),'0:10');assert.equal(clock(0),'0:00')
console.log('Score run tests passed')
