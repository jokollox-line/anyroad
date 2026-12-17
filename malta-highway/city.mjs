// Game interpretation of the missing inner streets. Perimeter nodes belong to
// the bundled OSM export. Imported maps must keep their original road topology.
const links=[
 [[14.5057954,35.8972897],[14.5128154,35.9017612]],
 [[14.5061639,35.8961716],[14.5144856,35.9014741]],
 [[14.5065693,35.8949082],[14.5153628,35.9009279]],
 [null,[14.5181773,35.9008758]],
 [null,[14.517969,35.8983538]]
];
export function extendCity(data){
 if(!Array.isArray(data?.features)||data.features.some(f=>f.properties?.cityGrid))return data;
 const nodes=new Set(),key=([x,y])=>x.toFixed(7)+','+y.toFixed(7);
 for(const f of data.features){
   if(f.properties?.layer!=='road'||f.geometry?.type!=='LineString')continue;
   for(const p of f.geometry.coordinates)if(p[0]>14.504&&p[0]<14.52)nodes.add(key(p));
 }
 if(!links.flat().every(p=>!p||nodes.has(key(p))))return data;
 const features=data.features.slice(),grid=[];
 function street(coordinates,name,width){
   features.push({type:'Feature',properties:{layer:'road',highway:'residential',cityGrid:true,
     name,width:String(width),lanes:'2',maxspeed:'30',oneway:'no'},geometry:{type:'LineString',coordinates}});
 }
 for(let r=-2;r<=2;r++){
   const row=[];
   for(let k=-2;k<=2;k++)row.push([14.51185+.001225*k+.00085*r,35.89816+.00078*k-.00086*r]);
   grid.push(row);
   const [start,end]=links[r+2];
   street([start,...row,end].filter(Boolean),['Marsamxett rise','Old bakery lane','Republic promenade','Merchants quarter','Harbour lane'][r+2],r===0?8:6.4);
 }
 for(let k=0;k<5;k++)street(grid.map(row=>row[k]),'Valletta cross street '+(k+1),6);
 return {...data,features};
}

export function roof(T,o,r,w,d,h,box){
 if(r.city==='Il-Belt Valletta'||r.distance>470||r.seed%7!==0||Math.min(w,d)<3)return;
 for(const z of [-.68,.68]){
   const rack=new T.Group();rack.position.set(0,h+.39,z);rack.rotation.z=.24;o.add(rack);
   box(rack,0,0,0,2.38,.085,1.26,0xa0adb3);
   for(const x of [-.58,.58])box(rack,x,.053,0,1.13,.036,1.19,0x163758);
   for(const x of [-.87,-.29,.29,.87])box(rack,x,.078,0,.016,.009,1.15,0x758fa2);
   box(o,0,h+.14,z,1.25,.28,.16,0x677379);
 }
}
export function limestone(T,o,r,w,d,h,box){
 const stone=[0xd9bf8d,0xe6ce9d,0xcfae79,0xe9d5a9][r.seed%4];
 const paint=[0x235444,0x8d3f32,0x234567,0x425854][Math.floor(r.seed/7)%4];
 const x=-r.side*(w/2-.025);
 box(o,0,h/2-.36,0,w,h+.72,d,stone);
 box(o,0,h,0,w+.18,.25,d+.18,0xf2deb3);
 box(o,x,1.22,0,.13,2.44,1.12,paint);
 for(let y=3.85;y<h-.5;y+=2.7){
   box(o,x,y-1,0,.56,.18,d*.94,0xecd6a6);
   for(const z of [-d*.3,d*.3])box(o,x,y,z,.16,1.39,.76,paint);
   const balcony=x-r.side*.27;
   box(o,balcony,y,0,.63,1.94,1.7,paint);
   for(const z of [-.54,0,.54])box(o,balcony-r.side*.325,y+.19,z,.035,.91,.44,0x91acaf);
   box(o,balcony,y+1,0,.8,.14,1.91,paint);
 }
}
export function skyline(T,plan){
 const sites=plan.buildings.filter(b=>b.city==='Il-Belt Valletta'&&b.frontage>0&&Math.min(b.hx,b.hz)>2.35);
 for(const [kind,x,z] of [['dome',2356,-930],['spire',2322,-925]]){
   const b=sites.filter(b=>!b.landmark).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
   if(b)b.landmark=kind;
 }
}
export function landmark(T,o,r,h,box){
 if(!r.landmark)return;
 const dome=r.landmark==='dome';
 const part=(geometry,y,color)=>{
   const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color}));
   m.position.y=y;m.castShadow=true;o.add(m);
 };
 box(o,0,h+3,0,4.1,6,4.1,0xe2c893);
 if(dome){
   part(new T.CylinderGeometry(3.2,3.3,3,24),h+7,0xf3d7ab);
   part(new T.SphereGeometry(3.28,24,12,0,Math.PI*2,0,Math.PI/2),h+8.5,0xb68466);
   part(new T.CylinderGeometry(.33,.51,1.7,10),h+12.4,0xe8cda3);
 }else{
   box(o,0,h+9,0,3.7,6,3.7,0xe8cd99);
   part(new T.ConeGeometry(2.6,11,8),h+17.5,0xa88e68);
 }
}
