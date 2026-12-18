import assert from 'node:assert/strict';
import {launchChecks} from '../api/launch-checks.js';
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
  const config=await (await read(origin+'/api/storefront-config')).json();
  assert.ok(config?.shipping&&config?.policies,'Storefront configuration incomplete');
  const home=await (await read(origin)).text();
  assert.match(home,/id="root"/);
  const uniqueCodes=new Set(items.map(p=>p.code));
  assert.equal(uniqueCodes.size,items.length,'Duplicate product codes');
  assert.ok(items.every(p=>typeof p.code==='string'&&p.code.trim()&&typeof p.name==='string'&&p.name.trim()),'Catalogue product name or code missing');
  const authConfig=await (await read(origin+'/api/customer/config')).json();
  assert.equal(typeof authConfig.emailEnabled,'boolean','Customer sign-in configuration unavailable');
  console.log('Email provider configured:',authConfig.emailEnabled);
  const report=launchChecks({items,config,auth:authConfig});
  console.log('Orderable products:',report.products,'Available packs:',report.packs);
  for(const check of report.checks.filter(c=>!c.ok))console.log((check.required?'::warning::':'Optional: ')+check.title+' — '+check.detail);
  const [robots,siteMap,productMap]=await Promise.all(['/robots.txt','/sitemap.xml','/product-sitemap.xml'].map(async path=>(await read(origin+path)).text()));
  assert.ok(robots.includes(origin+'/product-sitemap.xml')&&robots.includes(origin+'/sitemap.xml'),'Crawler sitemap links missing');
  assert.ok(siteMap.includes('<loc>'+origin+'/</loc>'),'Homepage missing from sitemap');
  const urls=new Set([...productMap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]));
  const missing=items.filter(p=>!urls.has(origin+'/product/'+p.code));
  if(missing.length||urls.size!==items.length)console.log('::warning::Product sitemap and catalogue differ. Check again after the sitemap cache expires.');
  const categories=new Map(items.map(p=>[p.category,p.code]));
  for(const code of categories.values()){
   const html=await (await read(origin+'/product/'+encodeURIComponent(code))).text();
   assert.match(html,/id="root"/,'Product page shell missing');
  }
  console.log('Verified both revisions, API proxy, store configuration, home, product routes and sitemaps.',items.length,'products,',categories.size,'categories,',urls.size,'sitemap entries.');
  break;
 }catch(error){
  console.log(error.message.slice(0,150));
  if(Date.now()>=deadline)throw error;
  await delay(20000);
 }
}
