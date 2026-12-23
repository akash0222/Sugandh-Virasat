import assert from 'node:assert/strict';
import {readFile,appendFile} from 'node:fs/promises';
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
const monitor=process.env.GITHUB_EVENT_NAME==='schedule';
const start=Date.now();
const deadline=start+(monitor?180000:420000);
let requested=false;
let explainedMissingHook=false;
for(;;){
 try{
  // Diagnose the two hosts independently so a stale Render revision does not hide a failed Vercel release.
  const [backendResult,frontendResult]=await Promise.allSettled([read(backend+'/api/health'),read(origin+'/store-revision.txt?release='+expected)]);
  const frontendText=frontendResult.status==='fulfilled'?(await frontendResult.value.text()).trim():null;
  const frontendRevision=/^[a-f0-9]{40}$/.test(frontendText||'')?frontendText:null;
  const health=backendResult.status==='fulfilled'?backendResult.value:null;
  const backendText=health?.headers.get('x-store-revision');
  const revision=/^[a-f0-9]{40}$/.test(backendText||'')?backendText:null;
  console.log('Release revisions:',JSON.stringify({expected,frontend:frontendRevision,backend:revision}));
  if(backendResult.status==='rejected')throw backendResult.reason;
  assert.equal((await health.json()).ok,true);
  // Optional fallback only for a healthy service still on an older revision.
  if(!monitor&&frontendRevision===expected&&revision&&revision!==expected&&!requested&&Date.now()-start>120000&&process.env.RENDER_DEPLOY_HOOK_URL){
   requested=true;
   let hook;
   try{hook=new URL(process.env.RENDER_DEPLOY_HOOK_URL)}catch{throw Error('Invalid deploy hook configuration')}
   if(hook.origin!=='https://api.render.com'||hook.pathname!=='/deploy/srv-dcciesmc6qcc73drqgk0')throw Error('Incorrect deploy hook configuration');
   const result=await fetch(hook,{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000)}).catch(()=>null);
   console.log(result?.ok?'Requested Render fallback deploy':'Render fallback request failed');
  }
  if(!monitor&&revision!==expected&&!explainedMissingHook&&Date.now()-start>180000&&!process.env.RENDER_DEPLOY_HOOK_URL){
   explainedMissingHook=true;console.log('::warning::Render is still on an older revision and RENDER_DEPLOY_HOOK_URL is not configured. Verify the Git integration or manually deploy the expected main revision in Render.');
  }
  if(explainedMissingHook&&process.env.GITHUB_STEP_SUMMARY&&Date.now()>=deadline&&revision!==expected){
   await appendFile(process.env.GITHUB_STEP_SUMMARY,[
    '### Render deployment needs attention',
    'Expected `'+expected+'` · Render `'+(revision||'unknown')+'` · Vercel `'+(frontendRevision||'unknown')+'`',
    'Check [Render deployments](https://dashboard.render.com/web/srv-dcciesmc6qcc73drqgk0) for the latest main commit. Once live, rerun this job.',
    'For automatic recovery, save the service deploy hook as `RENDER_DEPLOY_HOOK_URL` under [Actions secrets](https://github.com/akash0222/Sugandh-Virasat/settings/secrets/actions). Keep the URL private.',
    ''
   ].join('\n\n'));
  }
  assert.equal(revision,expected,'Render revision mismatch');
  assert.equal(frontendRevision,expected,'Vercel revision mismatch');
  const proxy=await read(origin+'/api/health');
  assert.equal(proxy.headers.get('x-store-revision'),expected,'Storefront API revision mismatch');
  assert.equal((await proxy.json()).ok,true);
  const {items}=await (await read(origin+'/api/products')).json();
  assert.ok(Array.isArray(items)&&items.length,'Catalogue empty');
  const config=await (await read(origin+'/api/storefront-config')).json();
  assert.ok(config?.shipping&&config?.policies,'Storefront configuration incomplete');
  const home=await (await read(origin)).text();
  assert.match(home,/id="root"/);
  for(const path of ["/docs","/DOCS"])assert.ok((await (await read(origin+path)).text()).includes("<h1>Shopping help</h1>"),"Shopping help missing at "+path);
  // A deployed build must deliver the responsive campaign assets, not the SPA fallback.
  for(const [path,type] of [['/campaign/palace-hero-mobile-640.avif','image/avif'],['/campaign/atelier-heritage-480.webp','image/webp'],['/campaign/atelier-heritage-768.webp','image/webp']]){
   const asset=await read(origin+path);
   assert.ok(asset.headers.get('content-type')?.startsWith(type),'Campaign media type mismatch: '+path);
   assert.ok((await asset.arrayBuffer()).byteLength>0,'Campaign media is empty: '+path);
  }
  // Check bundled galleries only when the live listing still matches their identity.
  // Merchant-provided photos and newly created products remain independent.
  const manifest=JSON.parse(await readFile(new URL('../public/products/gallery-manifest.json',import.meta.url),'utf8'));
  const galleryPaths=[];
  let matchedGalleries=0;
  for(const item of items){
   const listing=manifest[item.code];
   if(!listing||listing.name!==item.name||listing.category!==item.category)continue;
   matchedGalleries++;
   assert.equal(listing.views.length,3,'Unexpected bundled gallery view count: '+item.code);
   galleryPaths.push('/products/'+item.code+'.webp',...listing.views.map(view=>'/products/gallery/'+item.code+'-'+view+'.webp'));
  }
  for(let i=0;i<galleryPaths.length;i+=8){
   await Promise.all(galleryPaths.slice(i,i+8).map(async path=>{
    const asset=await fetch(origin+path,{method:'HEAD',cache:'no-store',signal:AbortSignal.timeout(20000)});
    assert.ok(asset.ok&&asset.headers.get('content-type')?.startsWith('image/'),'Gallery asset unavailable: '+path);
   }));
  }
  console.log('Verified bundled galleries:',matchedGalleries,'products,',galleryPaths.length,'image URLs.');
  const uniqueCodes=new Set(items.map(p=>p.code));
  assert.equal(uniqueCodes.size,items.length,'Duplicate product codes');
  assert.ok(items.every(p=>typeof p.code==='string'&&p.code.trim()&&typeof p.name==='string'&&p.name.trim()),'Catalogue product name or code missing');
  const authConfig=await (await read(origin+'/api/customer/config')).json();
  assert.equal(typeof authConfig.emailEnabled,'boolean','Customer sign-in configuration unavailable');
  assert.equal(typeof authConfig.googleEnabled,'boolean','Google sign-in configuration unavailable');
  assert.ok(authConfig.googleEnabled||authConfig.emailEnabled,'No customer sign-in provider configured');
  if(authConfig.googleEnabled)assert.ok(typeof authConfig.googleClientId==='string'&&authConfig.googleClientId.trim(),'Google client configuration missing');
  const [customerSession,adminSession]=await Promise.all(['/api/customer/session','/api/admin/session'].map(path=>fetch(origin+path,{signal:AbortSignal.timeout(30000),cache:'no-store',redirect:'error'})));
  assert.equal(customerSession.status,401,'Anonymous customer session must be rejected');
  assert.equal(adminSession.status,401,'Anonymous admin session must be rejected');
  console.log('Customer sign-in provider configuration:',JSON.stringify({google:authConfig.googleEnabled,email:authConfig.emailEnabled}));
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
  if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,[
   '### Production verified',
   'Vercel, Render and the API proxy match `'+expected+'`.',
   items.length+' products · '+categories.size+' categories · '+galleryPaths.length+' image checks · '+urls.size+' sitemap entries',
   (monitor?'Scheduled read-only check':requested?'Render fallback attempted':'Release check')+' · '+Math.ceil((Date.now()-start)/1000)+' seconds',
   ''
  ].join('\n\n'));
  break;
 }catch(error){
  console.log(error.message.slice(0,150));
  if(Date.now()>=deadline){
   if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,
    '### Production verification failed\n\nExpected `'+expected+'`. Check the failed assertion and both host revisions in the job log.\n');
   throw error;
  }
  await delay(20000);
 }
}
