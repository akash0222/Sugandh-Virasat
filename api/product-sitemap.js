export function productSitemap(rows){
 const codes=new Set(rows.map(row=>row.code).filter(code=>typeof code==="string"&&/^[a-zA-Z0-9_-]{1,40}$/.test(code)));
 const urls=[...codes].sort().map(code=>"<url><loc>https://sugandhvirasat.vercel.app/product/"+code+"</loc></url>");
 return ['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',...urls,"</urlset>"].join("\n");
}
