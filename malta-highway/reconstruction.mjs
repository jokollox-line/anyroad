// WGS84 OSM centres and oriented envelopes. Districts share the existing world grid.
import {GEO_SCALE} from './world-planner.mjs';
export async function districtData(){
 try{
  const res=await fetch(new URL('./data/districts.json',import.meta.url),{signal:AbortSignal.timeout(6000)});
  const d=await res.json();
  if(d.metadata.version===1&&d.districts.length&&Array.isArray(d.sites)&&Array.isArray(d.places))return d;
 }catch{}
 return {districts:[],sites:[],places:[]};
}

// OSM way centroids from the same extract as districts.json. Sizes are artistic estimates.
const anchors=[
 [33808113,14.5123033,35.9002015,'dome',18,16,29],
 [138447196,14.5208779,35.872951,'bell',17,13,21],
 [553337759,14.5094263,35.8959085,'gate',6,16,8],
 [561356942,14.508274,35.8956181,'fountain',6,6,3],
 [138392060,14.4849414,35.8997335,'ramp',4,3,1.3],
 [1032041296,14.504269,35.9028376,'bastion',6,17,12],
 [1032041298,14.5060903,35.903219,'bastion',6,17,12]
];
export function envelopes(data,project,cityAt){
 const list=[];
 function add(id,lon,lat,depth,width,heading,height,asset,method){
  const [x,z]=project([lon,lat]),city=cityAt(x,z);
  list.push({id:'osm:way/'+id,seed:id,kind:'building',city:city.name,distance:city.d,
   x,z,hx:depth*GEO_SCALE/2,hz:width*GEO_SCALE/2,heading,height:height*GEO_SCALE,
   side:1,frontage:0,asset,heightSource:method,profile:city.profile});
 }
 for(const [id,x,y,key,d,w,h] of anchors)add(id,x,y,d,w,0,h,'mt_'+key,'estimate');
 for(const [id,x,y,d,w,a,h,method] of data.sites)add(id,x,y,d,w,a,h,null,method);
 for(const [key,,cat,lon,lat] of data.places){
  const prop={bus_stop:['shelter',1.7,3.4,2.6],park:['bench',.6,2,1],cafe:['planter',1.3,1.3,1.8]}[cat];
  if(!prop)continue;
  const [name,d,w,h]=prop;
  const [type,id]=key.split('/');
  add(Number(id),lon,lat,d,w,0,h,'mt_'+name,'estimate');
  list.at(-1).id='osm:'+type+'/'+id;
  list.at(-1).prop=true;
 }
 return list;
}
const floorCount={dense:4,coast:6,villa:2,village:2,rural:1,historic:3};
export function architecture(r){
 if(r.asset)return {id:r.asset,height:r.height};
 const style=r.distance>470&&!r.height?'rural':r.profile;
 if(!Object.hasOwn(floorCount,style))return null;
 const n=Math.abs(r.seed*31+Math.floor(r.seed/7))%4;
 return {id:'mt_'+style+n,height:r.height??((floorCount[style]+n%2)*3.1+1.2)*GEO_SCALE};
}

const services={fuel:'fuel',car_repair:'garage',convenience:'store',supermarket:'store',restaurant:'store',cafe:'store',hardware:'pickup',doityourself:'pickup'};
export function placeLayer(data,m,{project,geoLocalSegments,geoPoint,segmentT,directionAllowed,onGeoLand}){
 const seen=[];
 for(const [key,name,category,lon,lat,city] of data.places){
  const id='osm:'+key;
  if(m.pois.has(id)||!(lon>14.3&&lon<14.59&&lat>35.79&&lat<36.01))continue;
  const [x,z]=project([lon,lat]);
  let best;
  for(const s of geoLocalSegments(m,x,z,90)){
   const t=s.tags;
   if(s.len<4||/^(motorway|trunk|path|footway|cycleway|steps|pedestrian)/.test(t.highway)||t.tunnel==='yes'||t.bridge==='yes'||
    [t.access,t.vehicle,t.motor_vehicle,t.motorcar].some(v=>['private','no','customers','delivery','agricultural'].includes(v))||
    !directionAllowed(s,1)&&!directionAllowed(s,-1))continue;
   const f=Math.max(.08,Math.min(.92,segmentT(s,x,z))),p=geoPoint(s,f);
   const distance=Math.hypot(p.x-x,p.z-z);
   if(distance>90||distance>=(best?.distance??Infinity)||!onGeoLand(m,p.x,p.z))continue;
   best={s,t:f,x:p.x,z:p.z,distance};
  }
  if(!best||[...m.pois.values()].some(q=>Math.hypot(best.x-q.x,best.z-q.z)<8))continue;
  const place={...best,id,name,city,category,lon,lat,type:services[category]||'visit'};
  m.pois.set(id,place);
  seen.push(place);
 }
 return seen;
}
export function findPlaces(places,go){
 const input=document.getElementById('findPlace'),results=document.getElementById('matches');
 const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('ħ','h').replaceAll('_',' ');
 function refresh(){
  results.replaceChildren();
  const terms=fold(input.value).trim().split(/\s+/);
  for(const p of places){
   const label=p.name+' · '+p.city+' · '+p.category.replaceAll('_',' ');
   if(!terms.every(t=>fold(label).includes(t)))continue;
   const b=document.createElement('button');
   b.textContent=label;
   b.onclick=()=>go(p);
   results.append(b);
  }
  if(!results.childElementCount)results.textContent='No matching road access found.';
 }
 input.oninput=refresh;
 refresh();
 input.focus();
}
