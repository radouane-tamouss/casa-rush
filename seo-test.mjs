import assert from 'node:assert/strict'
import {url,pages,render,sitemap} from './seo.mjs'
for(const name of pages){
 const html=render(name)
 assert(html.includes('<link rel="canonical" href="'+url+name+'">'),name)
 assert.equal(html.match(/<h1>/g).length,1)
 assert(html.includes('href="/"'))
 assert(!html.includes('undefined'),name)
 assert(sitemap('2026-01-01').includes('<loc>'+url+name+'</loc>'))
}
assert(render('how-to-play').includes('Kickflip')&&render('how-to-play').includes('Cork'))
console.log('Search page tests passed')
