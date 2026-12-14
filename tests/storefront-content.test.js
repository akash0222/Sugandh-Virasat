import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../api/index.js";
import {publicContent,bannerTime,bannerStatus,defaultStorefrontContent,validateStorefrontContent} from "../api/storefront-content.js";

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

test("Indian banner schedules include the start and exclude the end, keeping drafts private",()=>{
 const banner={id:"spring",enabled:true,title:"Rose",subtitle:"",href:"#shop",imageUrl:"",startsAt:"2027-01-01T08:00",endsAt:"2027-01-01T09:00"};
 const data={announcement:{enabled:false,text:"Draft"},banners:[banner,{...banner,id:"draft",enabled:false}]};
 const start=Date.parse("2027-01-01T02:30Z");
 assert.equal(bannerTime(banner.startsAt),start);
 assert.ok(validateStorefrontContent(data).content);
 assert.equal(bannerStatus(banner,start-1),"Scheduled");
 assert.deepEqual(publicContent(data,start),{announcement:{enabled:false,text:""},banners:[banner]});
 assert.deepEqual(publicContent(data,start+3600000).banners,[]);
 for(const endsAt of [banner.startsAt,"2027-02-30T10:00","2027-01-01T24:00"]){
  assert.ok(validateStorefrontContent({...data,banners:[{...banner,endsAt}]}).error);
 }
});
