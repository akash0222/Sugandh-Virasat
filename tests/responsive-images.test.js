import {test} from 'node:test';
import assert from 'node:assert/strict';
import {localImageProps} from '../src/responsive-images.js';
test('bundled images have responsive variants',()=>assert.deepEqual(localImageProps('/products/SV-001.webp','45vw'),{srcSet:'/products/responsive/SV-001-240.webp 240w, /products/responsive/SV-001-360.webp 360w, /products/responsive/SV-001-480.webp 480w',sizes:'45vw'}));
test('external and unknown images retain original URLs',()=>{for(const url of ['https://example.com/products/SV-001.webp','/products/TEST.webp','',null])assert.deepEqual(localImageProps(url,'45vw'),{})});
test('gallery rail and cart offer small images without changing the main viewer',()=>{
 for(const size of ['56px','68px','(max-width: 760px) 54px, 68px'])assert.match(localImageProps('/products/gallery/SV-001-angle.webp',size).srcSet,/SV-001-angle-112.webp 112w/);
 assert.deepEqual(localImageProps('https://example.org/photo.webp','56px'),{});
});

import {viewerImageProps} from '../src/responsive-images.js';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {productConceptGallery} from '../src/catalogue-media.js';
test('main viewer offers bundled originals at their actual widths without inflating thumbnail downloads',async()=>{
 const manifest=JSON.parse(readFileSync('public/products/gallery-manifest.json'));
 for(const [code,listing] of Object.entries(manifest)){
  for(const url of productConceptGallery({...listing,code})){
   const {width}=await sharp('public'+url).metadata();
   assert.equal(viewerImageProps(url,false).srcSet.includes(url+" "),false);
   const source=viewerImageProps(url,true).srcSet.split(', ').at(-1);
   assert.ok(source.endsWith(' '+width+'w'),url);
   assert.equal(source.startsWith(url+' '),width>480);
   assert.equal(localImageProps(url,'68px').srcSet.includes(url+' '),false);
  }
 }
 assert.deepEqual(viewerImageProps('https://example.org/image.jpg'),{});
});
