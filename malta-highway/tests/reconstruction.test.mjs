import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {envelopes,architecture,placeLayer} from '../reconstruction.mjs';
import {createWorldPlan,chunkKey} from '../world-planner.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const data=read('data/districts.json'),rings=read('data/pilot-footprints.json');
const assets=read('assets/config/assets.json').assets.filter(a=>a.id.startsWith('mt_'));
const ids=new Set(assets.map(a=>a.id));
assert.equal(ids.size,38);
assert.equal(data.metadata.sha256,rings.metadata.sha256);
assert.equal(data.districts.length,new Set(data.districts.map(d=>d[0])).size);
for(const [id,x,y,d,w,a,h,method] of data.sites){
 const ring=rings.ways[id];
 assert.deepEqual(ring[0],ring.at(-1));
 assert(x>14.46&&x<14.49&&y>35.89&&y<35.92&&d>=w&&h>0&&Number.isFinite(a));
 assert(['building:levels','height','estimate'].includes(method));
}
assert(data.places.length>=50);
assert.equal(new Set(data.places.map(p=>p[0])).size,data.places.length);
for(const [id,name,cat,x,y,city] of data.places){
 assert(/^(node|way)\/\d+$/.test(id)&&name&&cat&&x>14.3&&x<14.59&&y>35.79&&y<36.01);
 assert(data.districts.some(d=>d[0]===city));
}
for(const a of assets){
 const b=readFileSync(new URL('../assets/'+a.path,import.meta.url));
 const g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
 assert.equal(g.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+g.accessors[p.indices].count/3,0),a.triangles);
 assert(a.triangles<6000&&b.length<90000&&g.materials.length<=16);
 assert(a.bounds_m[0][1]>=0&&a.dimensions_m.every(x=>x>0));
 if(a.category==='vehicles')assert.equal(g.nodes.filter(n=>/^wheel_[FR][LR]$/.test(n.name)).length,4);
}
for(const profile of new Set(data.districts.map(t=>t[4]))){
 const variants=new Set(Array.from({length:16},(_,seed)=>architecture({seed,profile,distance:0}).id));
 assert.equal(variants.size,4);
 for(const id of variants)assert(ids.has(id));
}
const project=([x,z])=>[x,z],cityAt=()=>({name:'San Ġwann',profile:'dense',d:0});
const sites=envelopes(data,project,cityAt);
for(const r of sites)assert(ids.has(architecture(r).id));
const r={...sites[0],x:79.99,z:-.01};
const plan=createWorldPlan({segments:[],sites:[r,{...r,x:80.01,id:'other'}],onLand:()=>true});
assert.equal(plan.buildings.length,1);
assert.deepEqual(plan.byChunk.get(chunkKey(r.x,r.z)),[r]);
const s={tags:{highway:'residential'},len:20},m={pois:new Map()};
const layer=placeLayer(data,m,{project,geoLocalSegments:()=>[{...s,tags:{access:'private'}},s],geoPoint:()=>({x:14.48,z:35.9}),segmentT:()=>.5,directionAllowed:()=>true,onGeoLand:()=>true});
assert.equal(layer.length,1);
assert.equal(layer[0].s,s);
console.log('PASS district data, parcel seam, asset budgets, access and overlapping stops');
