import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {graphFor,routeBetween,reachableStops,fraction,point} from '../gameplay/navigation.mjs';
import {ASSET_MANIFEST,facadeStyle} from '../gameplay/assets.mjs';
const read=p=>readFileSync(new URL('../data/'+p,import.meta.url),'utf8');
const manifest=JSON.parse(read('map-manifest.json')),data=JSON.parse(manifest.parts.map(read).join(''));
const project=([lon,lat])=>[(lon-14.45)*111320*Math.cos(35.88*Math.PI/180)*.42,-(lat-35.88)*111320*.42];
const segments=[];for(const f of data.features){if(f.properties.layer!=='road')continue;for(const l of (f.geometry.type==='LineString'?[f.geometry.coordinates]:f.geometry.type==='MultiLineString'?f.geometry.coordinates:[])){for(let i=1;i<l.length;i++){const [ax,az]=project(l[i-1]),[bx,bz]=project(l[i]),len=Math.hypot(bx-ax,bz-az);if(len<.02)continue;segments.push({id:segments.length,ax,az,bx,bz,len,tags:f.properties})}}}
const graph=graphFor(segments),near=(x,z)=>segments.reduce((best,s)=>{const t=fraction(s,x,z),p=point(s,t),d=Math.hypot(p.x-x,p.z-z);return !best||d<best.d?{s,t,d}:best},null);
const origin=near(...project([14.475,35.908])),target=near(...project([14.462,35.897])),reachable=reachableStops(graph,origin),route=routeBetween(graph,origin,target);
assert(route&&route.distance>0,'route San Ġwann to Birkirkara');assert(reachable(target.s),'return reachable');assert(segments.filter(reachable).length>segments.length*.9,'large connected component');
assert.equal(ASSET_MANIFEST.vehicles.length,8);assert.deepEqual(facadeStyle(100,31),facadeStyle(100,31));
console.log(JSON.stringify({features:data.features.length,segments:segments.length,nodes:graph.size,reachableSegments:segments.filter(reachable).length,exampleRouteMetres:Math.round(route.distance/.42),points:route.points.length}));
