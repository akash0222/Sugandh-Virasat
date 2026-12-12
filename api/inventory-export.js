// Spreadsheet-safe CSV rendering for stock exports. No spreadsheet formula execution.
export const safeCell=value=>{
 const raw=String(value??"");
 const neutral=/^[\s\x00-\x1f]*[=+@\-\t\r]/.test(raw)?"'"+raw:raw;
 return '"'+neutral.replace(/"/g,'""')+'"';
};
export function inventoryCsv(products){
 const headings=["Product code","Product name","Category","Active","Stock tracking","Pack","Available units","Last updated"];
 const rows=[headings.map(safeCell).join(",")];
 for(const p of products){
  const sizes=Array.isArray(p.sizes)&&p.sizes.length?p.sizes:[""];
  for(const size of sizes){
   rows.push([p.code,p.name,p.category,p.active!==false?"Yes":"No",p.trackInventory===true?"Enabled":"Disabled",size,p.trackInventory===true?(p.stock?.[size]??0):"",p.updatedAt instanceof Date?p.updatedAt.toISOString():(p.updatedAt??"")].map(safeCell).join(","));
  }
 }
 return "\uFEFF"+rows.join("\r\n")+"\r\n";
}
