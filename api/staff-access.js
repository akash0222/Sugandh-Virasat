// All permissions are enforced server-side, with an explicit deny by default.
export const STAFF_ROLES=["catalog","fulfillment","support","analyst"];
export const roleSections={
 owner:["overview","products","categories","commerce","orders","customers","enquiries","reviews","sales","activity","storefront","business","staff","coupons","returns"],
 catalog:["overview","products","commerce"],
 fulfillment:["overview","orders"],
 support:["overview","enquiries","customers"],
 analyst:["overview","sales"]
};
export function staffAllowed(role,method,path){
 if(role==="owner")return true;
 if(!STAFF_ROLES.includes(role))return false;
 if(path==="/api/admin/session"&&method==="GET")return true;
 if(path==="/api/admin/logout"&&method==="POST")return true;
 if(path==="/api/admin/products"&&method==="GET")return role==="catalog";
 if(path==="/api/admin/inventory/export"&&method==="GET")return role==="catalog";
 if(path==="/api/admin/products"&&method==="POST")return role==="catalog";
 if(/^\/api\/admin\/products\/[a-f0-9]{24}$/i.test(path))return role==="catalog"&&method==="PATCH";
 if(path==="/api/admin/products/bulk-prices"&&method==="PATCH")return role==="catalog";
 if(path==="/api/admin/products/bulk-stock"&&method==="PATCH")return role==="catalog";
 if(/^\/api\/admin\/products\/[a-f0-9]{24}\/stock$/i.test(path))return role==="catalog"&&method==="PATCH";
 if(path==="/api/admin/image-upload-signature"&&method==="POST")return role==="catalog";
 if(path==="/api/admin/orders"&&method==="GET")return role==="fulfillment";
 if(/^\/api\/admin\/orders\/[a-f0-9]{24}\/invoice$/i.test(path)&&method==="GET")return role==="fulfillment";
 if(/^\/api\/admin\/orders\/[a-f0-9]{24}\/retry-email$/i.test(path)&&method==="POST")return role==="fulfillment";
 if(path==="/api/admin/orders/export"&&method==="GET")return role==="fulfillment";
 if(/^\/api\/admin\/orders\/[a-f0-9]{24}(\/dispatch)?$/i.test(path))return role==="fulfillment"&&method==="PATCH";
 if(path==="/api/admin/enquiries"&&method==="GET")return role==="support";
 if(/^\/api\/admin\/enquiries\/[a-f0-9]{24}$/i.test(path))return role==="support"&&method==="PATCH";
 if(path==="/api/admin/customers"&&method==="GET")return role==="support";
 if(path==="/api/admin/sales-insights"&&method==="GET")return role==="analyst";
 return false;
}
export function validStaffUsername(value){
 return typeof value==="string"&&/^[a-z][a-z0-9_.-]{3,39}$/.test(value);
}
export function validStaffPassword(value){
 return typeof value==="string"&&value.length>=12&&value.length<=128&&/[A-Z]/.test(value)&&/[a-z]/.test(value)&&/\d/.test(value)&&/[^A-Za-z0-9]/.test(value);
}
