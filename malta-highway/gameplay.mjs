// Pure geographic gameplay helpers. No DOM, renderer or save I/O.
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function segmentT(s,x,z){return clamp(((x-s.ax)*(s.bx-s.ax)+(z-s.az)*(s.bz-s.az))/(s.len*s.len),0,1)}
export const point=(s,t)=>({x:s.ax+(s.bx-s.ax)*t,z:s.az+(s.bz-s.az)*t});
export function createRouter(segments,nodeKey,allowed){
 const graph=new Map();
 for(const s of segments){if(s.tags?.access==='no'||s.tags?.motor_vehicle==='no'||s.tags?.motorcar==='no')continue;for(const dir of [1,-1]){if(!allowed(s,dir))continue;const a=nodeKey(s,dir<0),b=nodeKey(s,dir>0);if(!graph.has(a))graph.set(a,[]);graph.get(a).push({b,s,dir})}}
 return function route(start,end){
  if(!start?.s||!end?.s)return null;
  const st=clamp(start.t,0,1),et=clamp(end.t,0,1),ss=start.s,es=end.s,initial=point(ss,st),goal=point(es,et);
  let best=Infinity,finish=null;const dist=new Map(),prev=new Map(),heap=[];
  function push(v){let i=heap.length;heap.push(v);while(i){const p=(i-1)>>1;if(heap[p].cost<=v.cost)break;heap[i]=heap[p];i=p}heap[i]=v}
  function pop(){const a=heap[0],v=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1].cost<heap[c].cost)c++;if(heap[c].cost>=v.cost)break;heap[i]=heap[c];i=c}heap[i]=v}return a}
  function relax(k,cost,parent,edge){if(cost>=(dist.get(k)??Infinity))return;dist.set(k,cost);prev.set(k,{parent,edge});push({k,cost})}
  if(ss===es&&((et>=st&&allowed(ss,1))||(et<=st&&allowed(ss,-1)))){best=Math.abs(et-st)*ss.len;finish={direct:true}}
  const destinations=new Map();for(const dir of [1,-1]){if(allowed(ss,dir))relax(nodeKey(ss,dir>0),(dir>0?1-st:st)*ss.len,null,{s:ss,dir});if(allowed(es,dir)){const k=nodeKey(es,dir<0),cost=(dir>0?et:1-et)*es.len;if(cost<(destinations.get(k)??Infinity))destinations.set(k,cost)}}
  while(heap.length){const {k,cost}=pop();if(cost!==dist.get(k))continue;if(cost>=best)break;if(destinations.has(k)&&cost+destinations.get(k)<best){best=cost+destinations.get(k);finish={k}}for(const e of graph.get(k)||[])relax(e.b,cost+e.s.len,k,e)}
  if(!finish)return null;if(finish.direct)return {distance:best,points:[initial,goal],segments:[ss.id]};
  const edges=[];let k=finish.k;while(k!==null){const p=prev.get(k);if(!p)break;edges.push(p.edge);k=p.parent}edges.reverse();
  return {distance:best,points:[initial,...edges.map(e=>point(e.s,e.dir>0?1:0)),goal],segments:[...edges.map(e=>e.s.id),es.id]};
 }
}
export function normalizeCareer(value){const v=value&&typeof value==='object'?value:{};const serial=Number.isSafeInteger(v.serial)&&v.serial>=1?v.serial:1;const mission=v.mission&&v.mission.serial===serial&&typeof v.mission.pickup==='string'&&typeof v.mission.drop==='string'&&v.mission.pickup!==v.mission.drop&&['pickup','delivery'].includes(v.mission.phase)?{serial,pickup:v.mission.pickup,drop:v.mission.drop,phase:v.mission.phase}:null;return {version:1,serial,mission,completed:Number.isSafeInteger(v.completed)&&v.completed>=0?v.completed:0,visited:Array.isArray(v.visited)?[...new Set(v.visited.filter(s=>typeof s==='string'))].slice(0,100):[]}}
export function advanceCareer(state,action,poi){const m=state.mission;if(!m)return null;if(action==='cancel')return {...state,serial:state.serial+1,mission:null};if(action==='pickup'&&m.phase==='pickup'&&m.pickup===poi)return {...state,mission:{...m,phase:'delivery'}};if(action==='deliver'&&m.phase==='delivery'&&m.drop===poi)return {...state,serial:state.serial+1,mission:null,completed:state.completed+1};return null}
export function debit(cash,cost){return Number.isFinite(cash)&&Number.isFinite(cost)&&cost>=0&&cash>=cost?Math.max(0,cash-cost):null}
export function fuelPurchase(cash,fuel,price=1.34){if(!Number.isFinite(cash)||cash<0||!Number.isFinite(fuel)||!Number.isFinite(price)||price<=0)return null;const litres=Math.min(Math.max(0,65-fuel),cash/price);return {litres,cash:Math.max(0,cash-litres*price),fuel:Math.min(65,fuel+litres)}}
export function instruments(speed,steer,fuel,damage,throttle=0,previousGear=1){const kmh=Math.abs(speed)*3.6;let gear=clamp(Number(previousGear)||1,1,6);const shifts=[0,24,44,66,92,122,165];if(kmh>shifts[gear]+4&&gear<6)gear++;else if(gear>1&&kmh<shifts[gear-1]-4)gear--;if(speed<-.3)gear=-1;const rpm=clamp(Math.round(780+kmh/Math.max(1,Math.abs(gear))*94+clamp(throttle,0,1)*450),780,5200);return {kmh:Math.round(kmh),gear,rpm,steer:clamp(steer,-1,1),fuel:Math.round(clamp(fuel,0,65)/65*100),damage:Math.round(clamp(damage,0,100))}}
export function stableLocality(state,candidate,dt){if(!state.current)return {current:candidate,pending:null,time:0,changed:false};if(candidate===state.current)return {current:state.current,pending:null,time:0,changed:false};const time=(state.pending===candidate?state.time:0)+dt;if(time>=2)return {current:candidate,pending:null,time:0,changed:true};return {current:state.current,pending:candidate,time,changed:false}}
