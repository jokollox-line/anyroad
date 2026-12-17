import {models} from './vehicle-pack.mjs';
import {roadPoint,segmentRectDistance,rectsOverlap,landRect} from './world-planner.mjs';
import {stopSite} from './transit.mjs';
import {followGrade} from './terrain.mjs';

export function parkingStreet(s){
 const t=s.tags;
 return s.len>=20&&!/motorway|trunk|path|cycleway|footway|steps|track/.test(t.highway)&&
  t.junction!=='roundabout'&&t.bridge!=='yes'&&t.tunnel!=='yes'&&!stopSite(s)&&
  !['no','no_parking','no_stopping'].includes(t.parking)&&
  ((s.id*37+13)%100)<(t.cityGrid?48:34);
}
export function parkingPlan(m,onLand,nearby){
 const chunks=new Map(),lots=[];
 for(const s of m.segments){
   if(!parkingStreet(s)||s.width<5.4)continue;
   const side=s.id%2===0?1:-1;
   const count=Math.min(1+(s.id*17%5),Math.floor((s.len-12)/6.3));
   for(let i=0;i<count;i++){
     const seed=(s.id*73+i*19)>>>0,index=seed%models.length,model=models[index];
     const t=.5+(i-(count-1)/2)*6.3/s.len;
     const r={...roadPoint(s,t,side*(s.width-1.22)),hx:model.w/2,hz:model.l/2,index,seed,street:s.id};
     if(side<0)r.heading+=Math.PI;
     if(!landRect(r,onLand)||[...m.pois.values()].some(p=>Math.hypot(p.x-r.x,p.z-r.z)<8))continue;
     if(nearby(m,r.x,r.z,15).some(other=>other!==s&&segmentRectDistance(other,r)<other.width+.55))continue;
     const cx=Math.floor(r.x/80),cz=Math.floor(r.z/80);
     let overlap=false;
     for(let a=cx-1;a<=cx+1;a++)for(let b=cz-1;b<=cz+1;b++)
       if(chunks.get(a+','+b)?.some(p=>rectsOverlap(p,r,.65)))overlap=true;
     if(overlap)continue;
     const key=cx+','+cz;
     if(!chunks.has(key))chunks.set(key,[]);
     chunks.get(key).push(r);lots.push(r);
   }
 }
 return {chunks,lots};
}
const paint=[0xd4d8d5,0x405e75,0x923934,0x48514e,0xd7c5a1,0x275e63,0x393841,0xe6e1d4,0x92999b];
const fixed={black:0x202126,windows:0x304656,headlights:0xfff1cb,taillights:0xbb292d,
 grey:0x939598,'body black':0x222326,'body white':0xd9dede,tires:0x1e2021,wheels:0xb8bdc1,'rear lights':0xb12124};
function bytes(s){return new DataView(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)}
// Each face stores one paint slot plus three uint16 vertex indices.
export function parkedMesh(T,r){
 const model=models[r.index],v=bytes(model.v),f=bytes(model.f);
 const colors=model.colors.map(k=>new T.Color(fixed[k]??paint[r.seed%paint.length]));
 const pos=new Float32Array(f.byteLength/7*9),rgb=new Float32Array(pos.length);
 for(let i=0,j=0;i<f.byteLength;i+=7){
   const color=colors[f.getUint8(i)];
   for(let k=1;k<=5;k+=2){
     const idx=f.getUint16(i+k,true)*6;
     color.toArray(rgb,j);
     for(let axis=0;axis<6;axis+=2)pos[j++]=v.getInt16(idx+axis,true)*.001;
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(pos,3));
 geo.setAttribute('color',new T.BufferAttribute(rgb,3));geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.55}));
 mesh.castShadow=mesh.receiveShadow=true;mesh.position.set(r.x,.05,r.z);
 return mesh;
}
export function addParking(T,g,m,key){
 for(const r of m.parking.chunks.get(key)||[]){
   const mesh=parkedMesh(T,r);
   followGrade(mesh,m.height,r.heading,.05);g.add(mesh);
 }
}
