// Geographic road routing and save-safe gameplay primitives (no renderer dependencies).
export const nodeKey=(x,z)=>Math.round(x*10)+','+Math.round(z*10);
export function directions(tags={}) {
 const one=String(tags.oneway||'').toLowerCase();
 if(one==='-1')return [-1];
 if(['yes','1','true'].includes(one)||(!['no','0','false'].includes(one)&&(tags.junction==='roundabout'||tags.highway==='motorway')))return [1];
 return [1,-1];
}
export function point(s,t){return{x:s.ax+(s.bx-s.ax)*t,z:s.az+(s.bz-s.az)*t}}
export function fraction(s,x,z){return Math.max(0,Math.min(1,((x-s.ax)*(s.bx-s.ax)+(z-s.az)*(s.bz-s.az))/(s.len*s.len)))}
export function graphFor(segments){
 const nodes=new Map();
 const get=(x,z)=>{const k=nodeKey(x,z);if(!nodes.has(k))nodes.set(k,{k,x,z,out:[]});return nodes.get(k)};
 for(const s of segments){if(s.tags?.access==='no'||s.tags?.access==='private'||s.tags?.motor_vehicle==='no')continue;
  const a=get(s.ax,s.az),b=get(s.bx,s.bz);
  for(const d of directions(s.tags)){const from=d===1?a:b,to=d===1?b:a;from.out.push({to:to.k,len:s.len})}
 }
 return nodes;
}
class Heap{
 a=[];
 push(v){const a=this.a;a.push(v);let i=a.length-1;while(i){const p=(i-1)>>1;if(a[p].f<=v.f)break;a[i]=a[p];i=p}a[i]=v}
 pop(){const a=this.a,root=a[0],last=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let j=i*2+1;if(j+1<a.length&&a[j+1].f<a[j].f)j++;if(a[j].f>=last.f)break;a[i]=a[j];i=j}a[i]=last}return root}
}
export function routeBetween(graph,start,end){
 if(!start||!end||!start.s||!end.s)return null;
 const a=start.s,b=end.s,at=start.t,bt=end.t,origin=point(a,at),dest=point(b,bt),starts=[],goals=new Map();
 const allowed=s=>s.tags?.access!=='no'&&s.tags?.access!=='private'&&s.tags?.motor_vehicle!=='no';
 if(!allowed(a)||!allowed(b))return null;
 const ends=s=>[nodeKey(s.ax,s.az),nodeKey(s.bx,s.bz)],ak=ends(a),bk=ends(b);
 for(const d of directions(a.tags))starts.push([ak[d===1?1:0],a.len*(d===1?1-at:at)]);
 for(const d of directions(b.tags)){const k=bk[d===1?0:1],cost=b.len*(d===1?bt:1-bt);goals.set(k,Math.min(goals.get(k)??Infinity,cost))}
 let best=Infinity,finish=null,direct=false;
 if(a.id===b.id&&directions(a.tags).some(d=>(bt-at)*d>=-1e-8)){best=Math.abs(bt-at)*a.len;direct=true}
 const distances=new Map(),prev=new Map(),heap=new Heap(),heuristic=n=>Math.hypot(n.x-dest.x,n.z-dest.z);
 for(const [k,g] of starts){const n=graph.get(k);if(n&&g<(distances.get(k)??Infinity)){distances.set(k,g);prev.set(k,null);heap.push({k,g,f:g+heuristic(n)})}}
 while(heap.a.length){const v=heap.pop();if(v.g!==distances.get(v.k))continue;if(v.f>=best)break;
  if(goals.has(v.k)&&v.g+goals.get(v.k)<best){best=v.g+goals.get(v.k);finish=v.k;direct=false}
  for(const e of graph.get(v.k).out){const g=v.g+e.len;if(g>=(distances.get(e.to)??Infinity))continue;distances.set(e.to,g);prev.set(e.to,v.k);heap.push({k:e.to,g,f:g+heuristic(graph.get(e.to))})}
 }
 if(!Number.isFinite(best))return null;
 if(direct)return{points:[origin,dest],distance:best};
 const path=[];for(let k=finish;k!==null;k=prev.get(k)){const n=graph.get(k);path.push({x:n.x,z:n.z})}
 return{points:[origin,...path.reverse(),dest],distance:best};
}
export function normalMission(raw){
 const n=Number(raw?.number);return{number:Number.isSafeInteger(n)&&n>0?n:1,stage:['pickup','delivery'].includes(raw?.stage)?raw.stage:'pickup',items:Array.isArray(raw?.items)?raw.items.filter(x=>typeof x==='string').slice(0,12):[],completed:Number.isSafeInteger(raw?.completed)&&raw.completed>=0?raw.completed:0,pickup:typeof raw?.pickup==='string'?raw.pickup:null,drop:typeof raw?.drop==='string'?raw.drop:null};
}
export function completeMission(m,expected){if(m.number!==expected||m.stage!=='delivery')return null;return{number:m.number+1,stage:'pickup',items:[],completed:m.completed+1,pickup:null,drop:null}}
export function fuelPurchase(cash,fuel,price=1.34){const litres=Math.max(0,Math.min(65-fuel,Math.max(0,cash)/price));return{litres,cash:Math.max(0,cash-litres*price),fuel:Math.min(65,fuel+litres)}}
export function dashState(speed,throttle,top){const kmh=Math.abs(speed)*3.6,gear=speed<-.5?'R':kmh<1&&!throttle?'N':String(Math.min(6,1+Math.floor(kmh/Math.max(14,top*3.6/6))));const rpm=gear==='N'?800+Number(throttle)*1300:Math.min(6200,850+(kmh%Math.max(14,top*3.6/6))*145+Number(throttle)*350);return{kmh,gear,rpm}}

export function reachableStops(graph,origin){
 const s=origin.s,keys=[nodeKey(s.ax,s.az),nodeKey(s.bx,s.bz)],dirs=directions(s.tags),reverse=new Map();
 for(const [k,n] of graph)for(const e of n.out){if(!reverse.has(e.to))reverse.set(e.to,[]);reverse.get(e.to).push(k)}
 function visit(seeds,back){const seen=new Set(),stack=[...seeds];while(stack.length){const k=stack.pop();if(seen.has(k)||!graph.has(k))continue;seen.add(k);for(const q of back?reverse.get(k)||[]:graph.get(k).out.map(e=>e.to))if(!seen.has(q))stack.push(q)}return seen}
 const from=visit(dirs.map(d=>keys[d===1?1:0]),false),to=visit(dirs.map(d=>keys[d===1?0:1]),true);
 return s=>{if(s.tags?.access==='private'||s.tags?.access==='no'||s.tags?.motor_vehicle==='no')return false;const k=[nodeKey(s.ax,s.az),nodeKey(s.bx,s.bz)];return directions(s.tags).some(d=>from.has(k[d===1?0:1]))&&directions(s.tags).some(d=>to.has(k[d===1?1:0]))};
}
