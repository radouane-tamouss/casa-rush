import assert from 'node:assert/strict'
import {share,message,url} from './share.js'
let sent,copied
const clipboard={writeText:async t=>{copied=t}}
assert.equal(await share(18668,{share:async d=>{sent=d},clipboard}),'shared')
assert.deepEqual(sent,{title:'Casa Rush',text:message(18668),url})
assert(message(18668).includes('18,668'))
assert.equal(await share(5,{clipboard}),'copied');assert.equal(copied,message(5)+' '+url)
const fail=name=>async()=>{throw Object.assign(Error(),{name})}
copied=null
assert.equal(await share(5,{share:fail('AbortError'),clipboard}),'cancelled');assert.equal(copied,null)
assert.equal(await share(5,{share:fail('NotAllowedError'),clipboard}),'copied')
assert.equal(await share(5,{}),'failed')
console.log('Share tests passed')
