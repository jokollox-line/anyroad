import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import os from 'node:os';
const dir=process.env.MALTA_BENCH_DIR||'malta-benchmark';
await fs.mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const url=(process.env.MALTA_URL||'http://127.0.0.1:8000/malta-highway/')+'?qa=1';
const rows=[];const errors=[];const reloads=[];
try {
 for(const [index,preset] of ['low','medium','high','ultra'].entries()){
  const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push({preset,error:e.message}));
  try{
   await page.addInitScript(p=>localStorage.setItem('mh-graphics',p),preset);
   await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
   await page.locator('[data-new="0"]').click();await page.locator('[data-main="0"]').click();
   await page.waitForFunction(()=>window.__maltaQA?.().world==='geo',null,{timeout:120000,polling:500});
   await page.waitForFunction(()=>{const a=window.__maltaQA().assets;return a.phase==='fallback'||(a.phase==='ready'&&a.queue.active===0&&a.queue.queued===0)},null,{timeout:120000,polling:500});
   await page.waitForTimeout(12000);
   const state=await page.evaluate(()=>window.__maltaQA());const env=await page.evaluate(()=>({ua:navigator.userAgent,deviceMemory:navigator.deviceMemory,cores:navigator.hardwareConcurrency,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio}));
   await page.screenshot({path:dir+'/'+preset+'.png'});
   rows.push({preset,expectedGraphics:index,environment:env,...state});console.log(preset,JSON.stringify({fps:state.frameSummary,draws:state.draws,triangles:state.triangles,assetUsage:state.assets.usage}));
   if(state.graphics!==index||state.assets.available!==357||!state.assets.usage.categories.vehicles||!state.assets.usage.categories.buildings)errors.push({preset,error:'Expected preset or visible asset geometry missing'});
   if(preset==='low'){for(let i=0;i<3;i++){await page.evaluate(()=>document.getElementById('osmAuto').click());await page.waitForFunction(()=>window.__maltaQA?.().world==='geo'&&document.getElementById('osmStatus').textContent.includes('road ways loaded'),null,{timeout:120000,polling:500});await page.waitForTimeout(5000);const q=await page.evaluate(()=>window.__maltaQA());reloads.push({iteration:i+1,geometries:q.geometries,textures:q.textures,chunkCount:q.chunkCount,loaded:q.assets.loaded,visible:q.assets.usage})}}
  }catch(e){errors.push({preset,error:e.message});await page.screenshot({path:dir+'/'+preset+'-failure.png'}).catch(()=>{})}finally{await page.close()}
 }
 // Missing registry should retain a working map, with a specific error.
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 await page.route('**/assets/config/assets.json',r=>r.fulfill({status:404,body:'missing'}));
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('[data-new="0"]').click();await page.locator('[data-main="0"]').click();await page.waitForFunction(()=>window.__maltaQA?.().world==='geo'&&window.__maltaQA().assets.phase==='fallback',null,{timeout:120000,polling:500});
 const fallback=await page.evaluate(()=>window.__maltaQA());if(!fallback.assets.error?.includes('HTTP 404'))errors.push({preset:'fallback',error:'missing registry diagnostic'});
 await page.screenshot({path:dir+'/fallback.png'});await page.close();
}finally{await fs.writeFile(dir+'/results.json',JSON.stringify({machine:{platform:os.platform(),arch:os.arch(),cpu:os.cpus()[0]?.model,totalMemory:os.totalmem(),renderer:'Chromium SwiftShader software WebGL',browser:browser.version()},scenario:'fresh context JoKollox campaign spawn, 12s settling, last 600 frame samples; not a user hardware benchmark',rows,reloads,errors},null,2));await browser.close()}
if(errors.length)throw Error(JSON.stringify(errors));
