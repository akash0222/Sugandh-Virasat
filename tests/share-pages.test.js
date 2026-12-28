import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sharePage,products} from '../scripts/share-pages.mjs';
import {pageMeta} from '../src/page-meta.js';
const html=readFileSync('index.html','utf8');
test('all bundled products have matching static and client previews',()=>{
 const route=JSON.parse(readFileSync('vercel.json')).routes.find(r=>r.dest==='/catalogue/$1.html');
 const pattern=new RegExp('^'+route.src.slice('/product/'.length)+'$');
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

test('static public metadata, navigation and sitemap agree with the client',async()=>{
 const {publicPage,privatePage}=await import('../scripts/share-pages.mjs');
 const {publicDescriptions,origin}=await import('../src/page-meta.js');
 const sitemap=readFileSync('public/sitemap.xml','utf8');
 const links=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match=>match[1]);
 assert.deepEqual(links.sort(),[origin+'/',...Object.keys(publicDescriptions).map(page=>origin+'/'+page)].sort());
 const descriptions=new Set();
 for(const page of Object.keys(publicDescriptions)){
  const source=publicPage(html,page),meta=pageMeta(page);
  assert.equal(meta.url,origin+'/'+page);
  assert.ok(source.includes('rel="canonical" href="'+meta.url+'"'));
  assert.ok(source.includes('property="og:url" content="'+meta.url+'"'));
  assert.ok(source.includes('<title>'+meta.title+'</title>'));
  assert.ok(source.includes('name="description" content="'+meta.description+'"'));
  assert.ok(source.includes('<h1>'+meta.title.split(' | ')[0]+'</h1>'));
  assert.equal(meta.navigation.itemListElement[1].item,meta.url);
  descriptions.add(meta.description);
 }
 assert.equal(descriptions.size,Object.keys(publicDescriptions).length);
 const hidden=privatePage(html);
 assert.match(hidden,/name="robots" content="noindex,nofollow"/);
 assert.doesNotMatch(hidden,/rel="canonical"|property="og:|id="sv-intro"/);
});
