const shops=[
 ['Il-Mosta','Green Again','Funds native tree planting',0x27745b,[['Seed tin',3],['Reusable bag',5],['Compost caddy',12]]],
 ['Ħamrun','Helping Hands','Funds meals for families',0xa54e3e,[['Warm scarf',6],['School bag',10],['Wool blanket',15]]],
 ['Buġibba','Paws & Co.','Funds shelter food and vet care',0x395da4,[['Cat toy',3],['Pet bowl',5],['Dog lead',9]]],
 ['Il-Mosta','Wied Gardens','Large nursery',0x28583b,[['Basil',3],['Lavender',6],['Aloe',8],['Olive tree',24],['Carob tree',30]],3],
 ['Buġibba','Bay Plants','Small nursery',0x247566,[['Mint',3],['Sea lavender',6],['Aloe',8]],1],
 ['Birżebbuġa','South Grove','Medium nursery',0x527132,[['Thyme',3],['Rosemary',5],['Jasmine',9],['Lemon tree',18]],2]
];
const names=['Mario','Rita','Joseph','Anna','Luke','Maria','Paul','Claudia','Mark','Sarah','John','Claire','David','Lisa'];
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function assignSites(m,segmentT,point,allowed){
 const candidates=[];
 for(const b of m.worldPlan.buildings){
  if(!b.frontage||b.landmark||b.hz<1.8)continue;
  const s=m.segments[b.source],tags=s.tags,t=segmentT(s,b.x,b.z);
  if(s.width<4.2||Math.min(t,1-t)*s.len<5||!allowed(s,b.side)||tags.bridge==='yes'||tags.tunnel==='yes'||tags.junction==='roundabout'||['private','no'].includes(tags.access)||/motorway|trunk/.test(tags.highway))continue;
  const bay=point(s,t,b.side*(s.width-1.68)),door=point(s,t,b.side*(s.width+1.68));
  if(distance(door,b)>b.hx+1.5||m.worldPlan.signs.some(a=>distance(a,door)<2))continue;
  candidates.push({b,s,t,bay,door});
 }
 const anchor=m.pois.get('0:pickup');
 function place(q,size=0){
  const ranked=candidates.filter(({b})=>b.city===q.city&&!b.site).map(c=>({...c,score:c.b.distance+(5.55-c.s.width)*175-Math.min(3,c.b.hz)*25+(size===3&&c.b.hz<2.6?500:0)})).sort((a,b)=>a.score-b.score);
  for(const {b,s,t,bay,door} of ranked){
   if([...m.pois.values()].some(p=>p!==q&&distance(p,bay)<(p.type==="pickup"?65:16)))continue;
   if(anchor&&!m.router(anchor,{s,t}))continue;
   Object.assign(q,bay,{s,t,door,side:b.side});
   b.site=q;m.pois.set(q.id,q);return true;
  }
  return false;
 }
 for(const [i,[city,name,theme,color,items,size]] of shops.entries())
  place({id:'shop:'+i,city,name,theme,color,items,size,type:size?'nursery':'charity'},size);
 for(const q of [...m.pois.values()])if(q.type==='client'){
  q.client=(names[parseInt(q.id)]||'Alex')+' '+['Borg','Galea','Zammit','Camilleri','Calleja','Vella','Grech','Farrugia','Agius','Muscat','Mifsud','Debono','Pace','Gatt','Caruana'][parseInt(q.id)];q.name=q.client+' · '+q.city;
  if(!place(q))m.pois.delete(q.id);
 }
}
export function fitsBay(q,r,speed,slide){
 if(!q||Math.abs(speed)>.25||slide>.25)return false;
 const a=q.angle,c=Math.cos(a),s=Math.sin(a),dx=r.x-q.x,dz=r.z-q.z;
 const u=Math.abs(Math.sin(r.a-a)),v=Math.abs(Math.cos(r.a-a));
 return Math.abs(dx*c-dz*s)+v*r.w+u*r.l<=1.68&&Math.abs(dx*s+dz*c)+u*r.w+v*r.l<=4.5;
}
export function premises(T,g,b,box,ball){
 const q=b.site,n=-b.side,f=n*b.hx,d=2*b.hz,w=2*b.hx,color=q.color||0x316469;
 const block=(x,y,z,a,h,l,c)=>box(g,x,y,z,a,h,l,c);
 const pane=0x516878,stone=0xe6d2ad;
 if(q.size){
  const depth=Math.min(w,2.1+q.size*1.53);
  block(0,.12,0,w,.24,d,0xc3b89b);
  for(const z of [-1,1])for(const x of [0,depth-.12])block(f-n*(x+.06),1.52,z*(b.hz-.12),.11,2.8,.11,color);
  block(f-n*depth/2,2.94,0,depth,.14,d,0x82aa86);
  block(f-n*(depth-.1),1.54,0,.15,2.78,d,0x628886);
  for(let i=0;i<q.size;i++)for(const side of [-1,1]){
   const x=f-n*(.63+i*1.5),z=side*(b.hz-.62),h=.32+i*.24;
   block(x,.46,z,.6,.45,.6,0xb4603c);block(x,.69+h/2,z,.085,h,.085,0x775331);
   ball(g,x,.73+h,z,.44,side===1?0x43894f:0x537031);
  }
 }else{
  const h=q.client?6.55:3.55;
  block(0,h/2,0,w,h,d,stone);block(0,h,0,w,.18,d,0xf5ebd7);
  block(f,.13,0,.48,.26,1.35,0xd1bc95);
  block(f,1.29,0,.14,2.1,1.04,color);block(f+n*.08,1.89,0,.04,.62,.75,pane);
  ball(g,f+n*.1,1.18,.39,.055,0xe7bd69);
  for(const side of [-1,1]){
   const z=side*b.hz*.64;
   block(f,1.5,z,.12,q.client?1.32:1.9,b.hz*.51,pane);
   block(f,.79,z,.25,.12,b.hz*.55,0xf3e7d4);
   if(!q.client)block(f+n*.24,2.52,z,.58,.12,b.hz*.6,color);
  }
  if(q.client){
   block(f,4.35,0,.15,2.12,1.26,pane);
   block(f+n*.46,3.26,0,1.02,.16,2.55,0xf2e5cb);
   block(f+n*.92,4.35,0,.08,.08,2.52,color);
   for(const side of [-1,1]){
    for(const y of [3.58,4.35])block(f+n*.46,y,side*1.21,.96,.065,.065,color);
    for(let j=1;j<=6;j++)block(f+n*j*.14,3.84,side*1.21,.04,1,.04,color)
   }
   if(b.seed%3===0){block(f+n*.43,3.5,.87,.38,.32,.4,0xb75f42);ball(g,f+n*.43,3.88,.87,.28,0x52784a)}
   for(let i=-5;i<=5;i++)block(f+n*.92,3.84,i*.24,.045,1,.045,color);
  }
 }
 if(!q.client){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=144;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fillRect(0,0,768,144);
  ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 69px sans-serif';ctx.fillText(q.name,384,72,740);
  ctx.font='36px sans-serif';ctx.fillText(q.size?q.theme:'Charity shop • '+q.theme,384,123,740);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(Math.min(d,4.6),.84),new T.MeshBasicMaterial({map}));
  sign.position.set(f+n*.13,2.97,0);sign.rotation.y=n*Math.PI/2;sign.userData.ownedSignTexture=map;g.add(sign);
 }
}
