// Deterministic geographic scenery planning. Scene units equal geographic metres in scale v2.
import {boundedCache} from './performance.mjs';
import {GEO_SCALE} from './world-metrics.mjs';
export {GEO_SCALE};
export const APPROACH_METRES=20, APPROACH=APPROACH_METRES*GEO_SCALE, CHUNK=80, WALK_WIDTH=2.05;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const hash=n=>((Math.sin(n*127.1+311.7)*43758.5453)%1+1)%1;
export const chunkKey=(x,z)=>Math.floor(x/CHUNK)+','+Math.floor(z/CHUNK);
export const isRound=s=>['roundabout','circular'].includes(s.tags?.junction);
const grade=s=>['bridge','tunnel'].some(k=>s.tags?.[k]&&s.tags[k]!=='no');
const highway=s=>s.tags?.highway||'residential';
const major=s=>/^(motorway|trunk)(_|$)/.test(highway(s));
const eligible=s=>!grade(s)&&!isRound(s)&&!major(s)&&!['service','track','path','footway','cycleway','steps','bridleway'].includes(highway(s));
const end=(s,b)=>({x:b?s.bx:s.ax,z:b?s.bz:s.az});
const nodeDefault=(s,b)=>{const p=end(s,b);return Math.round(p.x*100)+','+Math.round(p.z*100)};
export function roadPoint(s,t,side=0){const dx=(s.bx-s.ax)/s.len,dz=(s.bz-s.az)/s.len;return{x:s.ax+(s.bx-s.ax)*t+dz*side,z:s.az+(s.bz-s.az)*t-dx*side,heading:Math.atan2(dx,dz)}}
function local(r,p){const dx=p.x-r.x,dz=p.z-r.z,c=Math.cos(r.heading),s=Math.sin(r.heading);return{x:dx*c-dz*s,z:dx*s+dz*c}}
function world(r,x,z){const c=Math.cos(r.heading),s=Math.sin(r.heading);return{x:r.x+x*c+z*s,z:r.z-x*s+z*c}}
export function corners(r){return[world(r,-r.hx,-r.hz),world(r,r.hx,-r.hz),world(r,r.hx,r.hz),world(r,-r.hx,r.hz)]}
function pointSeg(p,a,b){const x=b.x-a.x,z=b.z-a.z,t=clamp(((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1),0,1);return Math.hypot(p.x-a.x-x*t,p.z-a.z-z*t)}
function cross(a,b,c){return(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)}
function intersects(a,b,c,d){const v=cross(a,b,c),w=cross(a,b,d),x=cross(c,d,a),y=cross(c,d,b);return v*w<=0&&x*y<=0&&Math.max(Math.min(a.x,b.x),Math.min(c.x,d.x))<=Math.min(Math.max(a.x,b.x),Math.max(c.x,d.x))+1e-8&&Math.max(Math.min(a.z,b.z),Math.min(c.z,d.z))<=Math.min(Math.max(a.z,b.z),Math.max(c.z,d.z))+1e-8}
export function segmentRectDistance(s,r){const a=local(r,end(s,false)),b=local(r,end(s,true)),p=[{x:-r.hx,z:-r.hz},{x:r.hx,z:-r.hz},{x:r.hx,z:r.hz},{x:-r.hx,z:r.hz}];if([a,b].some(q=>Math.abs(q.x)<=r.hx&&Math.abs(q.z)<=r.hz))return 0;let d=Infinity;for(let i=0;i<4;i++){const c=p[i],e=p[(i+1)%4];if(intersects(a,b,c,e))return 0;d=Math.min(d,pointSeg(c,a,b),pointSeg(a,c,e),pointSeg(b,c,e))}return d}
export function rectsOverlap(a,b,gap=0){const dx=b.x-a.x,dz=b.z-a.z,axes=r=>[[Math.cos(r.heading),-Math.sin(r.heading)],[Math.sin(r.heading),Math.cos(r.heading)]],aa=axes(a),bb=axes(b);return [...aa,...bb].every(([x,z])=>{const radius=(r,v)=>r.hx*Math.abs(v[0][0]*x+v[0][1]*z)+r.hz*Math.abs(v[1][0]*x+v[1][1]*z);return Math.abs(dx*x+dz*z)<radius(a,aa)+radius(b,bb)+gap-1e-7})}
export function landRect(r,onLand){const nx=Math.max(1,Math.ceil(r.hx*2/1.5)),nz=Math.max(1,Math.ceil(r.hz*2/1.5));for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const p=world(r,-r.hx+2*r.hx*i/nx,-r.hz+2*r.hz*j/nz);if(!onLand(p.x,p.z))return false}return true}
class Grid{
 constructor(cell=32){this.cell=cell;this.buckets=new Map()}
 keys(x,z,r){const out=[];for(let i=Math.floor((x-r)/this.cell);i<=Math.floor((x+r)/this.cell);i++)for(let j=Math.floor((z-r)/this.cell);j<=Math.floor((z+r)/this.cell);j++)out.push(i+','+j);return out}
 put(o,x,z,r){for(const k of this.keys(x,z,r)){if(!this.buckets.has(k))this.buckets.set(k,[]);this.buckets.get(k).push(o)}}
 near(x,z,r){return [...new Set(this.keys(x,z,r).flatMap(k=>this.buckets.get(k)||[]))]}
}
const segRadius=s=>s.len/2+s.width+WALK_WIDTH+6;
const segIndex=segments=>{const g=new Grid();for(const s of segments)g.put(s,(s.ax+s.bx)/2,(s.az+s.bz)/2,segRadius(s));return g};
const rectRadius=r=>Math.hypot(r.hx,r.hz);
function asSegment(s,t0,t1){const a=roadPoint(s,t0),b=roadPoint(s,t1);return {...s,ax:a.x,az:a.z,bx:b.x,bz:b.z,len:s.len*Math.abs(t1-t0)}}
export function junctionClearance(segments,nodeKey=nodeDefault){
 const nodes=new Map();for(const s of segments)for(const e of [false,true]){const k=nodeKey(s,e);if(!nodes.has(k))nodes.set(k,[]);nodes.get(k).push({s,e})}
 const masks=[],entries=[],round=segments.filter(isRound);
 for(const s of round)masks.push({...s,clear:s.width+WALK_WIDTH+2});
 for(const [key,links] of nodes){const rings=links.filter(a=>isRound(a.s)),other=links.filter(a=>!isRound(a.s));
  if(!rings.length){if(links.length>=3){const p=end(links[0].s,links[0].e),w=Math.max(...links.map(a=>a.s.width));masks.push({ax:p.x,az:p.z,bx:p.x,bz:p.z,len:0,clear:w+WALK_WIDTH+1.4,width:w,kind:'junction'})}continue}
  for(const entry of other){entries.push({key,segment:entry.s.id,end:entry.e,x:end(entry.s,entry.e).x,z:end(entry.s,entry.e).z,metres:APPROACH_METRES});const best=new Map(),stack=[{...entry,left:APPROACH}];
   while(stack.length){const {s,e,left}=stack.pop(),k=s.id+':'+e;if(left<.001||left<=(best.get(k)||0))continue;best.set(k,left);const f=Math.min(1,left/s.len),part=asSegment(s,e?1-f:0,e?1:f);masks.push({...part,clear:s.width+WALK_WIDTH+2,kind:'approach',entry:key});if(left>s.len+.001){for(const next of nodes.get(nodeKey(s,!e))||[]){if(next.s!==s&&!isRound(next.s))stack.push({...next,left:left-s.len})}}
   }
  }
 }
 return{masks,entries,nodes}
}
function withinMask(r,s,pad){const limit=pad+rectRadius(r);if(pointSeg(r,end(s,false),end(s,true))>=limit)return false;return segmentRectDistance(s,r)<pad-1e-6}
function roadClear(r,roads,pad=0,skip=null){return roads.every(s=>s===skip||!withinMask(r,s,s.width+pad))}
function reserved(r,pois,pad=5){return pois.every(p=>{const q=local(r,p);return Math.hypot(Math.max(0,Math.abs(q.x)-r.hx),Math.max(0,Math.abs(q.z)-r.hz))>=pad})}
function alongChain(chain,d){let i=0;while(i<chain.length-1&&d>chain[i].len){d-=chain[i].len;i++}return{ s:chain[i],t:clamp(d/chain[i].len,0,1)}}
function chainsFor(segments,nodeKey){const groups=new Map();for(const s of segments.filter(eligible)){const k=s.tags?.osm_id??'seg:'+s.id;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(s)}const chains=[];for(const list of groups.values()){list.sort((a,b)=>a.id-b.id);let chain=[];for(const s of list){const prev=chain.at(-1),dot=prev?((prev.bx-prev.ax)*(s.bx-s.ax)+(prev.bz-prev.az)*(s.bz-s.az))/(prev.len*s.len):1;if(prev&&(nodeKey(prev,true)!==nodeKey(s,false)||dot<.965||Math.abs(s.width-prev.width)>.7)){chains.push(chain);chain=[]}chain.push(s)}if(chain.length)chains.push(chain)}return chains}
export function parseSpeed(raw){const m=String(raw??'').match(/^\s*(\d{1,3})(?:\s*km\/h)?\s*$/i);return m&&Number(m[1])>=10&&Number(m[1])<=130?Number(m[1]):null}
export function directionSet(s){const tag=String(s.tags?.oneway??'').toLowerCase();if(tag==='-1')return[-1];if(['no','false','0'].includes(tag))return[1,-1];return ['yes','true','1'].includes(tag)||isRound(s)||highway(s)==='motorway'?[1]:[1,-1]}
export function signPose(s,t,dir){const p=roadPoint(s,t,dir*(s.width+WALK_WIDTH+.35));return{...p,heading:p.heading+(dir===1?Math.PI:0)}}
function putChunk(map,item){const k=chunkKey(item.x,item.z);if(!map.has(k))map.set(k,[]);map.get(k).push(item)}
export function createWorldPlan({segments,nodeKey=nodeDefault,onLand,cityAt=()=>({name:'',d:0}),pois=[],sites=[]}){
 const roads=segIndex(segments),clear=junctionClearance(segments,nodeKey),maskGrid=new Grid(),occupied=new Grid(),byChunk=new Map(),buildings=[],signs=[],signGrid=new Grid(),fields=[],poiGrid=new Grid();for(const p of pois)poiGrid.put(p,p.x,p.z,0);const clearPOI=(r,pad=5)=>reserved(r,poiGrid.near(r.x,r.z,rectRadius(r)+pad),pad);
 for(const m of clear.masks)maskGrid.put(m,(m.ax+m.bx)/2,(m.az+m.bz)/2,m.len/2+m.clear);
 const nearby=r=>roads.near(r.x,r.z,rectRadius(r)+3);
 const masked=r=>maskGrid.near(r.x,r.z,rectRadius(r)+3).some(s=>withinMask(r,s,s.clear));
 const available=(r,pad=WALK_WIDTH,checkMask=true)=>!occupied.near(r.x,r.z,rectRadius(r)+1).some(q=>Math.hypot(q.x-r.x,q.z-r.z)<rectRadius(q)+rectRadius(r)+.1&&rectsOverlap(r,q,.08))&&roadClear(r,nearby(r),pad)&&(!checkMask||!masked(r))&&clearPOI(r)&&landRect(r,onLand);
 function accept(r){occupied.put(r,r.x,r.z,rectRadius(r));putChunk(byChunk,r)}
 // Reserve real envelopes first. Reject conflicts instead of moving a real site.
 let mapped=0,landmarks=0,props=0;
 for(const r of sites){
  if(!available(r))continue;
  let min=Infinity;
  for(const s of roads.near(r.x,r.z,40)){
   const t=clamp(((r.x-s.ax)*(s.bx-s.ax)+(r.z-s.az)*(s.bz-s.az))/(s.len*s.len),0,1);
   const q=local(r,roadPoint(s,t)),d=Math.hypot(q.x,q.z);
   if(d<min){min=d;r.side=q.x>0?-1:1}
  }
  buildings.push(r);accept(r);
  if(r.prop)props++;else if(r.asset)landmarks++;else mapped++;
 }
 // Ordered parcel passes: street frontage first, then occasional rear row.
 const chains=chainsFor(segments,nodeKey).sort((a,b)=>a[0].id-b[0].id),candidates=[];
 for(const chain of chains){const length=chain.reduce((v,s)=>v+s.len,0);if(length<3.2)continue;const count=Math.max(1,Math.round(length/7.2)),step=length/count;
  for(let i=0;i<count;i++){const {s,t}=alongChain(chain,(i+.5)*step),center=roadPoint(s,t),city=cityAt(center.x,center.z),seed=chain[0].id*31+i;if(city.d>670)continue;const rural=city.d>470;for(const side of [-1,1]){if(rural&&hash(seed+side*11)>.34)continue;const depth=4.2+hash(seed+17)*1.5,width=Math.min(4.4,step*.5-.045);if(width<1.3)continue;
    const p=roadPoint(s,t,side*(s.width+WALK_WIDTH+.85+depth));const r={...p,hx:depth,hz:width,id:'b:'+chain[0].id+':'+i+':'+side,kind:'building',side,seed:seed*2+(side===1?1:0),city:city.name,profile:city.profile,distance:city.d,frontage:step,source:s.id};
    candidates.push(r)
  }}
 }
 for(const r of candidates){if(available(r)){buildings.push(r);accept(r);continue}if(r.distance>470)continue;for(const shrink of [.85,.68]){const q={...r,hz:r.hz*shrink,hx:r.hx*shrink};const shift=world(r,-r.side*(r.hx-q.hx),0);Object.assign(q,shift);q.frontage=r.frontage*shrink;if(available(q)){buildings.push(q);accept(q);break}}}
 for(const r of buildings.slice()){if(r.height||r.distance>300||hash(r.seed+53)>.24)continue;const p=world(r,r.side*(2*r.hx+.25),0),q={...r,...p,id:r.id+':rear',frontage:0};if(available(q)){buildings.push(q);accept(q)}}
 // Roundabout clearings: low field patches only, no tall sightline obstructions.
 for(const s of clear.masks){if(s.kind!=='approach'&&!isRound(s))continue;const mid=roadPoint(s,.5),seed=s.id*43+Math.round(mid.x*7+mid.z*11);for(const side of [-1,1]){const p=roadPoint(s,.5,side*(s.width+WALK_WIDTH+4.0)),r={...p,hx:1.75,hz:Math.max(1,Math.min(3,s.len*.45)),id:'f:'+s.id+':'+Math.round(mid.x*10)+':'+Math.round(mid.z*10)+':'+side,kind:'field',seed,side};if(available(r,WALK_WIDTH,false)){fields.push(r);accept(r)}}}
 // One post per clear location. Higher-priority junction signs get first choice.
 function sign(s,t,dir,type,caption='',arrow='straight'){
   const p=signPose(s,t,dir);
   const r={...p,hx:.14,hz:.14,id:'s:'+s.id+':'+dir+':'+type,source:s.id,kind:'sign',type,caption,arrow,dir};
   if(!roadClear(r,nearby(r),WALK_WIDTH+.06)||!clearPOI(r,2)||!landRect(r,onLand)||
     occupied.near(r.x,r.z,2).some(q=>rectsOverlap(r,q,.12))||
     signGrid.near(r.x,r.z,7).some(q=>Math.hypot(q.x-r.x,q.z-r.z)<6))return false;
   signs.push(r);signGrid.put(r,r.x,r.z,1);accept(r);return true;
 }
 // Trace short road pieces back from an entry without crossing a different junction.
 function upstream(s,dir,distance,type,caption='',arrow='straight'){
   const visited=new Set();
   while(s&&!visited.has(s.id)&&!isRound(s)&&directionSet(s).includes(dir)){
     visited.add(s.id);
     if(distance<=s.len){
       const t=dir===1?1-distance/s.len:distance/s.len;
       if(sign(s,t,dir,type,caption,arrow))return true;
       distance+=1.8;
       if(distance<=s.len&&sign(s,dir===1?1-distance/s.len:distance/s.len,dir,type,caption,arrow))return true;
     }
     distance=Math.max(1,distance-s.len);
     const links=clear.nodes.get(nodeKey(s,dir<0));
     if(links?.length!==2)break;
     const other=links.find(item=>item.s!==s);
     if(!other)break;
     s=other.s;dir=other.e?1:-1;
   }
   return false;
 }
 for(const e of clear.entries){
   const link=clear.nodes.get(e.key)?.find(a=>a.s.id===e.segment&&a.e===e.end);
   if(!link)continue;
   const dir=e.end?1:-1;
   const edge=Math.max(...clear.nodes.get(e.key).filter(a=>isRound(a.s)).map(a=>a.s.width));
   const setback=edge+WALK_WIDTH+.7;
   upstream(link.s,dir,setback,'sign_give_way');
   upstream(link.s,dir,setback+APPROACH,'sign_roundabout');
 }
 // Target the real outgoing road and use its signed destinations, never a nearby town guess.
 for(const links of clear.nodes.values()){
   if(links.length<3||links.some(a=>isRound(a.s)))continue;
   for(const incoming of links){
     const s=incoming.s,dir=incoming.e?1:-1;
     if(!directionSet(s).includes(dir))continue;
     for(const exit of links){
       const out=exit.s,d=exit.e?-1:1;
       if(out===s||!directionSet(out).includes(d))continue;
       const raw=d===1?(out.tags?.['destination:forward']??out.tags?.destination):out.tags?.['destination:backward'];
       if(!raw)continue;
       const caption=String(raw).split(';').map(v=>v.trim()).filter(Boolean).slice(0,3).join(';');
       const angle=Math.atan2(d*(out.bx-out.ax),d*(out.bz-out.az))-Math.atan2(dir*(s.bx-s.ax),dir*(s.bz-s.az));
       const delta=Math.atan2(Math.sin(angle),Math.cos(angle));
       if(!caption||Math.abs(delta)>2.48)continue;
       const arrow=Math.abs(delta)<.42?'straight':delta>0?'left':'right';
       if(upstream(s,dir,13,'destination',caption,arrow))break;
     }
   }
 }
 const waySigns=new Set(),lampGrid=new Grid();
 for(const s of segments){
   if(grade(s)||isRound(s))continue;
   const dirs=directionSet(s),way=s.tags?.osm_id??s.id;
   for(const dir of dirs){
     if(dirs.length===1&&!s.tags?.['oneway:conditional']){
       const endLinks=clear.nodes.get(nodeKey(s,dir>0))||[];
       const startLinks=clear.nodes.get(nodeKey(s,dir<0))||[];
       const dist=Math.min(.72,Math.max(7,s.width+3)/s.len);
       if(s.len>=5&&endLinks.length>=3&&!endLinks.some(l=>isRound(l.s)))
         sign(s,dir===1?1-dist:dist,-dir,'no_entry');
       if(s.len>=6&&startLinks.length>=3&&!startLinks.some(l=>isRound(l.s)))
         sign(s,dir===1?dist:1-dist,dir,'one_way');
     }
     const limit=parseSpeed(s.tags?.maxspeed),k=way+':'+dir+':'+limit;
     if(s.len>=6&&limit!==null&&!waySigns.has(k)&&sign(s,.5,dir,'sign_speed_'+limit,String(limit)))waySigns.add(k);
   }
 }
 // The plaque belongs to the actual frontage, not a fictional direction board.
 const roadsById=new Map(segments.map(s=>[s.id,s])),plaques=new Grid(24);
 for(const b of buildings){
   if(!b.frontage||b.hz<1.6)continue;
   const road=roadsById.get(b.source),name=road?.tags?.['name:mt']||road?.tags?.name;
   if(!name||road.tags.cityGrid||!eligible(road))continue;
   if(plaques.near(b.x,b.z,42).some(p=>p.name===name&&Math.hypot(p.x-b.x,p.z-b.z)<42))continue;
   b.plaque=String(name).trim();plaques.put({x:b.x,z:b.z,name},b.x,b.z,1);
 }
 // Lamps share the same shoulder and occupancy tests; never inside junction sightline masks.
 for(const s of segments){if(!eligible(s)||s.len<6)continue;const city=cityAt((s.ax+s.bx)/2,(s.az+s.bz)/2);if(city.d>420)continue;for(const dir of directionSet(s)){const pose=signPose(s,.5,dir),r={...pose,hx:.12,hz:.12,id:'lamp:'+s.id+':'+dir,kind:'lamp'};if(lampGrid.near(r.x,r.z,18).some(q=>Math.hypot(q.x-r.x,q.z-r.z)<18)||signGrid.near(r.x,r.z,4).some(q=>Math.hypot(q.x-r.x,q.z-r.z)<4)||!available(r,WALK_WIDTH+.06))continue;lampGrid.put(r,r.x,r.z,1);accept(r)}}
 // Sidewalk/kerb ribbons are streamed; ownership by interval midpoint.
 const ribbonCache=boundedCache(4096),chunkRibbons=boundedCache(48);function rawRibbons(s){const cached=ribbonCache.get(s.id);if(cached!==undefined)return cached;const out=[];if(grade(s)||major(s)||['track','path','footway','cycleway','steps'].includes(highway(s)))return out;{const n=Math.max(1,Math.ceil(s.len/1.25));for(let i=0;i<n;i++){const t=(i+.5)/n;for(const side of [-1,1]){const p=roadPoint(s,t,side*(s.width+1.07));const r={...p,hx:.91,hz:s.len/n*.5,id:'w:'+s.id+':'+i+':'+side,kind:'walk',side};if(!landRect(r,onLand)||!roadClear(r,nearby(r),.025,s)||!clearPOI(r,2))continue;const edge=roadPoint(s,t,side*(s.width+.075)),kerb={...edge,hx:.07,hz:r.hz};if(!roadClear(kerb,nearby(kerb),.005,s)||!landRect(kerb,onLand))continue;out.push({...r,kerb,segment:s.id})}}}ribbonCache.set(s.id,out);return out}
 function ribbonsFor(cx,cz){const key=cx+','+cz,cached=chunkRibbons.get(key);if(cached!==undefined)return cached;const x=cx*CHUNK+CHUNK/2,z=cz*CHUNK+CHUNK/2,grid=new Grid(8),all=[];for(const s of roads.near(x,z,CHUNK)){for(const r of rawRibbons(s)){if(Math.abs(r.x-x)>CHUNK/2+6||Math.abs(r.z-z)>CHUNK/2+6)continue;all.push(r);grid.put(r,r.x,r.z,rectRadius(r)+2)}}return chunkRibbons.set(key,all.filter(r=>chunkKey(r.x,r.z)===key&&!grid.near(r.x,r.z,rectRadius(r)+2).some(q=>q.segment<r.segment&&(rectsOverlap(r,q)||rectsOverlap(r,q.kerb)||rectsOverlap(r.kerb,q)||rectsOverlap(r.kerb,q.kerb)))))}
 return{byChunk,buildings,fields,signs,entries:clear.entries,masks:clear.masks,ribbonsFor,nearby,masked,stats:{mapped,landmarks,props,eligibleFrontage:candidates.reduce((v,p)=>v+p.frontage,0),acceptedFrontage:buildings.reduce((v,p)=>v+p.frontage,0),buildings:buildings.length,fields:fields.length,signs:signs.length,roundaboutApproaches:clear.entries.length}}
}
