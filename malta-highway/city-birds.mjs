// Each bird stays with a streamed frontage. Its sound follows the moving body.
export function cityBird(T,a,b,id,box,ball){
 const pigeon=id%5<3,robin=id%5===3,scale=pigeon?1:.53;
 const feathers=pigeon?0x8995a8:robin?0x806854:0x9a7850,dark=pigeon?0x41495a:0x574032;
 const body=new T.Group();a.add(body);body.scale.setScalar(scale);
 ball(body,0,.118,0,.09,feathers).scale.set(.91,.9,1.43);
 ball(body,0,.151,.078,.073,pigeon?0x365957:robin?0xe67031:0xe1ccad);
 const head=new T.Group();body.add(head);head.position.set(0,.214,.102);
 ball(head,0,0,0,.059,dark);box(head,0,-.01,.066,.027,.02,.055,0xd1ae70);
 box(body,0,.118,-.144,.09,.019,.13,dark).rotation.x=.12;
 const wings=[],legs=[];
 for(const side of [-1,1]){
  ball(head,side*.048,.01,.024,.009,0x151719);
  const pivot=new T.Group();body.add(pivot);pivot.position.set(.051*side,.152,0);
  ball(pivot,side*.094,0,-.019,.063,feathers).scale.set(1.78,.26,1);
  box(pivot,side*.223,0,-.049,.135,.014,.082,dark);
  const leg=box(body,.034*side,.036,0,.013,.072,.013,0xb2684e);
  legs.push(leg);wings.push(pivot)
 }
 const perch={x:a.position.x,z:a.position.z};
 const nx=-b.side*Math.cos(b.heading),nz=b.side*Math.sin(b.heading);
 const shelf=b.site?.size?3.04:2.43;
 if(!b.site?.size)box(a.parent,perch.x-nx*.23,shelf-.05,perch.z-nz*.23,.66,.1,.48,0xd1bd99).rotation.y=b.heading;
 else {perch.x-=nx*.75;perch.z-=nz*.75}
 const baseX=perch.x+nx*(b.site?.size?2.54:1.82),baseZ=perch.z+nz*(b.site?.size?2.54:1.82);
 const span=Math.min(1.55,b.hz*.6);
 const info={x:perch.x,z:perch.z,bird:true,kind:pigeon?'pigeon':robin?'robin':'sparrow'};
 const duration=pigeon?1.63:1.27;
 let phase=id%4===0?'rest':'walk',timer=1+id%7,elapsed=0,from,to,started=false;
 let kerbside=false;
 function ground(m,t){
  const inset=kerbside?2.16:0;
  const x=baseX+nz*span*t+nx*inset,z=baseZ-nx*span*t+nz*inset;
  return {x,z,y:m.height(x,z)+(kerbside?.045:.22)}
 }
 const unsafe=(p,m,focus)=>Math.hypot(p.x-focus.x,p.z-focus.z)<3.8||
  m.cars.some(n=>Math.hypot(p.x-n.car.position.x,p.z-n.car.position.z)<4.2)||
  m.people.some(n=>Math.hypot(p.x-n.person.position.x,p.z-n.person.position.z)<1.15);
 function flight(target,next){from=a.position.clone();to=target;phase=next;elapsed=0}
 info.tick=(m,dt,time,focus,hour)=>{
  if(!started&&id%4===1&&!b.site){
   const road=m.segments[b.source];
   const clear=road.width>4&&!m.parking.lots.some(r=>Math.hypot(baseX-r.x,baseZ-r.z)<6);
   kerbside=clear;
  }
  const night=hour<5.4||hour>19.6;
  const roof={...perch,y:m.height(perch.x,perch.z)+shelf};
  if(!started){if(night||phase==='rest'){phase='rest';a.position.set(roof.x,roof.y,roof.z)}
   else {const p=ground(m,0);a.position.set(p.x,p.y,p.z)}started=true}
  timer-=dt;
  const step=Math.sin(time*(pigeon?11:17)+id);
  if(phase==='walk'){
   const t=Math.sin(time*.48+id),p=ground(m,t);
   a.position.set(p.x,p.y,p.z);
   a.rotation.y=Math.atan2(nz,-nx)+(Math.cos(time*.48+id)<0?Math.PI:0);
   if(timer<=0||night||unsafe(p,m,focus))flight(roof,'rise')
  }else if(phase==='rest'&&timer<=0&&!night){
   const p=ground(m,Math.sin((time+duration)*.48+id));
   if(!unsafe(p,m,focus))flight(p,'land')
  }
  const flying=phase==='rise'||phase==='land';
  if(flying){
   elapsed+=dt;const t=Math.min(1,elapsed/duration),arc=Math.sin(Math.PI*t);
   const x=from.x+(to.x-from.x)*t+nx*arc*3,z=from.z+(to.z-from.z)*t+nz*arc*3;
   a.rotation.y=Math.atan2(x-a.position.x,z-a.position.z);
   a.position.set(x,from.y+(to.y-from.y)*t+arc*2.35,z);
   if(phase==='land'&&t>.6&&unsafe(to,m,focus))flight(roof,'rise');
   else if(t===1){phase=phase==='rise'?'rest':'walk';timer=3+(id%7)+2*Math.random()}
  }
  for(let i=0;i<2;i++){
   wings[i].rotation.z=(i?1:-1)*(flying?Math.sin(time*(pigeon?34:51)+id)*.96:-1.35);
   wings[i].scale.x=flying?1:.43;
   legs[i].rotation.x=flying?1.18:phase==='walk'?step*(i?1:-1)*.52:0
  }
  body.position.y=phase==='walk'?(pigeon?.007:.035)*Math.abs(step):0;
  head.rotation.x=phase==='walk'?Math.max(0,Math.sin(time*3+id))**8*.85:0;
  head.position.z=.102+(phase==='walk'?.025*step:0);head.rotation.y=.35*Math.sin(time*2+id);
  info.x=a.position.x;info.z=a.position.z
 };
 a.userData.liveBird=true;return info
}
export function tickBirds(m,dt,time,focus,hour){
 for(const g of m.chunks.values())for(const item of g.userData.animals||[])if(item.tick)item.tick(m,dt,time,focus,hour)
}
