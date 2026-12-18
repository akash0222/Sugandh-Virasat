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
const start=Date.now();
const deadline=start+420000;
let requested=false;
for(;;){
 try{
  const health=await read(backend+'/api/health');
  assert.equal((await health.json()).ok,true);
  const revision=health.headers.get('x-store-revision');
  // Optional fallback only for a healthy service still on an older revision.
  if(revision!==expected&&!requested&&Date.now()-start>180000&&process.env.RENDER_DEPLOY_HOOK_URL){
   requested=true;
   let hook;
   try{hook=new URL(process.env.RENDER_DEPLOY_HOOK_URL)}catch{throw Error('Invalid deploy hook configuration')}
   if(hook.origin!=='https://api.render.com'||hook.pathname!=='/deploy/srv-dcciesmc6qcc73drqgk0')throw Error('Incorrect deploy hook configuration');
   const result=await fetch(hook,{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000)}).catch(()=>null);
   console.log(result?.ok?'Requested Render fallback deploy':'Render fallback request failed');
  }
  assert.equal(revision,expected,'Render revision mismatch');
  const frontend=await read(origin+'/store-revision.txt?release='+expected);
  assert.ok((await frontend.text()).trim()===expected,'Vercel revision mismatch');
  const proxy=await read(origin+'/api/health');
  assert.equal(proxy.headers.get('x-store-revision'),expected,'Storefront API revision mismatch');
  assert.equal((await proxy.json()).ok,true);
  const {items}=await (await read(origin+'/api/products')).json();
  assert.ok(Array.isArray(items)&&items.length,'Catalogue empty');
  assert.ok((await (await read(origin+'/api/storefront-config')).json()) instanceof Object);
  const home=await (await read(origin)).text();
  assert.match(home,/id="root"/);
  const uniqueCodes=new Set(items.map(p=>p.code));
  assert.equal(uniqueCodes.size,items.length,'Duplicate product codes');
  assert.ok(items.every(p=>typeof p.code==='string'&&p.code.trim()&&typeof p.name==='string'&&p.name.trim()),'Catalogue product name or code missing');
  const authConfig=await (await read(origin+'/api/customer/config')).json();
  assert.equal(typeof authConfig.emailEnabled,'boolean','Customer sign-in configuration unavailable');
  console.log('Email provider configured:',authConfig.emailEnabled);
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
