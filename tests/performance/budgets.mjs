import {readdir,readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
async function walk(dir){const entries=await readdir(dir,{withFileTypes:true});return (await Promise.all(entries.map(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]))).flat()}
const assets=[];
for(const file of await walk('dist')){if(!/\.(js|css|webp|avif|png|jpe?g)$/i.test(file))continue;const bytes=await readFile(file);assets.push({file,bytes:bytes.length,gzipBytes:/\.(js|css)$/i.test(file)?gzipSync(bytes).length:null})}
const sum=ext=>assets.filter(a=>a.file.endsWith(ext)).reduce((n,a)=>n+a.gzipBytes,0);
const metrics={javascriptGzip:sum('.js'),cssGzip:sum('.css'),largestImage:Math.max(0,...assets.filter(a=>a.gzipBytes===null).map(a=>a.bytes))};
const limits={javascriptGzip:350*1024,cssGzip:100*1024,largestImage:250*1024};
const failures=Object.keys(limits).filter(k=>metrics[k]>limits[k]);
await mkdir('performance-report',{recursive:true});await writeFile('performance-report/budgets.json',JSON.stringify({metrics,limits,failures,assets},null,2));
console.log({metrics,limits,failures});if(!assets.some(a=>a.file.endsWith('.js'))||failures.length)process.exitCode=1;
