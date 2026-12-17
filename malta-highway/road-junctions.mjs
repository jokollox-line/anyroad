// Connected road envelope hubs, with one surface cap per actual OSM node and grade.
export function junctionHubs(segments,nodeKey){const nodes=new Map();for(const s of segments)for(const e of [false,true]){const k=nodeKey(s,e),x=e?s.bx:s.ax,z=e?s.bz:s.az;let n=nodes.get(k);if(!n){n={key:k,x,z,r:s.width,segments:[]};nodes.set(k,n)}n.r=Math.max(n.r,s.width);n.segments.push({s,end:e})}return [...nodes.values()]}
export function appendHubs(hubs,positions,uv,indices){for(const h of hubs){const count=Math.max(16,Math.min(48,Math.ceil(h.r*4))),center=positions.length/3;positions.push(h.x,.027,h.z);uv.push(h.x/6,h.z/6);for(let i=0;i<=count;i++){const a=i/count*Math.PI*2,x=h.x+Math.cos(a)*h.r,z=h.z+Math.sin(a)*h.r;positions.push(x,.027,z);uv.push(x/6,z/6);if(i)indices.push(center,center+i+1,center+i)}}}
const point=(s,t,offset)=>{const dx=(s.bx-s.ax)/s.len,dz=(s.bz-s.az)/s.len;return{x:s.ax+(s.bx-s.ax)*t+dz*offset,z:s.az+(s.bz-s.az)*t-dx*offset,angle:Math.atan2(dx,dz)}};
function curve(s,dir,next,offset,nextOffset,r,u){const a=point(s,dir>0?1-r/s.len:r/s.len,offset),b=point(next.s,next.dir>0?r/next.s.len:1-r/next.s.len,nextOffset),j=point(s,dir>0?1:0,0),v=1-u;return{x:v*v*a.x+2*v*u*j.x+u*u*b.x,z:v*v*a.z+2*v*u*j.z+u*u*b.z}}
function radius(s,next){return Math.min(8,s.len*.4,next.s.len*.4,Math.max(3,Math.min(s.width,next.s.width)*1.5))}
export function laneTransition(s,t,dir,next,offset,nextOffset,previous){const base=point(s,t,offset),remain=(dir>0?1-t:t)*s.len,travel=s.len-remain;
 if(previous){const r=radius(previous.s,{s,dir});if(travel<=r&&r>=.3)return {...curve(previous.s,previous.dir,{s,dir},previous.offset,offset,r,.5+.5*travel/r),angle:base.angle}}
 if(next){const r=radius(s,next);if(remain<=r&&r>=.3)return {...curve(s,dir,next,offset,nextOffset,r,(1-remain/r)*.5),angle:base.angle}}
 return base
}
