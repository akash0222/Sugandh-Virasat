import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lifestyleProducts} from '../api/lifestyle-catalogue.js';
import {productNotes} from '../src/storefront.js';
import {storefrontMedia,lifestyleConcept} from '../src/catalogue-media.js';
import {localImageProps} from '../src/responsive-images.js';
import {checks} from '../src/catalogue-review.js';
test('each lifestyle listing has a matching WebP and responsive sizes',()=>{
 for(const p of lifestyleProducts){
  const url=lifestyleConcept(p);
  assert.equal(url,'/products/'+p.code+'.webp');
  assert.equal(readFileSync('public'+url).toString('ascii',8,12),'WEBP');
  assert.match(localImageProps(url,'45vw').srcSet,/480w/);
  assert.equal(lifestyleConcept({...p,name:'Other'}),null);
  assert.ok(productNotes(p).includes(p.sizes[0].split(" ")[0]));
  assert.equal(productNotes({...p,description:'Merchant copy'}),'Merchant copy');
 }
});
test('search thumbnails stay editable but are excluded from the storefront',()=>{
 const p={imageUrl:'https://encrypted-tbn0.gstatic.com/images?q=abc'};
 assert.ok(checks['Missing photos'](p));
 assert.ok(checks['Search thumbnails'](p));
 const imageUrl='https://example.org/cover.webp';
 assert.deepEqual(storefrontMedia({...p,gallery:[imageUrl,imageUrl]}),{imageUrl,gallery:[]});
 assert.deepEqual(storefrontMedia({imageUrl,gallery:[p.imageUrl]}),{imageUrl,gallery:[]});
});

test('all active catalogue concepts have unique, bounded and listing-specific generated gallery views',async()=>{
 const {productConceptGallery}=await import('../src/catalogue-media.js');
 const {starterFragrances}=await import('../api/starter-catalogue.js');
 const {additionalFragrances}=await import('../api/expanded-catalogue.js');
 const all=[...starterFragrances,...additionalFragrances,...lifestyleProducts];
 const seen=new Set();
 for(const p of all){
  const views=productConceptGallery(p);
  assert.equal(views.length,4,p.code+' must have four gallery views');
  assert.equal(views[0],'/products/'+p.code+'.webp');
  assert.deepEqual(productConceptGallery({...p,name:'Different listing'}),[]);
  assert.deepEqual(productConceptGallery({...p,category:'Different category'}),[]);
  for(const url of views){
   assert.ok(!seen.has(url),url+' must not be reused between listings');
   seen.add(url);
   const bytes=readFileSync('public'+url);
   assert.equal(bytes.toString('ascii',8,12),'WEBP');
   assert.ok(bytes.length<256000,url+' exceeds image size budget');
   assert.match(localImageProps(url,'60vw').srcSet,/480w/);
  }
 }
});
