import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characters as profiles,newRoster} from '../campaign.mjs';
import {LIMIT,KEY,record,readCampaign,empty} from '../campaign-saves.mjs';
const source=readFileSync(new URL('../index.html',import.meta.url),'utf8');
// Execute the exact menu function with the same imported names used by the game.
// No "characters" global is provided: this catches accidental unbound references.
const start=source.indexOf('function listSaves('),end=source.indexOf('function confirmDelete(',start);
assert(start>=0&&end>start);
const draw=new Function('profiles','LIMIT','saveRegistry','root',`
 const gameMode='career',activeSlot=null,panel=root,$=()=>root;
 ${source.slice(start,end)}
 listSaves(true);
 return root.innerHTML;`);
const render=registry=>draw(profiles,LIMIT,registry,{hidden:true,innerHTML:'',querySelectorAll:()=>[]});
function storage(entries={}){return {getItem:k=>entries[k]??null,setItem(){throw Error('Startup must not write or delete saves')}}}
const blank=render(readCampaign(storage()));
assert.equal((blank.match(/data-new=/g)||[]).length,10);
const savedAt=Date.UTC(2027,0,1);
const oldEntry={savedAt,payload:{selected:2,cash:319,xp:220,missionClaims:[0,0,1]}};
const old=JSON.stringify({active:'Bradley',profiles:{Bradley:{main:oldEntry,autosave:{...oldEntry,payload:{...oldEntry.payload,cash:417}}}}});
const legacy=readCampaign(storage({'fls2027-profile-saves-v1':old}));
const migrated=render(legacy);
assert(migrated.includes('Mr. Genius')&&migrated.includes('€319')&&migrated.includes('€417'));
assert(migrated.includes('data-load="2:main"')&&migrated.includes('data-load="2:autosave"'));
assert(legacy.slots[2].autosave.roster.unlocked.includes(5));
assert.equal((migrated.match(/data-new=/g)||[]).length,9);
const v2=empty();const roster=newRoster(0);roster.unlocked.push(3);
v2.slots[7]={mainCharacter:0,main:record({selected:0,cash:250,xp:0},roster),autosave:record({selected:3,cash:447,xp:100},roster)};v2.active=7;
const raw=JSON.stringify(v2),loaded=readCampaign(storage({[KEY]:raw})),html=render(loaded);
assert(html.includes('JoKollox')&&html.includes('Rita Borg')&&html.includes('€447'));
assert(html.includes('data-load="7:autosave"'));
assert.deepEqual(loaded.slots[7].autosave.payload,v2.slots[7].autosave.payload);
assert.equal(JSON.stringify(v2),raw);
const full=empty();full.slots.fill(v2.slots[7]);assert.equal((render(full).match(/data-new=/g)||[]).length,0);
console.log('PASS empty slots, migrated legacy saves, current autosaves, side character display, full capacity and no startup storage writes');
