export const SAVE_KEY='fls2027-profile-saves-v1';
export const emptySlots=()=>({main:null,autosave:null});
export function normalize(raw,names){
 const root=raw&&typeof raw==='object'?raw:{},out={version:1,profiles:{}};
 for(const n of names){const p=root.profiles?.[n]||(n==='Mr. Genius'&&root.profiles?.Bradley)||{};out.profiles[n]={main:p.main??null,autosave:p.autosave??null}}
 if(root.active==="Bradley")out.active="Mr. Genius";else if(names.includes(root.active))out.active=root.active;
 return out
}
export function read(storage,names){try{return normalize(JSON.parse(storage.getItem(SAVE_KEY)||'{}'),names)}catch{return normalize(null,names)}}
export function write(storage,data){try{storage.setItem(SAVE_KEY,JSON.stringify(data));return true}catch{return false}}
export function clone(value){return JSON.parse(JSON.stringify(value))}
export function slot(profile,type){return profile?.[type]||null}
export function meta(payload){return {cash:payload.cash??0,xp:payload.xp??0,level:payload.xp?Math.floor(payload.xp/200)+1:1,dayHour:payload.dayHour??8,savedAt:Date.now()}}
