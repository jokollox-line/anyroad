import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const out='malta-cinematic-qa';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|gl_invalid|webglprogram|framebuffer/i.test(m.text()))errors.push(m.text())});
const state=()=>page.evaluate(()=>window.__maltaQA()),set=options=>page.evaluate(o=>window.__maltaVisualQA(o),options),wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:120000,polling:500});
const results=[];
try{
 await page.goto((process.env.MALTA_URL||'http://127.0.0.1:8000/malta-highway/')+'?qa=1',{waitUntil:'domcontentloaded',timeout:120000});
 await page.locator('[data-new="0"]').click();await page.locator('[data-main="0"]').click();
 await wait(()=>window.__maltaQA?.().world==='geo'&&document.querySelector('#osmStatus').textContent.includes('road ways loaded'));
 await wait(()=>window.__maltaQA().assets.usage.categories.buildings>0&&window.__maltaQA().assets.usage.categories.vehicles>0);
 await page.locator('#pauseBtn').click();assert((await state()).paused);
 const original=await state();
 for(const [name,hour,wet] of [['day',12,0],['golden-hour',17.65,0],['night',23,0],['rain',13,1]]){
  for(const enabled of [false,true]){
   const visual=await set({enabled,hour,wet,quality:2});await page.screenshot({path:out+'/'+name+'-'+(enabled?'cinematic':'baseline')+'.png'});
   const q=await state();assert.deepEqual(q.position,original.position);assert.equal(q.cash,original.cash);assert.equal(q.damage,original.damage);
   results.push({name,enabled,visual,draws:q.draws,triangles:q.triangles,textures:q.textures,geometries:q.geometries});
  }
 }
 // Confirm disabling and lowering quality frees render targets; fixed-camera screenshots above isolate the visual comparison.
 for(const quality of [0,1,2,3,0]){const v=await set({enabled:true,hour:17.65,wet:0,quality});if(quality<2)assert.equal(v.targets,0);else if(v.postSupported&&!v.warning)assert(v.post);assert(v.targets<=1)}
 for(const quality of [0,2])for(const enabled of [false,true]){
  await set({enabled,hour:17.65,wet:0,quality,resetSamples:true});await page.locator('#pauseBtn').click();await wait(()=>window.__maltaQA().frameTimes.length>=90);await page.locator('#pauseBtn').click();const q=await state();const a=q.frameTimes.slice(-90).sort((a,b)=>a-b);results.push({quality,enabled,p50Ms:a[Math.floor(a.length*.50)],p95Ms:a[Math.floor(a.length*.95)],draws:q.draws,triangles:q.triangles,visual:q.cinematic});
 }
 await set({clear:true,quality:0});assert.deepEqual(errors,[],'shader and page errors');console.log('PASS cinematic comparison, render target lifecycle, shader error checks and frame sampling');
}catch(e){console.error(e);await page.screenshot({path:out+'/failure.png'}).catch(()=>{});process.exitCode=1}finally{await writeFile(out+'/report.json',JSON.stringify({browser:browser.version(),renderer:'Chromium SwiftShader software WebGL; not real GPU benchmark',results,errors},null,2));await browser.close()}
