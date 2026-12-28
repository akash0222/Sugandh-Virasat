import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {starterFragrances} from '../api/starter-catalogue.js';
import {additionalFragrances} from '../api/expanded-catalogue.js';
import {lifestyleProducts} from '../api/lifestyle-catalogue.js';
import {origin,pageMeta,publicDescriptions} from '../src/page-meta.js';
import {pathToFileURL} from 'node:url';
const sharp=createRequire(import.meta.url)('sharp');
export const products=[...starterFragrances,...additionalFragrances,...lifestyleProducts];
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function sharePage(html,{name,code,category}){
 if(!/^SV-[A-Z0-9-]+$/.test(code))throw Error('Invalid product code');
 const title=name+' | Sugandh Virasat';
 const description='Explore '+name+' from the '+category+' collection. Check pack sizes, current prices and delivery to your PIN code.';
 const url=origin+'/product/'+code;
 const image=origin+'/share/'+code+'.jpg';
 const alt=name+' · Sugandh Virasat product illustration';
 const tags={'og:type':'product','og:title':title,'twitter:title':title,'og:url':url,
  description,'og:description':description,'twitter:description':description,
  'og:image':image,'twitter:image':image,'og:image:alt':alt,'twitter:image:alt':alt};
 return withHead(html,tags,title,url)
  .replace(/<section id="sv-intro"[\s\S]*?<\/section>/,()=>
   '<section id="sv-intro" style="padding:12px 5%"><h1>'+escape(name)+'</h1><p>'+escape(description)+'</p></section>')
  .replace('Loading your selection…',()=>escape(name)+' · '+escape(category)+' — Loading available packs and prices…');
}
function withHead(html,tags,title,url){
 for(const [key,value] of Object.entries(tags)){
  const marker=(key.startsWith('og:')?'property':'name')+'="'+key+'" content="';
  const start=html.indexOf(marker);
  if(start<0)throw Error('Missing preview field '+key);
  const i=start+marker.length;
  html=html.slice(0,i)+escape(value)+html.slice(html.indexOf('"',i));
 }
 return html.replace(/<title>.*?<\/title>/,()=>'<title>'+escape(title)+'</title>')
  .replace('rel="canonical" href="'+origin+'/"','rel="canonical" href="'+url+'"');
}

// Use the same metadata in the initial response and after client-side navigation.
export function publicPage(html,page){
 if(!Object.hasOwn(publicDescriptions,page))throw Error('Unknown public page');
 const {title,description,url,navigation}=pageMeta(page);
 const tags={'og:title':title,'twitter:title':title,'og:url':url,
  description,'og:description':description,'twitter:description':description};
 const schema=JSON.stringify(navigation).replaceAll('<','\\u003c');
 return withHead(html,tags,title,url)
  .replace('</head>',()=>'<script type="application/ld+json" id="sv-navigation-schema">'+schema+'</script></head>')
  .replace(/<section id="sv-intro"[\s\S]*?<\/section>/,()=>'<section id="sv-intro" style="padding:12px 5%"><h1>'+
    escape(title.split(" | ")[0])+'</h1><p>'+escape(description)+'</p></section>');
}

export function privatePage(html){
 return html.replace(/<meta (?:name="twitter:|property="og:)[^>]+>/g,'')
  .replace(/<link rel="canonical"[^>]+>/,'')
  .replace(/<section id="sv-intro"[\s\S]*?<\/section>/,'')
  .replace('name="robots" content="index,follow"','name="robots" content="noindex,nofollow"')
  .replace(/<title>.*?<\/title>/,'<title>Sugandh Virasat</title>');
}
async function card(code,name,id=code){
 const source='public/products/'+code+'.webp';
 const photo=await sharp(source).resize(500,630,{fit:'cover'}).png().toBuffer();
 const label=Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
 <path d="M68 87H628M68 542H628" stroke="#c8ab70" stroke-width="2"/>
 <g font-family="DejaVu Sans, sans-serif" fill="#e8ce94">
 <text x="68" y="158" font-size="25" letter-spacing="5">SUGANDH VIRASAT</text>
 <text x="68" y="486" font-size="21">Illustrative packaging</text></g>
 <g font-family="DejaVu Serif, serif" font-size="46" fill="#fff8e6">
 ${name.split(' — ').map((line,i)=>'<text x="68" y="'+(292+i*72)+'">'+escape(line)+'</text>').join('')}
 </g></svg>`);
 await sharp({create:{width:1200,height:630,channels:3,background:'#203c30'}})
  .composite([{input:photo,top:0,left:700},{input:label}]).jpeg({quality:84,mozjpeg:true})
  .toFile('dist/share/'+id+'.jpg');
}
async function build(){
 const html=await readFile('dist/index.html','utf8');
 const revision=process.env.VERCEL_GIT_COMMIT_SHA;
 if(/^[a-f0-9]{40}$/.test(revision||''))await writeFile('dist/store-revision.txt',revision);
 // Retain the existing crop and dimensions for each hero variant.
 for(const name of ['palace-hero-mobile','palace-hero']){
  const file='dist/campaign/'+name;
  const result=await sharp(file+'.webp').avif({quality:name.endsWith('mobile')?40:52,effort:6}).toFile(file+'.avif');
  console.log(name,'AVIF bytes',result.size);
 }
 // Smaller candidates match the actual image column rather than the full viewport.
 for(const [stem,width] of [['palace-hero-mobile',480],['palace-hero-mobile',640],['palace-hero',1024]]){
  await sharp('dist/campaign/'+stem+'.webp').resize({width,withoutEnlargement:true}).avif({quality:40,effort:5}).toFile('dist/campaign/'+stem+'-'+width+'.avif');
 }
 for(const width of [480,768]){
  await sharp('dist/campaign/atelier-heritage.webp').resize({width,withoutEnlargement:true}).webp({quality:76}).toFile('dist/campaign/atelier-heritage-'+width+'.webp');
 }
 for(const name of ['craft','earthy','floral','incense','rose-water','woody']){
  const file='dist/campaign/editorial-'+name;
  await sharp(file+'.webp').resize({width:720,withoutEnlargement:true}).webp({quality:76}).toFile(file+'-720.webp');
 }
 for(const name of ['attar','gulab','dhoop','agarbatti']){
  await sharp('dist/campaign/palace-'+name+'.webp').resize({width:200,withoutEnlargement:true}).webp({quality:75}).toFile('dist/campaign/palace-'+name+'-200.webp');
  await sharp('dist/campaign/palace-'+name+'.webp').resize({width:360,withoutEnlargement:true}).webp({quality:75}).toFile('dist/campaign/palace-'+name+'-360.webp');
 }
 await mkdir('dist/share',{recursive:true});
 await mkdir('dist/catalogue',{recursive:true});
 await mkdir('dist/pages',{recursive:true});
 for(const page of Object.keys(publicDescriptions)){
  await writeFile('dist/pages/'+page+'.html',publicPage(html,page));
 }
 await writeFile('dist/pages/private.html',privatePage(html));
 await card('SV-001','Indian attars — and incense','store');
 for(const item of products){
  await card(item.code,item.name);
  await writeFile('dist/catalogue/'+item.code+'.html',sharePage(html,item));
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await build();
