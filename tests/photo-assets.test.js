import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,statSync} from "node:fs";
import {join} from "node:path";

const root=new URL("../public/products/",import.meta.url);
const manifest=JSON.parse(readFileSync(new URL("manifest.json",root),"utf8"));

test("all twenty catalogue concepts have valid, distinct product image files",()=>{
 assert.equal(manifest.version,1);
 assert.equal(manifest.codes.length,20);
 assert.equal(new Set(manifest.codes).size,20);
 for(let n=1;n<=20;n++){
  const code="SV-"+String(n).padStart(3,"0");
  assert(manifest.codes.includes(code),"Manifest missing "+code);
  const filename=new URL(code+".webp",root);
  const buffer=readFileSync(filename);
  assert(buffer.length>5000,code+" image unexpectedly short");
  assert.equal(buffer.toString("ascii",0,4),"RIFF",code+" is not WebP RIFF");
  assert.equal(buffer.toString("ascii",8,12),"WEBP",code+" is not WebP");
 }
});
