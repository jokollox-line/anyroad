export const characters=[
 {name:'JoKollox',story:'Build Finishline from one van into an island-wide business.',attrs:[9,8,15,12],skills:[2,1,4,3],district:1,color:0x202426,model:'delivery_worker',path:[
  {title:'First contracts',metric:'deliveries',target:3,reward:150,unlock:3},
  {title:'Growing the business',metric:'deliveries',target:10,reward:350}]},
 {name:'Carlos Tal-Wied',story:'Discover backroads and master difficult deliveries.',attrs:[11,14,10,13],skills:[3,4,1,2],district:8,color:0x647d89,model:'casual_man',path:[
  {title:'Know the island',metric:'localities',target:2,reward:120,unlock:4},
  {title:'Explore three towns',metric:'localities',target:3,reward:220}]},
 {name:'Mr. Genius',story:'Become Malta’s master craftsman.',attrs:[14,10,11,9],skills:[4,2,2,1],district:14,color:0x44464a,model:'construction_worker',path:[
  {title:'Restore your vehicle',metric:'repairs',target:1,reward:100,unlock:5},
  {title:'Fleet maintenance',metric:'repairs',target:5,reward:300}]},
 {name:'Rita Borg',story:'A painter building a reputation through small residential projects.',attrs:[9,12,13,11],skills:[3,1,2,2],district:3,color:0x915a79,model:'casual_woman',path:[
  {title:'A fresh coat',metric:'jobs:0',target:2,reward:100},
  {title:'Word of mouth',metric:'jobs:1',target:3,reward:250}]},
 {name:'Maria Vella',story:'A gardener restoring neglected gardens across the island.',attrs:[10,13,12,10],skills:[2,2,3,1],district:12,color:0x527b44,model:'casual_woman',path:[
  {title:'Growing roots',metric:'jobs:9',target:2,reward:100},
  {title:'A greener village',metric:'jobs:10',target:3,reward:250}]},
 {name:'Tony Grech',story:'A workshop apprentice earning a living through repairs and practical trades.',attrs:[13,11,12,8],skills:[4,2,1,1],district:2,color:0x8c6544,model:'construction_worker',path:[
  {title:'Small fixes',metric:'jobs:5',target:3,reward:100},
  {title:'The workshop',metric:'repairs',target:3,reward:250}]}
];
export const MAIN_COUNT=3;
export const validCharacter=i=>Number.isInteger(i)&&i>=0&&i<characters.length;
export function newRoster(main){return {main,unlocked:[main],characters:{}}}
export function normalizeRoster(raw,main){
 const r=newRoster(main);
 if(raw&&raw.main===main){
  const allowed=new Set([main,...characters[main].path.map(m=>m.unlock).filter(validCharacter)]);
  r.unlocked=[...new Set([main,...(Array.isArray(raw.unlocked)?raw.unlocked:[])])].filter(i=>allowed.has(i));
  for(const i of r.unlocked){const p=raw.characters?.[i];if(p&&typeof p==='object')r.characters[i]=p}
 }
 return r
}
export function unlock(roster,actor,mission){
 if(actor!==roster.main||!validCharacter(mission?.unlock)||roster.unlocked.includes(mission.unlock))return null;
 roster.unlocked.push(mission.unlock);return characters[mission.unlock]
}
export function missionProgress(metric,p){
 if(metric==='deliveries')return p.deliveriesByCharacter?.[p.selected]||0;
 if(metric==='localities')return Math.max(p.visited?.length||0,p.geoCareer?.visited?.length||0);
 if(metric==='repairs')return p.repairJobs||0;
 if(metric.startsWith('jobs:'))return p.life?.jobs?.[metric.slice(5)]||0;
 return 0
}
