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
 assert.deepEqual(settings.rewrites,[{source:"/product-sitemap.xml",destination:"https://sugandh-virasat.onrender.com/api/product-sitemap.xml"},
  {source:"/api/:path*",destination:"https://sugandh-virasat.onrender.com/api/:path*"},
  {"source": "/product/:code(SV-00[1-9]|SV-01[0-9]|SV-020|SV-AG-00[12]|SV-RW-001|SV-DB-001)", "destination": "/catalogue/:code.html"},
  {source:"/product/:code",destination:"/index.html"},
  {"source": "/:help([dD][oO][cC][sS])", "destination": "/docs.html"},
  {"source": "/:page(home|shop|wishlist|my-orders|account|gallery|about|contact|enquiry|cart|admin|shipping-policy|return-policy|privacy-policy|track-order)", "destination": "/index.html"}]);
});
