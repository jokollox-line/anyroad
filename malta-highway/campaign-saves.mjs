import {characters,MAIN_COUNT,newRoster,normalizeRoster,validCharacter} from './campaign.mjs';
import {clone,meta} from './saves.mjs';
export const KEY='fls2027-campaign-slots-v2';
export const LIMIT=10;
export const empty=()=>({version:2,active:null,slots:Array(LIMIT).fill(null)});
export const mainValid=i=>Number.isInteger(i)&&i>=0&&i<MAIN_COUNT;
export function record(payload,roster){
 return {...meta(payload),payload:clone(payload),roster:clone(roster)}
}
function validEntry(entry,main){
 if(!entry?.payload||typeof entry.payload!=='object')return null;
 const roster=normalizeRoster(entry.roster,main),payload=clone(entry.payload);
 if(!validCharacter(payload.selected)||!roster.unlocked.includes(payload.selected))payload.selected=main;
 return {...meta(payload),...entry,payload,roster}
}
export function normalizeCampaign(data){
 const r=empty();
 for(let i=0;i<LIMIT;i++){
  const s=data?.slots?.[i];if(!mainValid(s?.mainCharacter))continue;
  const main=validEntry(s.main,s.mainCharacter),auto=validEntry(s.autosave,s.mainCharacter);
  if(main||auto)r.slots[i]={mainCharacter:s.mainCharacter,main,autosave:auto};
 }
 if(Number.isInteger(data?.active)&&r.slots[data.active])r.active=data.active;
 return r
}
function migratedRoster(i,payload){
 const r=newRoster(i);
 for(const m of characters[i].path.slice(0,payload.missionClaims?.[i]||0))if(validCharacter(m.unlock))r.unlocked.push(m.unlock);
 return r
}
export function migrateLegacy(legacy,legacyPayload,rooms=[]){
 function importRoom(p,i){if(rooms[i]&&!p.life?.room)p.life={...p.life,room:rooms[i]};return p}
 const r=empty();
 for(let i=0;i<MAIN_COUNT;i++){
  const name=characters[i].name,p=legacy?.profiles?.[name]||(i===2?legacy?.profiles?.Bradley:null);
  const slot={mainCharacter:i,main:null,autosave:null};
  for(const kind of ['main','autosave'])if(p?.[kind]?.payload){
   const old=p[kind],payload=importRoom({...clone(old.payload),selected:i},i);
   slot[kind]={...record(payload,migratedRoster(i,payload)),savedAt:old.savedAt||Date.now()};
  }
  if(slot.main||slot.autosave)r.slots[i]=slot
 }
 const i=mainValid(legacyPayload?.selected)?legacyPayload.selected:2;
 if(legacyPayload&&Number.isFinite(legacyPayload.cash)&&!r.slots[i]){
  const payload=importRoom({...clone(legacyPayload),selected:i},i),entry=record(payload,migratedRoster(i,payload));
  r.slots[i]={mainCharacter:i,main:entry,autosave:clone(entry)}
 }
 const old=legacy?.active==='Bradley'?'Mr. Genius':legacy?.active;
 const active=characters.findIndex(c=>c.name===old);
 r.active=r.slots[active]?active:r.slots[i]?i:r.slots.findIndex(Boolean);
 if(r.active<0)r.active=null;
 return r
}
export function readCampaign(storage){
 try{
  const raw=storage.getItem(KEY);
  if(raw!==null)return normalizeCampaign(JSON.parse(raw));
  const read=k=>{try{return JSON.parse(storage.getItem(k)||'null')}catch{return null}};
  return migrateLegacy(read('fls2027-profile-saves-v1'),read('mh-demo'),Array.from({length:MAIN_COUNT},(_,i)=>read('mh-room-v1-'+i)))
 }catch{return empty()}
}
export function writeCampaign(storage,registry){
 try{storage.setItem(KEY,JSON.stringify(registry));return true}catch{return false}
}
export function chooseEntry(slot,kind){return kind==='main'?slot?.main:kind==='autosave'?slot?.autosave:slot?.autosave||slot?.main}
