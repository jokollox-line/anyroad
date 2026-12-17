import {roof,limestone,landmark} from './city.mjs';
import {stopPole,stopSite} from './transit.mjs';
import {indexKerb} from './footprint.mjs';
import {resident} from './pedestrians.mjs';
// Rendering adapter: fitted models and conservative fallback geometry.
export function renderPlannedChunk(T,g,plan,cx,cz,{assetLibrary,box,ball,styleFor,hash,cityAt,addFace,people}){
 const key=cx+','+cz,blockers=g.userData.blockers;
 function groupAt(r){const o=new T.Group();o.position.set(r.x,0,r.z);o.rotation.y=r.heading;g.add(o);return o}
 function building(r){const o=groupAt(r),style=styleFor(r.city,r.distance),h=3.9+Math.floor(hash(r.seed+13)*3)*2.5,w=r.hx*2,d=r.hz*2,choices=r.distance>470?['villa_01','farmhouse_01']:h>7?['apartment_01','apartment_04','apartment_07']:['townhouse_01','townhouse_03','townhouse_06','townhouse_09'];blockers.push({x:r.x,z:r.z,hx:r.hx,hz:r.hz,heading:r.heading});
 if(r.city==='Il-Belt Valletta'){
   const levels=8.1+2.7*(r.seed%3);
   limestone(T,o,r,w,d,levels,box);landmark(T,o,r,levels,box);return;
 }
 const id=choices[Math.abs(r.seed)%choices.length],model=assetLibrary.staticModel(id,w,h,d,-r.side*Math.PI/2);if(model){o.add(model);roof(T,o,r,w,d,h,box);return}
 box(o,0,h/2,0,w,h,d,style.palette[Math.floor(hash(r.seed)*style.palette.length)]);box(o,0,h-.1,0,w,.2,d,style.roof);const front=-r.side*(r.hx-.055);
 for(let y=1.5;y<h-.5;y+=2.6)for(const z of [-d*.26,d*.26]){box(o,front,y,z,.08,1.22,Math.min(1.05,d*.21),0x4c6a73);box(o,front,y-.67,z,.09,.13,Math.min(1.32,d*.24),style.roof)}
 box(o,front,.98,0,.09,1.96,Math.min(1,d*.24),style.shutters[Math.abs(r.seed)%style.shutters.length]);
 if(h>6&&hash(r.seed+2)<style.balcony)box(o,front,3.55,d*.18,.1,1.22,Math.min(2,d*.48),style.shutters[Math.abs(r.seed+1)%style.shutters.length]);assetLibrary.deferredStatic(o,id,w,h,d,-r.side*Math.PI/2);roof(T,o,r,w,d,h,box);
 }
 function field(r){const o=groupAt(r),id=['field_01','field_02','field_03'][Math.floor(hash(r.seed)*3)],patch=new T.Group();o.add(patch);const model=assetLibrary.staticModel(id,r.hx*2,.18,r.hz*2);if(model)patch.add(model);else{box(patch,0,.035,0,r.hx*2,.07,r.hz*2,0x9c9963);for(let z=-r.hz+.25;z<r.hz-.1;z+=.55)box(patch,0,.09,z,r.hx*1.7,.05,.13,0x777e47);assetLibrary.deferredStatic(patch,id,r.hx*2,.18,r.hz*2)}
 const wallGroup=new T.Group();wallGroup.position.x=r.side*(r.hx-.2);
 blockers.push({x:r.x+Math.cos(r.heading)*wallGroup.position.x,z:r.z-Math.sin(r.heading)*wallGroup.position.x,hx:.13,hz:r.hz*.85,heading:r.heading,height:.36});o.add(wallGroup);const wall=assetLibrary.staticModel('rubble_wall',.26,.36,r.hz*1.7);if(wall)wallGroup.add(wall);else{box(wallGroup,0,.16,0,.22,.32,r.hz*1.7,0xb6a17f);assetLibrary.deferredStatic(wallGroup,'rubble_wall',.26,.36,r.hz*1.7)}
 if(hash(r.seed+7)>.45){const plant=assetLibrary.staticModel('prickly_pear_01',.65,.42,.65)||assetLibrary.staticModel('dry_grass',.6,.24,.6);if(plant)o.add(plant);else assetLibrary.request('prickly_pear_01',6)}
 }
 function sign(r){const o=groupAt(r);blockers.push({x:r.x,z:r.z,r:.14});const model=r.type!=='wayfinding'?assetLibrary.staticModel(r.type,.85,2.25,.15):null;if(model){o.add(model);return}
 box(o,0,1.05,0,.075,2.1,.075,0x72787a);const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';
 if(r.type.startsWith('sign_speed_')){x.fillStyle='white';x.strokeStyle='#c42827';x.lineWidth=11;x.beginPath();x.arc(128,64,52,0,Math.PI*2);x.fill();x.stroke();x.fillStyle='#111';x.font='bold 54px sans-serif';x.fillText(r.caption,128,64)}
 else if(r.type==='sign_give_way'||r.type==='sign_roundabout'){const give=r.type==='sign_give_way';x.fillStyle='white';x.strokeStyle='#c42827';x.lineWidth=9;x.beginPath();x.moveTo(128,give?109:10);x.lineTo(188,give?20:108);x.lineTo(68,give?20:108);x.closePath();x.fill();x.stroke();if(!give){x.fillStyle='#222';x.font='bold 45px sans-serif';x.fillText('⟳',128,76)}}
 else{x.fillStyle='#276a88';x.fillRect(4,4,248,120);x.strokeStyle='#f0eee3';x.lineWidth=3;x.strokeRect(7,7,242,114);x.fillStyle='white';const words=r.caption.split(' · ');x.font='bold 19px sans-serif';x.fillText(words[0].slice(0,26),128,words.length>1?46:64,228);if(words[1]){x.font='15px sans-serif';x.fillText(words[1].slice(0,25),128,80,228)}}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const panel=new T.Mesh(new T.PlaneGeometry(1.45,.725),new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,depthWrite:false}));panel.position.set(0,2.04,.055);panel.userData.ownedSignTexture=tex;o.add(panel);if(/^sign_speed_(20|30|40|50|60|70|80)$/.test(r.type)||['sign_give_way','sign_roundabout'].includes(r.type))assetLibrary.deferredStatic(o,r.type,.85,2.25,.15)
 }
 for(const r of plan.byChunk.get(key)||[]){if(r.kind==='building')building(r);else if(r.kind==='field')field(r);else if(r.kind==='sign')sign(r);else if(r.kind==='lamp'){const o=groupAt(r),lamp=assetLibrary.staticModel('streetlight_01',.5,4.7,.5);blockers.push({x:r.x,z:r.z,r:.12});if(lamp)o.add(lamp);else{box(o,0,2.35,0,.12,4.7,.12,0x535b5d);box(o,0,4.65,0,.54,.15,.28,0xe6dfc7);assetLibrary.deferredStatic(o,'streetlight_01',.5,4.7,.5)}}}
 const ribbons=plan.ribbonsFor(cx,cz);g.userData.walks=ribbons.length;
 for(const r of ribbons){const slab=box(g,r.x,.105,r.z,r.hx*2,.21,r.hz*2,0xc3b9a6);slab.rotation.y=r.heading;const k=r.kerb,kerb=box(g,k.x,.13,k.z,k.hx*2,.26,k.hz*2,0xe1d7bf);kerb.rotation.y=k.heading;
 indexKerb(g,k);
 const s=plan.roads?.[r.segment];
 if(s&&stopSite(s)){
   const midX=(s.ax+s.bx)/2,midZ=(s.az+s.bz)/2;
   const along=((r.x-midX)*(s.bx-s.ax)+(r.z-midZ)*(s.bz-s.az))/s.len;
   if(along>=-r.hz-1e-6&&along<r.hz-1e-6){
     const x=r.x-.59*r.side*Math.cos(r.heading),z=r.z+.59*r.side*Math.sin(r.heading);
     stopPole(T,g,{...r,x,z},box);plan.stops.add(s.id+','+r.side);
   }
 }
}
 // Merge adjacent valid intervals before assigning pedestrians, preserving continuous walking.
 const paths=new Map();for(const r of ribbons){const [_,id,i,side]=r.id.split(':'),k=id+':'+side;if(!paths.has(k))paths.set(k,[]);paths.get(k).push({...r,index:Number(i)})}
 for(const path of paths.values()){if(people.length>=35)break;path.sort((a,b)=>a.index-b.index);let run=[];const runs=[];for(const r of path){if(run.length&&r.index!==run.at(-1).index+1){runs.push(run);run=[]}run.push(r)}if(run.length)runs.push(run);for(const line of runs){if(people.length>=35)break;const a=line[0],b=line.at(-1),seed=Number(a.id.split(':')[1])*37+a.index*3+(a.side===1?1:0),hz=(Math.hypot(b.x-a.x,b.z-a.z)+a.hz+b.hz)/2;if(hz<1.6||hash(seed+12)<.94||cityAt(a.x,a.z).d>470)continue;
 const r={...a,x:(a.x+b.x)/2,z:(a.z+b.z)/2,hz};resident(T,g,r,seed,key,people,box,ball,addFace);
 if(hz>3&&seed%3===0&&people.length<35){
   const lead=people.at(-1);
   resident(T,g,r,seed,key,people,box,ball,addFace,true);
   lead.partner=people.at(-1);lead.partner.partner=lead;
   for(const n of [lead,lead.partner]){
     const shift=n.companion?.38:-.38;
     n.person.position.x+=Math.cos(r.heading)*shift;
     n.person.position.z-=Math.sin(r.heading)*shift;
   }
 }
 }}
}
