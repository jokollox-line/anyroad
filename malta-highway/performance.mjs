// Render-only spatial partitioning. Keep authoritative road and collision geometry unchanged.
// Every triangle belongs to exactly one tile; boundary vertices are copied, not clipped.
export function partitionTriangles(attributes,index=null,cell=240){
 const p=attributes.position.array??attributes.position,n=p.length/3,triangles=index?index.length/3:n/3;
 if(!Number.isInteger(triangles)||!(cell>0))throw Error('invalid triangle input');
 const descriptors=Object.entries(attributes).map(([name,a])=>({name,array:a.array??a,size:a.itemSize??3}));
 const tiles=new Map();
 for(let t=0;t<triangles;t++){
  const a=index?index[t*3]:t*3,b=index?index[t*3+1]:t*3+1,c=index?index[t*3+2]:t*3+2;
  const x=(p[3*a]+p[3*b]+p[3*c])/3,z=(p[3*a+2]+p[3*b+2]+p[3*c+2])/3;
  const key=Math.floor(x/cell)+','+Math.floor(z/cell);let tile=tiles.get(key);
  if(!tile){tile={key,lookup:new Map(),indices:[],attributes:Object.fromEntries(descriptors.map(d=>[d.name,[]]))};tiles.set(key,tile)}
  for(const old of [a,b,c]){let id=tile.lookup.get(old);if(id===undefined){id=tile.lookup.size;tile.lookup.set(old,id);for(const d of descriptors){const dest=tile.attributes[d.name];for(let j=0;j<d.size;j++)dest.push(d.array[old*d.size+j])}}tile.indices.push(id)}
 }
 return [...tiles.values()].map(t=>({key:t.key,index:t.lookup.size>65535?Uint32Array.from(t.indices):Uint16Array.from(t.indices),attributes:Object.fromEntries(descriptors.map(d=>[d.name,{array:Float32Array.from(t.attributes[d.name]),itemSize:d.size}]))}));
}
export function tileMesh(T,group,geometry,material,{cell=240,castShadow=false,receiveShadow=true}={}){
 const data=partitionTriangles(geometry.attributes,geometry.index?.array,cell),meshes=[];
 for(const t of data){const g=new T.BufferGeometry();for(const [name,a] of Object.entries(t.attributes))g.setAttribute(name,new T.BufferAttribute(a.array,a.itemSize));g.setIndex(new T.BufferAttribute(t.index,1));g.computeBoundingBox();g.computeBoundingSphere();const mesh=new T.Mesh(g,material);mesh.castShadow=castShadow;mesh.receiveShadow=receiveShadow;mesh.name='tile:'+t.key;group.add(mesh);meshes.push(mesh)}
 geometry.dispose();return meshes;
}
// A translated grid reuses exactly overlapping world coordinates; no quantisation of physics.
export function createRollingGrid(n,step,sample){
 const stride=n+1;let values=new Float64Array(stride*stride),scratch=new Float64Array(values.length),ox=null,oz=null,total=0;
 function move(x,z){const ix=Math.round(x/step),iz=Math.round(z/step);if(ix===ox&&iz===oz)return {changed:false,values,samples:0,reused:values.length};
 const dx=ox===null?stride:ix-ox,dz=oz===null?stride:iz-oz;let samples=0;
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const a=i+dx,b=j+dz;const k=j*stride+i;if(a>=0&&a<=n&&b>=0&&b<=n)scratch[k]=values[b*stride+a];else{scratch[k]=sample((ix+i-n/2)*step,(iz+j-n/2)*step);samples++}}
 [values,scratch]=[scratch,values];ox=ix;oz=iz;total+=samples;return {changed:true,values,samples,reused:values.length-samples}}
 return {move,stats:()=>({n,step,total})};
}
// Deterministic bounded cache used only for derived, immutable geometry.
export function boundedCache(limit){const map=new Map();return {get(key){if(!map.has(key))return undefined;const value=map.get(key);map.delete(key);map.set(key,value);return value},set(key,value){map.delete(key);map.set(key,value);if(map.size>limit)map.delete(map.keys().next().value);return value},get size(){return map.size}}}
export function streamCandidates(cx,cz,x,z,vx,vz,quality,loaded){
 const outer=quality===3?2:1,keys=new Set(),out=[];
 function add(a,b){const key=a+','+b;if(keys.has(key)||loaded.has(key))return;keys.add(key);out.push([a,b])}
 for(let a=cx-outer;a<=cx+outer;a++)for(let b=cz-outer;b<=cz+outer;b++)add(a,b);
 if(Math.hypot(vx,vz)>5){const ax=Math.floor((x+vx*2)/80),az=Math.floor((z+vz*2)/80);for(let a=ax-1;a<=ax+1;a++)for(let b=az-1;b<=az+1;b++)if(Math.abs(a-cx)<=2&&Math.abs(b-cz)<=2)add(a,b)}
 const fx=x+vx*1.5,fz=z+vz*1.5;out.sort((a,b)=>(a[0]*80+40-fx)**2+(a[1]*80+40-fz)**2-((b[0]*80+40-fx)**2+(b[1]*80+40-fz)**2));return out;
}

// Long frames must not be discarded forever: distinguish a one-off stall from sustained overload.
export function createQualityGovernor(){
 let mean=16.7,samples=0,start=null,slow=0,fast=0,stalls=0;
 function reset(){mean=16.7;samples=slow=fast=stalls=0;start=null}
 function observe(now,ms,level,automatic,active=true){
  if(!active||!Number.isFinite(ms)||ms<=0){reset();return null}
  if(ms>250){stalls++;mean=Math.min(ms,1000);samples=0;start=now;slow=fast=0;if(stalls>=3){stalls=0;return {fps:Math.round(1000/mean),level:automatic?Math.max(0,level-1):level}}return null}
  stalls=0;mean+=(ms-mean)*.08;samples++;if(start===null)start=now;
  if(now-start<1500||samples<8)return null;start=now;samples=0;const fps=Math.round(1000/mean);if(!automatic)return {fps,level};
  slow=fps<38?slow+1:0;fast=fps>=57?fast+1:0;
  if(slow>=2&&level>0){slow=fast=0;return {fps,level:level-1}}
  if(fast>=6&&level<3){slow=fast=0;return {fps,level:level+1}}
  return {fps,level}
 }
 return {observe,reset};
}
