import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

test("Vercel packages static frontend only rather than every api helper as a function",()=>{
 const settings=JSON.parse(readFileSync(new URL("../vercel.json",import.meta.url),"utf8"));
 assert.equal(settings.builds.length,1);
 assert.equal(settings.builds[0].use,"@vercel/static-build");
 assert.equal(settings.builds[0].config.distDir,"dist");
 assert.equal(settings.builds.some(b=>b.src.startsWith("api/")),false);
});
test("frontend continues to call same-origin API via external Render rewrite",()=>{
 const settings=JSON.parse(readFileSync(new URL("../vercel.json",import.meta.url),"utf8"));
 const {routes}=settings;
 const resolve=path=>routes.find(r=>r.dest&&new RegExp('^'+r.src+'$').test(path));
 assert.equal(resolve('/api/health').dest,'https://sugandh-virasat.onrender.com/api/$1');
 assert.equal(resolve('/product-sitemap.xml').dest,'https://sugandh-virasat.onrender.com/api/product-sitemap.xml');
 for(const path of ['/DOCS','/docs','/Docs'])assert.equal(resolve(path).dest,'/docs.html');
 for(const path of ['/shop','/gallery','/contact','/about','/shipping-policy','/return-policy','/privacy-policy'])assert.equal(resolve(path).dest,'/pages/$1.html');
 for(const path of ['/cart','/my-orders','/account','/admin','/track-order','/wishlist'])assert.equal(resolve(path).dest,'/pages/private.html');
 assert.equal(resolve('/enquiry').dest,'/pages/contact.html');
 for(const path of ['/home','/product/OTHER'])assert.equal(resolve(path).dest,'/index.html');
 assert.equal(routes.at(-2).handle,'filesystem');
 assert.deepEqual(resolve('/missing'),{src:'/.*',dest:'/404.html',status:404});
 assert.equal(routes[0].headers['X-Content-Type-Options'],'nosniff');
});
