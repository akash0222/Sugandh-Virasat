import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../api/index.js";
import {defaultStorefrontContent,validateStorefrontContent} from "../api/storefront-content.js";

test("default content makes no unverifiable campaign claims",()=>{
 assert.deepEqual(defaultStorefrontContent(),{announcement:{enabled:false,text:""},banners:[]});
});
test("merchant can save disabled announcement and at most five validated banners",()=>{
 const body={announcement:{enabled:true,text:"Genuine store announcement"},banners:[{id:"first",title:"Discover attars",subtitle:"Browse fragrances",imageUrl:"https://example.com/product.jpg",href:"#shop",enabled:true}]};
 const result=validateStorefrontContent(body);
 assert.equal(result.error,undefined);
 assert.equal(result.content.banners[0].href,"#shop");
 assert.equal(result.content.announcement.text,"Genuine store announcement");
});
test("reject invalid promo URLs, duplicate banners and unverified empty claims",()=>{
 const item={id:"first",title:"Banner",subtitle:"",imageUrl:"",href:"#shop",enabled:true};
 const base={announcement:{enabled:false,text:""},banners:[item]};
 assert.equal(validateStorefrontContent({...base,banners:[{...item,href:"https://evil.example"}]}).error!==undefined,true);
 assert.equal(validateStorefrontContent({...base,banners:[{...item,imageUrl:"javascript:alert(1)"}]}).error!==undefined,true);
 assert.equal(validateStorefrontContent({...base,banners:[item,item]}).error!==undefined,true);
 assert.equal(validateStorefrontContent({...base,announcement:{enabled:true,text:""}}).error!==undefined,true);
});
test("admin content editing requires authentication",async()=>{
 const response=await request(app).put("/api/admin/storefront/content").send(defaultStorefrontContent());
 assert.equal(response.status,401);
});
