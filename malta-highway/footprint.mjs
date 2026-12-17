// Body sizes in metres. Traffic meshes and colliders use the same local dimensions.
export const vans=[[1.86,1.89,4.42],[1.94,1.99,4.98],[2.05,2.58,5.98]];
export function footprint(car,x=car.position.x,z=car.position.z,a=car.rotation.y){
 const [width,,length]=car.userData.assetSpec;
 return {x,z,a,w:width*car.scale.x/2,l:length*car.scale.z/2};
}
export function circleHits(r,x,z,radius){
 const dx=x-r.x,dz=z-r.z,c=Math.cos(r.a),s=Math.sin(r.a);
 const u=Math.max(0,Math.abs(dx*c-dz*s)-r.w);
 const v=Math.max(0,Math.abs(dx*s+dz*c)-r.l);
 return u*u+v*v<radius*radius;
}
export function obstacleHits(body,b,contact){
 if(b.r!==undefined)return circleHits(body,b.x,b.z,b.r);
 if(Math.abs(body.x-b.x)>body.l+body.w+b.hx+b.hz||Math.abs(body.z-b.z)>body.l+body.w+b.hx+b.hz)return false;
 return !!contact(body,{x:b.x,z:b.z,a:b.heading,w:b.hx,l:b.hz});
}
// Index the actual kerbs separately, since they are walkable and do not obstruct cameras.
export function indexKerb(g,b){
 const map=g.userData.kerbs??=new Map();
 const k=Math.floor(b.x/8)+','+Math.floor(b.z/8);
 if(!map.has(k))map.set(k,[]);
 map.get(k).push(b);
}
export function kerbHits(m,body,contact){
 const {x,z}=body;
 for(let a=Math.floor((x-6)/8);a<=Math.floor((x+6)/8);a++)
 for(let b=Math.floor((z-6)/8);b<=Math.floor((z+6)/8);b++){
   const list=m.chunks.get(Math.floor(a/10)+','+Math.floor(b/10))?.userData.kerbs?.get(a+','+b);
   if(list?.some(k=>obstacleHits(body,k,contact)))return true;
 }
 return false;
}
