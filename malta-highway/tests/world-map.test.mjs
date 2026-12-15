import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createWorldPlan,isRound,segmentRectDistance,WALK_WIDTH} from '../world-planner.mjs';
const read=p=>readFileSync(new URL('../data/'+p,import.meta.url),'utf8'),manifest=JSON.parse(read('map-manifest.json')),data=JSON.parse(manifest.parts.map(read).join(''));
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),extract=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)+1));
const {geoNode,onGeoLand}=new Function(extract('function geoNode(','function initGeoScenery(')+extract('function onGeoLand(','function geoChunk(')+'return {geoNode,onGeoLand}')();
const project=([lon,lat])=>[(lon-14.45)*111320*Math.cos(35.88*Math.PI/180)*.42,-(lat-35.88)*111320*.42],segments=[],landRings=[];
for(const f of data.features){const p=f.properties,g=f.geometry;if(p.layer==='mainland'){for(const poly of g.type==='Polygon'?[g.coordinates]:g.coordinates)landRings.push(poly.map(r=>r.map(project)));continue}if(p.layer!=='road')continue;
 const oneWay=!['no','false','0'].includes(String(p.oneway))&&(['yes','true','1','-1'].includes(String(p.oneway))||p.junction==='roundabout'||p.highway==='motorway'),lanes=Math.max(1,Math.min(6,parseInt(p.lanes)||(/motorway|trunk/.test(p.highway)?(oneWay?2:4):oneWay?1:2))),tagWidth=/^\s*\d+(?:\.\d+)?\s*(?:m)?\s*$/.test(String(p.width??''))?parseFloat(p.width):0,width=Math.max(2.1,Math.min(12,tagWidth?tagWidth/2:lanes*1.65+.6));
 for(const line of g.type==='LineString'?[g.coordinates]:g.coordinates){for(let i=1;i<line.length;i++){const [ax,az]=project(line[i-1]),[bx,bz]=project(line[i]),len=Math.hypot(bx-ax,bz-az);if(len<.02)continue;const refs=Array.isArray(p.node_ids)&&p.node_ids.length===line.length?p.node_ids:null;segments.push({id:segments.length,ax,az,bx,bz,len,width,tags:p,nodeA:refs?.[i-1],nodeB:refs?.[i]})}}}
const cities=[["San Ġwann",14.475,35.908],["Birkirkara",14.462,35.897],["Il-Mosta",14.425,35.91],["Ħamrun",14.489,35.886],["Santa Venera",14.477,35.89],["Il-Furjana",14.506,35.895],["Tal-Pietà",14.492,35.894],["Il-Belt Valletta",14.512,35.898],["Ħal Qormi",14.472,35.879],["Is-Siġġiewi",14.437,35.855],["Ħaż-Żebbuġ",14.442,35.87],["Il-Magħtab",14.435,35.938]].map(c=>({name:c[0],p:project(c.slice(1))}));
const cityAt=(x,z)=>{let best={d:Infinity};for(const c of cities){const d=Math.hypot(c.p[0]-x,c.p[1]-z);if(d<best.d)best={name:c.name,d}}return best};
const m={landRings},start=performance.now(),plan=createWorldPlan({segments,nodeKey:geoNode,onLand:(x,z)=>onGeoLand(m,x,z),cityAt,pois:[]}),buildMs=performance.now()-start;
assert(plan.buildings.length>1000&&plan.entries.length>0&&plan.fields.length>0&&plan.signs.length>0);
assert.equal(new Set(plan.buildings.map(b=>b.id)).size,plan.buildings.length);
assert.equal(plan.buildings.filter(plan.masked).length,0,'all building footprints clear roundabout and junction masks');
assert.equal(plan.buildings.filter(b=>plan.nearby(b).some(s=>segmentRectDistance(s,b)<s.width+WALK_WIDTH-1e-6)).length,0,'all building footprints clear carriageway and sidewalk');
const [x,z]=project([14.475,35.908]),walks=plan.ribbonsFor(Math.floor(x/80),Math.floor(z/80));assert(walks.length>0);
console.log(JSON.stringify({segments:segments.length,roundSegments:segments.filter(isRound).length,...plan.stats,buildMs,walks:walks.length,poisIncluded:false}));
