import sharp from 'sharp';
import {readFile,mkdir} from 'node:fs/promises';
const manifest=JSON.parse(await readFile('public/products/manifest.json','utf8'));
await mkdir('public/products/responsive',{recursive:true});
for(const code of [...manifest.codes,'SV-AG-001','SV-AG-002','SV-DB-001','SV-RW-001']){
 if(!/^SV-(?:00[1-9]|01[0-9]|020|AG-00[12]|DB-001|RW-001)$/.test(code))throw Error('Invalid photo code');
 const source='public/products/'+code+'.webp';
 for(const width of [112,240,360,480]){
  await sharp(source).resize({width}).webp({quality:80}).toFile('public/products/responsive/'+code+'-'+width+'.webp');
 }
}

const galleries=JSON.parse(await readFile('public/products/gallery-manifest.json','utf8'));
for(const [code,listing] of Object.entries(galleries)){
 if(!/^SV-(?:00[1-9]|01[0-9]|020|AG-00[12]|DB-001|RW-001)$/.test(code))throw Error('Invalid gallery code');
 if(listing.views.length>3||new Set(listing.views).size!==listing.views.length)throw Error('Invalid gallery view count');
 for(const view of listing.views){
  if(!['angle','lifestyle','detail'].includes(view))throw Error('Invalid gallery view');
  const stem=code+'-'+view;
  for(const width of [112,240,360,480])await sharp('public/products/gallery/'+stem+'.webp').resize({width,withoutEnlargement:true}).webp({quality:78}).toFile('public/products/responsive/'+stem+'-'+width+'.webp');
 }
}
