import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';

const origin='https://sugandhvirasat.vercel.app';
const backend='https://sugandh-virasat.onrender.com';
const expected=process.env.GITHUB_SHA;
assert.match(expected||'',/^[a-f0-9]{40}$/);
async function read(url){
 const response=await fetch(url,{signal:AbortSignal.timeout(65000),cache:'no-store'});
 assert.ok(response.ok,new URL(url).pathname+' returned '+response.status);
 return response;
}
const deadline=Date.now()+420000;
for(;;){
 try{
  const health=await read(backend+'/api/health');
  assert.equal((await health.json()).ok,true);
  assert.equal(health.headers.get('x-store-revision'),expected,'Render revision mismatch');
  const proxy=await read(origin+'/api/health');
  assert.equal(proxy.headers.get('x-store-revision'),expected,'Storefront API revision mismatch');
  assert.equal((await proxy.json()).ok,true);
  const {items}=await (await read(origin+'/api/products')).json();
  assert.ok(Array.isArray(items)&&items.length,'Catalogue empty');
  assert.ok((await (await read(origin+'/api/storefront-config')).json()) instanceof Object);
  const home=await (await read(origin)).text();
  assert.match(home,/id="root"/);
  const code=encodeURIComponent(items[0].code);
  await read(origin+'/product/'+code);
  await read(origin+'/product-sitemap.xml');
  console.log('Verified Render, API proxy, catalogue, settings, home, product and sitemap.',items.length,'products');
  break;
 }catch(error){
  console.log(error.message.slice(0,150));
  if(Date.now()>=deadline)throw error;
  await delay(20000);
 }
}
