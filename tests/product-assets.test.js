import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";

test("every fragrance product has a bundled WebP image",()=>{
 const manifest=JSON.parse(readFileSync(resolve("public/products/manifest.json"),"utf8"));
 const codes=Array.from({length:10},(_,i)=>"SV-"+String(i+1).padStart(3,"0"));
 assert.equal(manifest.version,1);
 assert.deepEqual(manifest.codes,codes);
 for(const code of codes){
  const bytes=readFileSync(resolve("public/products",code+".webp"));
  assert(bytes.length>20_000,code+" image missing or unusually small");
  assert.equal(bytes.toString("ascii",0,4),"RIFF",code);
  assert.equal(bytes.toString("ascii",8,12),"WEBP",code);
 }
 const sprite=readFileSync(resolve("public/products/attar-photo-sprite.webp"));
 assert.equal(sprite.toString("ascii",8,12),"WEBP");
});
