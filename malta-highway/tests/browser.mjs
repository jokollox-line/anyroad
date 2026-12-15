import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:800}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const state=()=>page.evaluate(()=>window.__maltaQA());
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:120000,polling:500});
const blur=()=>page.evaluate(()=>document.activeElement?.blur());
async function mode(id){await page.locator('#modeBtn').click();await page.locator('[data-mode="'+id+'"]').click();await wait(id=>window.__maltaQA?.().mode===id,id);await blur()}
try{
 await page.goto((process.env.MALTA_URL||'http://127.0.0.1:8000/malta-highway/')+'?qa=1',{waitUntil:'domcontentloaded',timeout:120000});
 await wait(()=>window.__maltaQA?.().world==='geo'&&document.querySelector('#osmStatus').textContent.includes('road ways loaded'));
 let q=await state();assert(q.version.includes('2026.12.16-r3-foundation')&&q.road&&q.land,'safe geographic boot');await wait(()=>window.__maltaQA().assets.available===316&&window.__maltaQA().assets.usage.categories.vehicles>0&&window.__maltaQA().assets.usage.categories.buildings>0);q=await state();assert(q.assets.loaded>0,'asset meshes visible in camera frustum');assert(q.geoPOIs.some(p=>p.type==='pickup')&&q.geoPOIs.some(p=>p.type==='client'),'delivery POIs');
 await page.locator('#geoJobs').click();if(await page.locator('#geoAccept').count())await page.locator('#geoAccept').click();else await page.locator('#geoResume').click();await wait(()=>window.__maltaQA().routeDistance!==null);await blur();
 const career=await state();await mode('free');await mode('sandbox');assert((await state()).cash>=1000000);await mode('challenge');await page.locator('#pauseBtn').click();assert((await state()).paused);await page.locator('#pauseBtn').click();await mode('career');q=await state();assert.equal(q.cash,career.cash);assert.deepEqual(q.geoMission,career.geoMission);
 await page.locator('#resetCar').click();await blur();q=await state();assert(q.road&&q.land&&!q.onFoot);
 await page.keyboard.press('f');await wait(()=>window.__maltaQA().onFoot);await wait(()=>window.__maltaQA().assets.usage.categories.people>0);await page.keyboard.down('Space');await wait(()=>window.__maltaQA().walker.y>.05);await page.keyboard.up('Space');await wait(()=>window.__maltaQA().walker.y===0);await page.keyboard.press('f');await wait(()=>!window.__maltaQA().onFoot);
 const start=(await state()).position;await page.keyboard.down('w');await page.waitForTimeout(1400);await page.keyboard.up('w');q=await state();assert(Math.hypot(q.position.x-start.x,q.position.z-start.z)>.02,'driving moves');await page.keyboard.press('r');assert((await state()).road);
 await page.locator('#stationSelect').selectOption('vibe');assert.equal(await page.locator('#stationOfficial').getAttribute('href'),'https://vibe.mt/player/');await page.locator('#stationSelect').selectOption('bay');assert.equal(await page.locator('#stationOfficial').getAttribute('href'),'https://bay.com.mt/player/');await page.locator('#stationSelect').selectOption('soundcloud');await page.locator('#scUrl').fill('https://invalid.example/test');await page.locator('#scLoad').click();assert((await page.locator('#scStatus').textContent()).includes('Invalid URL'));await page.locator('#scFallback').click();await page.locator('#stationSelect').selectOption('off');
 const saved=await state();await page.reload({waitUntil:'domcontentloaded'});await wait(()=>window.__maltaQA?.().world==='geo');q=await state();assert.equal(q.cash,saved.cash);assert.deepEqual(q.geoMission,saved.geoMission);assert.equal(q.radioSource,'off');
 assert.equal(await page.locator('#error').isVisible(),false);assert.deepEqual(errors,[]);console.log('PASS: integrated browser boot, route, modes, reset, walking/jump, driving, station links, invalid URL and saved progress');console.log(JSON.stringify({draws:q.draws,graphics:q.graphics,traffic:q.traffic,frameSamples:q.frameTimes.length}));
}catch(e){console.error(e,await state().catch(()=>null));await page.screenshot({path:'malta-qa-failure.png'}).catch(()=>{});process.exitCode=1}finally{await browser.close()}
