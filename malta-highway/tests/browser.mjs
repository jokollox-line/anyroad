import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.MALTA_URL||'http://127.0.0.1:8000/malta-highway/';
const baseline=process.argv.includes('--baseline'),duration=Number(process.env.BENCH_SECONDS||20);
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:1280,height:800}});
const page=await context.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
const state=()=>page.evaluate(()=>window.__maltaQA());
const waitWorld=world=>page.waitForFunction(w=>window.__maltaQA?.().world===w,world,{timeout:120000});
const blur=()=>page.evaluate(()=>document.activeElement?.blur());
const checkErrors=async()=>{assert.equal(await page.locator('#error').isVisible(),false,'game error overlay');assert.deepEqual(errors,[],'browser errors')};
try{
 await page.goto(base+(base.includes('?')?'&':'?')+'qa=1',{waitUntil:'domcontentloaded',timeout:120000});
 await page.waitForFunction(()=>document.querySelector('#osmStatus')?.textContent.includes('road ways loaded'),null,{timeout:120000});
 await checkErrors();
 if(baseline){console.log('Baseline geographic boot passed; gameplay/performance comparison requires manual baseline run.');process.exitCode=0}
 else{
  await waitWorld('geo');let q=await state();assert(q.land&&q.road,'initial valid road spawn');assert(q.geoPOIs.some(p=>p.type==='pickup')&&q.geoPOIs.some(p=>p.type==='client'),'mission POIs');assert(q.geoPOIs.some(p=>p.type==='fuel')&&q.geoPOIs.some(p=>p.type==='garage')&&q.geoPOIs.some(p=>p.type==='cafe'),'service POIs');await page.waitForFunction(()=>window.__maltaQA().routeDistance!==null);await page.locator('button[data-app="jobs"]').click();await page.getByRole('button',{name:'Island Fuel Stop',exact:true}).click();await page.waitForFunction(()=>window.__maltaQA().routeDistance!==null);await page.locator('button[data-app="jobs"]').click();await page.getByRole('button',{name:'Delivery GPS',exact:true}).click();await blur();q=await state();assert(q.traffic<=18,'bounded traffic');
  const initial=q.frames;await page.waitForFunction(n=>window.__maltaQA().frames>n+3,initial);
  for(let i=0;i<20;i++){await page.keyboard.press('r');q=await state();assert(q.road&&q.land&&!q.onFoot&&q.replay==='none','reset '+i);assert.equal(q.speed,0);assert(q.traffic<=18)}
  await page.locator('#resetCar').click();await blur();assert((await state()).road);
  const parked=(await state()).position;await page.keyboard.press('f');await page.waitForFunction(()=>window.__maltaQA().onFoot);
  await page.keyboard.down('Space');await page.waitForFunction(()=>window.__maltaQA().walker.y>.05,null,{timeout:5000});await page.keyboard.up('Space');
  await page.waitForFunction(()=>window.__maltaQA().walker.y===0,null,{timeout:5000});
  const foot=(await state()).walker;await page.keyboard.down('w');await page.waitForTimeout(450);await page.keyboard.up('w');q=await state();
  assert(Math.hypot(q.walker.x-foot.x,q.walker.z-foot.z)>.02,'walking moves player');assert.deepEqual(q.position,parked,'van remains parked');
  await page.keyboard.press('f');await page.waitForFunction(()=>!window.__maltaQA().onFoot,null,{timeout:5000});
  const before=(await state()).position;await page.keyboard.down('w');await page.waitForTimeout(1200);await page.keyboard.up('w');
  q=await state();assert(Math.hypot(q.position.x-before.x,q.position.z-before.z)>.05,'driving moves vehicle');
  await page.keyboard.press('r');assert((await state()).road);
  await page.keyboard.press('c');await page.keyboard.press('c');await page.setViewportSize({width:900,height:650});await page.setViewportSize({width:1280,height:800});
  for(let i=0;i<2;i++){await page.locator('button[data-app="world"]').click();await page.locator('#osmExit').click();await waitWorld('legacy');await blur();await page.keyboard.press('r');assert(!(await state()).onFoot);await page.keyboard.press('f');await page.waitForFunction(()=>window.__maltaQA().onFoot);await page.keyboard.press('r');await page.locator('button[data-app="world"]').click();await page.locator('#osmAuto').click();await waitWorld('geo');await blur();assert((await state()).road)}
  const saved=await state();await page.reload({waitUntil:'domcontentloaded'});await waitWorld('geo');q=await state();assert.equal(q.cash,saved.cash);assert.equal(q.delivery,saved.delivery);assert.equal(q.xp,saved.xp);assert.deepEqual(q.geoMission,saved.geoMission,'geographic mission persists');
  const memoryStart={geometries:q.geometries,textures:q.textures};const collected=[];const until=Date.now()+duration*1000;
  while(Date.now()<until){await page.keyboard.press('r');await page.keyboard.down('w');await page.waitForTimeout(1600);await page.keyboard.up('w');await page.waitForTimeout(400);collected.push(...(await state()).frameTimes.slice(-30))}
  q=await state();const sorted=collected.filter(x=>x>0).sort((a,b)=>a-b),percentile=p=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*p))];
  console.log(JSON.stringify({browser:browser.version(),viewport:'1280x800',softwareWebGL:true,benchmarkSeconds:duration,frameSamples:sorted.length,p50Ms:percentile(.5),p95Ms:percentile(.95),memoryStart,memoryEnd:{geometries:q.geometries,textures:q.textures},graphics:q.graphics},null,2));
  await checkErrors();console.log('Geographic + legacy smoke passed.');
 }
}catch(e){console.error('QA failure:',e, 'state:',await state().catch(()=>null));await page.screenshot({path:'malta-qa-failure.png'}).catch(()=>{});process.exitCode=1}
finally{await browser.close()}
