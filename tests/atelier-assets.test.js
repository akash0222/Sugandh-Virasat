import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url));
test('original atelier photographs are optimized local WebP files',()=>{
 for(const name of ['hero','hero-mobile','heritage','collection']){
  const photo=read('public/campaign/atelier-'+name+'.webp');
  assert.equal(photo.toString('ascii',0,4),'RIFF');
  assert.equal(photo.toString('ascii',8,12),'WEBP');
  assert.ok(photo.length<180_000,name+' must remain below 180 KB');
 }
});
test('storefront uses responsive, illustrative campaign photos without changing product source',()=>{
 const main=read('src/main.jsx').toString();
 assert.match(main,/import "\.\/atelier-storefront\.css"/);
 assert.match(main,/palace-hero-mobile\.webp 768w/);
 assert.match(main,/atelier-heritage\.webp/);
 const packaging=read('src/Packaging.jsx').toString();
 assert.match(main,/import\("\.\/Packaging\.jsx"\)/);
 assert.match(main,/<Packaging photoCodes=\{photoCodes\}/);
 assert.match(packaging,/atelier-collection\.webp/);
 assert.match(main,/Some imagery is AI-generated/);
 assert.doesNotMatch(main+packaging,/>Illustrative campaign<|>Illustrative collection imagery<|>ILLUSTRATIVE CONCEPT<|>PACKAGING CONCEPT</);
 assert.match(main,/ScentEditorial category=\{selected\.category\}/);
 assert.match(main,/<ProductVisual product=\{p\} photoCodes=\{photoCodes\}/);
 assert.match(read('src/CustomerAccount.jsx').toString(),/atelier-collection\.webp/);
 assert.match(read('src/Campaign.jsx').toString(),/promo-atelier-art/);
});


test('reference-inspired photographs are local responsive WebP assets',()=>{
 for(const name of ['hero','hero-mobile','attar','gulab','dhoop','agarbatti']){
  const photo=read('public/campaign/palace-'+name+'.webp');
  assert.equal(photo.toString('ascii',0,4),'RIFF');
  assert.equal(photo.toString('ascii',8,12),'WEBP');
  assert.ok(photo.length<(name==='hero'?220_000:100_000),name+' exceeds image budget');
 }
});
