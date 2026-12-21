import test from 'node:test';
import assert from 'node:assert/strict';
import {cssForRoute} from '../scripts/route-styles.mjs';
test('route CSS only removes positively scoped irrelevant selectors',()=>{
 const css='.site:not(.sv-admin){color:green}.sv-detail h1,.sv-home-campaign h1{color:gold}.sv-cart-page{color:red}:is(.sv-detail,.hero-copy){display:grid}[data-example=".sv-detail"]{opacity:1}@media(max-width:800px){.sv-detail{padding:5px}.sv-home-campaign{padding:10px}}@keyframes fade{from{opacity:0}to{opacity:1}}';
 const home=cssForRoute(css,'home');
 assert.ok(home.includes('.site:not(.sv-admin)'));
 assert.ok(home.includes('.sv-home-campaign h1{color:gold}'));
 assert.ok(!home.includes('.sv-cart-page'));
 assert.ok(!home.includes('.sv-detail h1'));
 assert.ok(home.includes(':is(.sv-detail,.hero-copy)'));
 assert.ok(home.includes('[data-example=".sv-detail"]'));
 assert.ok(home.includes('@media(max-width:800px){.sv-home-campaign{padding:10px}}'));
 assert.ok(home.includes('@keyframes fade{from{opacity:0}to{opacity:1}}'));
 const product=cssForRoute(css,'product');
 assert.ok(product.includes('.sv-detail h1{color:gold}'));
 assert.ok(!product.includes('.sv-home-campaign'));
 assert.ok(product.includes('.site:not(.sv-admin)'));
});
test('unclassifiable selectors and cascade order are retained',()=>{
 const css='.example{color:red}.sv-detail{color:blue}.example{color:green}.example:has(.sv-cart-page){color:gold}.example\\.sv-detail{color:black}';
 assert.equal(cssForRoute(css,'home'),'.example{color:red}.example{color:green}.example:has(.sv-cart-page){color:gold}.example\\.sv-detail{color:black}');
 assert.throws(()=>cssForRoute(css,'admin'),/Unsupported/);
});

test('admin-only and packaging routes do not add public initial CSS, but negated admin scope stays',()=>{
 const css='.sv-admin-site .site-header{display:none}.site:not(.sv-admin-site) .site-header{display:flex}.gallery-card{padding:8px}.sv-collection-heading{display:grid}.sv-home-campaign{padding:12px}';
 const home=cssForRoute(css,'home');
 assert.equal(home,'.site:not(.sv-admin-site) .site-header{display:flex}.sv-home-campaign{padding:12px}');
 assert.equal(cssForRoute(css,'product'),'.site:not(.sv-admin-site) .site-header{display:flex}');
});

test('homepage omits catalogue-only card rules but product recommendations retain them',()=>{
 const css='.sv-tile .tile-packs{display:flex}.sv-signature-card{display:grid}.tile-price,.hero-copy{color:green}.site:not(.sv-tile){color:red}';
 assert.equal(cssForRoute(css,'home'),'.sv-signature-card{display:grid}.hero-copy{color:green}.site:not(.sv-tile){color:red}');
 const product=cssForRoute(css,'product');
 assert.equal(product,'.sv-tile .tile-packs{display:flex}.tile-price{color:green}.site:not(.sv-tile){color:red}');
});
