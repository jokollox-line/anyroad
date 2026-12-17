// Terrain-conforming lane paint. Deterministic wear, no changes to road topology.
import {roadProfile} from './world-metrics.mjs';
const dist=(s,x,z)=>{const a=s.bx-s.ax,b=s.bz-s.az,t=Math.max(0,Math.min(1,((x-s.ax)*a+(z-s.az)*b)/(s.len*s.len||1)));return Math.hypot(x-s.ax-t*a,z-s.az-t*b)};
const rand=n=>((Math.imul(n^0x9e3779b9,1664525)+1013904223)>>>0)/4294967296;
export function markingStrips(segments,nodeKey,nearby){
 const nodes=new Map();for(const s of segments)for(const e of [false,true]){const k=nodeKey(s,e);if(!nodes.has(k))nodes.set(k,[]);nodes.get(k).push(s)}
 const out=[],phaseByWay=new Map();for(const s of segments){const way=s.tags?.osm_id??s.id,phase=phaseByWay.get(way)||0;phaseByWay.set(way,phase+s.len);const p=s.profile||roadProfile(s.tags);if(!p.marking||s.len<.45||s.tags?.tunnel==='yes')continue;
 const lines=[];if(p.lanes>1){for(let lane=1;lane<p.lanes;lane++)lines.push({offset:(lane-p.lanes/2)*p.laneWidth,solid:s.tags?.overtaking==='no',kind:'lane'})}
 if(p.major||p.arterial||p.oneway||p.round){for(const side of [-1,1])lines.push({offset:side*Math.min(s.width-.16,p.lanes*p.laneWidth/2+.18),solid:true,kind:'edge'})}
 // Narrow ordinary single lane streets may have no legal centre marking.
 const x=(s.ax+s.bx)/2,z=(s.az+s.bz)/2,neighbors=nearby(x,z,s.len/2+s.width+5);
 const pad=e=>{const links=nodes.get(nodeKey(s,e))||[];return links.length>=3||links.some(t=>t!==s&&(t.tags?.junction==='roundabout')!== (s.tags?.junction==='roundabout'))?Math.max(...links.map(t=>t.width))+1:0};
 const start=pad(false),end=s.len-pad(true),fx=(s.bx-s.ax)/s.len,fz=(s.bz-s.az)/s.len;
 for(const l of lines){const step=l.solid?2:7,paint=l.solid?2:3;for(let at=Math.floor((phase+start)/step)*step-phase;at<end;at+=step){const a=Math.max(at,start),b=Math.min(at+paint,end),len=b-a;if(len<.24)continue;const pos=t=>[s.ax+fx*t+fz*l.offset,s.az+fz*t-fx*l.offset];const checks=[pos(a),pos((a+b)/2),pos(b)],junction=neighbors.some(o=>o!==s&&checks.some(pt=>dist(o,...pt)<o.width-.12)&&Math.abs((o.bx-o.ax)*fx+(o.bz-o.az)*fz)/o.len<.9);if(junction)continue;const seed=(s.id*1079+Math.round(a*13)+Math.round(l.offset*17))|0,wear=rand(seed);if(wear<.045)continue;out.push({a:pos(a),b:pos(b),width:l.kind==='edge'?.13:.115,brightness:wear<.27?.43+wear*.8:.89,kind:l.kind,segment:s.id})}}
 }return out
}
export function markingGeometry(strips,height){const vertices=[],colors=[];for(const s of strips){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],len=Math.hypot(dx,dz),nx=dz/len*s.width/2,nz=-dx/len*s.width/2;const p=[[s.a[0]+nx,s.a[1]+nz],[s.a[0]-nx,s.a[1]-nz],[s.b[0]+nx,s.b[1]+nz],[s.b[0]-nx,s.b[1]-nz]];for(const i of [0,2,1,1,2,3]){const [x,z]=p[i];vertices.push(x,height(x,z)+.059,z);colors.push(s.brightness,s.brightness*.98,s.brightness*.91)}}return{vertices,colors}}
