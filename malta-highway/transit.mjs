export function cityBus(T,box,wheelAssembly,seed){
 const car=new T.Group(),w=2.43,h=3.08,l=8.65;
 Object.assign(car.userData,{kind:'bus',variantSeed:seed,assetSpec:[w,h,l],length:l,wheels:[],brakes:[]});
 box(car,0,1.66,0,w,2.77,l,0xe9efe9);
 box(car,0,2.04,0,w+.022,1.24,l+.026,0x203949);
 box(car,0,.76,0,w+.03,.8,l+.04,0x4ca467);
 box(car,0,2.83,l/2+.015,2.12,.33,.06,0x192329);
 box(car,0,2.83,l/2+.051,1.52,.092,.03,0xffbb39);
 box(car,0,h-.065,-.65,1.58,.13,3.8,0xabb9b8);
 for(const side of [-1,1]){
   for(let j=0;j<7;j++)box(car,side*w*.507,2.03,-4.18+j*1.36,.063,1.25,.076,0x8eaaab);
   for(const z of [-2.54,2.55])car.userData.wheels.push(wheelAssembly(car,side*1.061,.47,z,.47,.25));
   box(car,side*.88,.79,l/2+.036,.38,.16,.07,0xfff1bc);
   const light=box(car,side*1.02,.91,-l/2-.036,.17,.4,.06,0xaf2631);
   light.material=new T.MeshStandardMaterial({color:0xb1242a,emissive:0xff2211});
   car.userData.brakes.push(light);
 }
 for(const z of [.12,3.65]){
   box(car,1.238,1.51,z,.052,2.32,1.05,0x17313e);
   box(car,1.27,1.51,z,.02,2.31,.04,0x778588);
 }
 return car;
}
export function stopSite(s){
 return s.len>26&&s.width>=3.55&&(s.tags.cityGrid?s.id%5===0:s.id%4===0)&&s.tags.tunnel!=='yes'&&
   !/motorway|trunk/.test(s.tags.highway)&&s.tags.junction!=='roundabout';
}
export function stopPole(T,g,r,box){
 const post=new T.Group();post.position.set(r.x,0,r.z);post.rotation.y=r.heading;g.add(post);
 box(post,0,1.57,0,.086,2.8,.086,0x354748);
 box(post,0,2.7,0,.72,.72,.105,0x2479a7);
 box(post,0,1.55,0,.38,.58,.098,0xf6f1dc);
 for(const s of [-1,1]){
   box(post,0,2.72,.064*s,.46,.39,.025,0xffffff);
   box(post,0,2.78,.082*s,.37,.16,.018,0x225871);
   for(const x of [-.14,.14])box(post,x,2.5,.07*s,.08,.105,.04,0x183744);
   for(let i=0;i<5;i++)box(post,0,1.71-i*.078,.06*s,.27,.021,.024,0x425262);
 }
 g.userData.blockers.push({x:r.x,z:r.z,r:.05});
}
