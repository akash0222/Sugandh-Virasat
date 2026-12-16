import {readFile,readdir} from 'node:fs/promises';
const routes=new Map();
for(const file of await readdir('.lighthouseci')){
 if(!/^lhr-.*\.json$/.test(file))continue;
 const report=JSON.parse(await readFile('.lighthouseci/'+file,'utf8'));
 const key=new URL(report.requestedUrl).pathname;
 if(!routes.has(key))routes.set(key,[]);
 routes.get(key).push(report);
}
for(const [path,runs] of routes){
 const median=read=>runs.map(read).sort((a,b)=>a-b)[Math.floor(runs.length/2)];
 const metrics={performance:Math.round(median(r=>r.categories.performance.score)*100)};
 for(const id of ['first-contentful-paint','largest-contentful-paint','cumulative-layout-shift','total-blocking-time','speed-index']){
  metrics[id]=Number(median(r=>r.audits[id].numericValue).toFixed(3));
 }
 console.log('Mobile medians',path,runs.length,JSON.stringify(metrics));
}
