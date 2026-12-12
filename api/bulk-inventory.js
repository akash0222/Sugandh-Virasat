// Validate the shape of bulk inventory submissions before opening a transaction.
export const BULK_INVENTORY_LIMIT=50;
export function bulkInventoryInput(body){
 const rows=body?.items;
 if(!Array.isArray(rows)||rows.length===0||rows.length>BULK_INVENTORY_LIMIT)return {error:"Select between 1 and 50 products"};
 const seen=new Set(),items=[];
 for(const row of rows){
  if(!row||typeof row!=="object"||Array.isArray(row)||typeof row.id!=="string"||!/^[a-f0-9]{24}$/i.test(row.id))return {error:"Invalid product ID"};
  if(seen.has(row.id.toLowerCase()))return {error:"A product is selected more than once"};
  seen.add(row.id.toLowerCase());
  if(!Object.hasOwn(row,"expectedUpdatedAt")||!(row.expectedUpdatedAt===null||(typeof row.expectedUpdatedAt==="string"&&!Number.isNaN(Date.parse(row.expectedUpdatedAt))&&new Date(row.expectedUpdatedAt).toISOString()===row.expectedUpdatedAt)))return {error:"Refresh products before making bulk changes"};
  if(typeof row.trackInventory!=="boolean"||!row.stock||typeof row.stock!=="object"||Array.isArray(row.stock))return {error:"Invalid inventory values"};
  items.push({id:row.id,expectedUpdatedAt:row.expectedUpdatedAt,trackInventory:row.trackInventory,stock:row.stock});
 }
 return {items};
}
