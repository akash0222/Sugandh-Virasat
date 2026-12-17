import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sharePage,products} from '../scripts/share-pages.mjs';
import {pageMeta} from '../src/page-meta.js';
const html=readFileSync('index.html','utf8');
test('all bundled products have matching static and client previews',()=>{
 const route=JSON.parse(readFileSync('vercel.json')).rewrites.find(r=>r.destination==='/catalogue/:code.html');
 const pattern=new RegExp('^'+route.source.split(':code')[1]+'$');
 assert.equal(products.length,24);
 assert.ok(!pattern.test('SV-099'));
 for(const p of products){
  assert.match(p.code,pattern);
  const page=sharePage(html,p),meta=pageMeta('product',p,'ready');
  assert.ok(page.includes('rel="canonical" href="'+meta.url+'"'));
  assert.equal(page.split(meta.image).length,3);
  assert.ok(page.includes('<title>'+meta.title+'</title>'));
  assert.ok(!page.includes('share/store.jpg'));
  assert.ok(page.includes(p.name+' · '+p.category+' — Loading available packs'));
 }
});
test('escape social metadata and exclude private imagery',()=>{
 const page=sharePage(html,{...products[0],name:'A & "B" <test>'});
 assert.ok(page.includes('A &amp; &quot;B&quot; &lt;test&gt;'));
 assert.equal(pageMeta('account').image,null);
 assert.equal(pageMeta('product',{...products[0],imageUrl:'https://example.org/rose.jpg'}).image,'https://example.org/rose.jpg');
});
