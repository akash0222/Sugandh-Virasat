import sharp from 'sharp';
import {readFile,mkdir} from 'node:fs/promises';
const manifest=JSON.parse(await readFile('public/products/manifest.json','utf8'));
await mkdir('public/products/responsive',{recursive:true});
for(const code of manifest.codes){
 if(!/^SV-(?:00[1-9]|01[0-9]|020)$/.test(code))throw Error('Invalid photo code');
 const source='public/products/'+code+'.webp';
 for(const width of [240,480]){
  await sharp(source).resize({width}).webp({quality:80}).toFile('public/products/responsive/'+code+'-'+width+'.webp');
 }
}
