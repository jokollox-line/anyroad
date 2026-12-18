import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {KEY,empty,record} from '../campaign-saves.mjs';
import {newRoster} from '../campaign.mjs';
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const url=(process.env.MALTA_URL||'http://127.0.0.1:8000/malta-highway/')+'?qa=1';
const legacyKey='fls2027-profile-saves-v1';
const legacy=JSON.stringify({active:'Bradley',profiles:{Bradley:{main:{savedAt:1,payload:{selected:2,cash:319,xp:220}},autosave:{savedAt:2,payload:{selected:2,cash:417,xp:220}}}}});
const reg=empty(),roster=newRoster(0);roster.unlocked.push(3);
reg.slots[7]={mainCharacter:0,main:record({selected:0,cash:250,xp:0},roster),autosave:record({selected:3,cash:447,xp:100},roster)};
const stored=JSON.stringify(reg);
const cases=[
 {name:'new profile',initial:{},text:'0 / 10',button:'[data-new="0"]'},
 {name:'legacy profile',initial:{[legacyKey]:legacy},text:'Mr. Genius',button:'[data-load="2:autosave"]',cash:'€417'},
 {name:'current side character save',initial:{[KEY]:stored},text:'Rita Borg',button:'[data-load="7:autosave"]',cash:'€447'}
];
try{
 for(const c of cases){
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/ReferenceError|Unable to start the game/i.test(m.text()))errors.push(m.text())});
  await page.addInitScript(initial=>{for(const [k,v] of Object.entries(initial)){if(localStorage.getItem(k)===null)localStorage.setItem(k,v)}},c.initial);
  try{
   await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
   await page.locator('#startScreen '+c.button).waitFor({state:'visible',timeout:60000});
   const menu=await page.locator('#startScreen').innerText();assert(menu.includes(c.text));if(c.cash)assert(menu.includes(c.cash));
   assert.equal(await page.locator('#error').isVisible(),false);
   assert.equal(await page.locator('#startScreen .slotCard').count(),10);
   for(const [k,v] of Object.entries(c.initial))assert.equal(await page.evaluate(k=>localStorage.getItem(k),k),v,'Opening the game must not modify existing saves');
   if(c.name==='new profile'){
    await page.locator('#startScreen [data-new="0"]').click();
    assert.equal(await page.locator('#startScreen [data-main]').count(),3);
    await page.locator('#chooseBack').click();
    assert.equal(await page.locator('#startScreen .slotCard').count(),10);
   }else{
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#startScreen '+c.button).waitFor({state:'visible',timeout:60000});
    for(const [k,v] of Object.entries(c.initial))assert.equal(await page.evaluate(k=>localStorage.getItem(k),k),v);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS browser save startup:',c.name);
  }catch(e){await page.screenshot({path:'malta-startup-failure.png'}).catch(()=>{});throw e}finally{await page.close()}
 }
}finally{await browser.close()}
