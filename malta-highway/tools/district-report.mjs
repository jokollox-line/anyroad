import {readFileSync} from 'node:fs';
const data=JSON.parse(readFileSync(new URL('../data/districts.json',import.meta.url)));
console.table(data.districts.map(([name,,,node,style,places,envelopes])=>({
 name,node,style,places,envelopes,coverage:envelopes?'pilot':'procedural'
})).sort((a,b)=>a.name.localeCompare(b.name)));
