// Fixed world coordinates ensure that visual wear and physical contact agree.
export function roadWear(T,m){
 const cells=new Map(),vertices=[],colors=[];
 const key=(x,z)=>Math.floor(x/12)+','+Math.floor(z/12);
 const rand=n=>((Math.imul(n^0x9e3779b9,1664525)+1013904223)>>>0)/4294967296;
 for(const s of m.segments){
   if(s.len<13||s.tags?.tunnel==='yes')continue;
   for(let j=0;j<Math.ceil(s.len/80);j++){
     const seed=(s.id*14387+j*7919)|0;
     if(rand(seed)>.28)continue;
     const hole=rand(seed*17+99)<.32;
     const t=(j+.26+.48*rand(seed*31))/Math.ceil(s.len/80);
     const fx=(s.bx-s.ax)/s.len,fz=(s.bz-s.az)/s.len;
     const offset=(rand(seed*13)>.5?1:-1)*s.width*(.21+.42*rand(seed*41));
     const x=s.ax+t*(s.bx-s.ax)+fz*offset,z=s.az+t*(s.bz-s.az)-fx*offset;
     const w=hole?.43+rand(seed*3)*.33:.94,d=hole?.6+rand(seed*5)*.51:1.72;
     const rough=hole&&rand(seed*23+123)>.54;
     const depth=hole?(rough?.078+.041*rand(seed*19):.021+.025*rand(seed*19)):-.009;
     const q={x,z,w,d,fx,fz,depth,rough,seed};
     for(let i=-1;i<=1;i++)for(let k=-1;k<=1;k++){
       const id=key(x+i*12,z+k*12);if(!cells.has(id))cells.set(id,[]);cells.get(id).push(q);
     }
     function vertex(i,r,c){
       const a=i*Math.PI/10,edge=hole?.80+.33*rand(seed+(i%20)*12713):.96+.08*rand(seed+i%20*581);
       const curve=f=>hole?f:Math.sign(f)*Math.sqrt(Math.abs(f));
       const u=curve(Math.cos(a))*w*r*edge,v=curve(Math.sin(a))*d*r*edge;
       const px=x+fz*u+fx*v,pz=z-fx*u+fz*v;
       vertices.push(px,m.height(px,pz)+.068,pz);colors.push(c,c*1.02,c*1.05);
     }
     for(let i=0;i<20;i++){
       const chip=rand(seed+i*9377);
       const rim=hole?.058+chip*(rough?.121:.061):.048,inner=hole?(rough?.014:.029)+chip*.016:.069;
       if(hole){
         const edge=.064;
         vertex(i,1,rim);vertex(i,1.14,edge);vertex(i+1,1,rim);
         vertex(i+1,1,rim);vertex(i,1.14,edge);vertex(i+1,1.14,edge);
         if(rough&&chip>.72){
           vertex(i,1,.021);vertex(i+.29,1,.025);vertex(i+.5,1.32+chip*.35,.05);
         }
       }
       vertex(i,0,hole?.008:.057);vertex(i,.78,inner);vertex(i+1,.78,inner);
       vertex(i,.78,inner);vertex(i,1,rim);vertex(i+1,1,rim);
       vertex(i,.78,inner);vertex(i+1,1,rim);vertex(i+1,.78,inner);
     }
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const wear=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.99}));
 wear.receiveShadow=true;m.group.add(wear);
 return function contact(x,z){
   const list=cells.get(key(x,z));if(!list)return 0;
   let y=0;
   for(const q of list){
     const a=x-q.x,b=z-q.z;
     const r=((a*q.fz-b*q.fx)/q.w)**2+((a*q.fx+b*q.fz)/q.d)**2;
     if(r<1.32){
       let u=r;
       if(q.depth>0){
         const angle=(Math.atan2((a*q.fx+b*q.fz)/q.d,(a*q.fz-b*q.fx)/q.w)*10/Math.PI+20)%20;
         const i=Math.floor(angle),t=angle-i;
         const edge=.80+.33*((1-t)*rand(q.seed+i*12713)+t*rand(q.seed+((i+1)%20)*12713));
         u=r/(edge*edge);
       }
       if(u<1)y-=q.depth*(q.rough?1-u**2:(1-u)**2);
     }
   }
   return y;
 };
}

// Damped sprung body, sampled at the four tyre contacts. Never feeds into yaw.
export function suspension(o,contact,heading,speed,dt){
 const {x,z}=o.position,fx=Math.sin(heading),fz=Math.cos(heading);
 const state=o.userData.suspension??=Array.from({length:4},()=>({y:0,v:0}));
 let heave=0,pitch=0,roll=0,i=0;
 for(const axle of [-1,1])for(const side of [-1,1]){
   const [width,,length]=o.userData.assetSpec||[1.9,2,4.42];
   const a=axle*(length*.317)*o.scale.z,b=side*width*.43*o.scale.x;
   const px=x+fx*a+fz*b,pz=z+fz*a-fx*b,s=state[i++];
   const steps=Math.max(2,Math.ceil(dt*120),Math.ceil(Math.abs(speed)*dt/.09)),h=dt/steps;
   for(let j=1;j<=steps;j++){
     const back=(steps-j)*h*speed,target=contact(px-fx*back,pz-fz*back);
     s.v+=((target-s.y)*390-s.v*19)*h;s.y+=s.v*h;
   }
   heave+=s.y;pitch-=s.y*axle;roll+=s.y*side;
 }
 o.position.y+=heave/4;o.rotation.x+=pitch/5.6;o.rotation.z+=roll/3.28;
 return heave/4;
}
