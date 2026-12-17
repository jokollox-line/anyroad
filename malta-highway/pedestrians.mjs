// Residents use stable variation per pavement, with a second walker on some longer runs.
export function resident(T,g,r,seed,key,people,box,ball,addFace,companion=false){
 const id=Math.abs(seed+(companion?47:0)),woman=id%2===1;
 const person=new T.Group(),skin=[0xe4b48b,0xb47c56,0x89553e,0xd3986d,0x634033][id%5];
 const fabric=[0x476879,0xad6247,0x367368,0xcc9846,0xbec5be,0x8c5263,0x373f5e][id%7];
 const pants=[0x304356,0x514b43,0x343338,0x877b66][(id>>2)%4];
 person.scale.setScalar(.87+(id*17%19)*.01);
 const torso=new T.Group();person.add(torso);
 box(torso,0,1.1,0,woman?.385:.45,.61,.255,fabric);
 const head=addFace(torso,1.615,skin,woman?1+id%2:id%4);
 if(woman||id%5===0)ball(head,0,-.015,-.16,.135,0x392c28).scale.set(.98,1.5,.7);
 if(id%4===0)for(const side of [-1,1])box(head,side*.065,.035,.186,.108,.056,.014,0x393835);
 if(id%3===0)box(torso,0,1.17,.133,.018,.45,.012,0xf1dfc7);
 else box(torso,.098,1.2,.135,.105,.1,.015,0x344759);
 box(torso,0,1.39,.025,.27,.046,.25,id%3===1?0xf0dda9:0x343536);
 const limbs=[];
 for(const side of [-1,1]){
   const arm=new T.Group(),leg=new T.Group(),knee=new T.Group();
   torso.add(arm);person.add(leg);leg.add(knee);
   arm.position.set(side*(woman?.252:.285),1.34,0);leg.position.set(side*.107,.81,0);knee.position.y=-.37;
   box(arm,0,-.145,0,.127,.31,.16,fabric);
   box(arm,0,-.425,.045,.112,.29,.12,id%3?skin:fabric);ball(arm,0,-.604,.065,.076,skin);
   box(leg,0,-.178,0,.167,.365,.202,pants);box(knee,0,-.18,0,.15,.37,.16,id%5?pants:skin);
   box(knee,0,-.38,.05,.17,.106,.29,id%3?0x302b29:0xe6e1d4);
   limbs.push({arm,leg,knee,side});
 }
 const offset=0;
 person.position.set(r.x+Math.sin(r.heading)*offset,.21,r.z+Math.cos(r.heading)*offset);
 person.rotation.y=r.heading;g.add(person);
 people.push({person,walk:r,offset,dir:1,key,seed:id,phase:id%6,limbs,torso,head,companion});
}
export function stroll(n,dt,time,viewer,blocked=()=>false){
 const r=n.walk,limit=Math.max(.01,r.hz-.43),o=n.person;
 const greeting=time<(n.greetUntil||0);
 const wait=greeting||time<(n.wait||0)||time<(n.partner?.greetUntil||0);
 const side=n.partner?(n.companion?1:-1)*Math.min(.38,r.hx*.48):0;
 const fx=Math.sin(r.heading),fz=Math.cos(r.heading);
 const target=greeting?Math.atan2(viewer.x-o.position.x,viewer.z-o.position.z):r.heading+(n.dir<0?Math.PI:0);
 const diff=target-o.rotation.y;
 const turn=Math.atan2(Math.sin(diff),Math.cos(diff));
 o.rotation.y+=turn*(1-Math.exp(-7*dt));
 const moving=!wait&&Math.abs(turn)<.45;
 const goal=moving?Math.min(1,Math.max(.24,(limit-Math.abs(n.offset))*2.4)):0;
 n.pace=(n.pace||0)+(goal-(n.pace||0))*(1-Math.exp(-10*dt));
 const next=Math.max(-limit,Math.min(limit,n.offset+(moving?n.dir*dt*.94*n.pace:0)));
 const x=r.x+fx*next+fz*side,z=r.z+fz*next-fx*side;
 if(moving&&blocked(x,z)){
   n.pace=0;n.dir*=-1;n.wait=time+.7;
 }else if(moving){
   n.offset=next;
   if(Math.abs(next)>=limit){n.dir*=-1;n.wait=time+.53}
 }
 const pace=n.pace;
 n.phase+=dt*5.1*pace;
 o.position.set(r.x+fx*n.offset+fz*side,.21+.027*Math.abs(Math.sin(n.phase))*pace,r.z+fz*n.offset-fx*side);
 n.torso.rotation.y=Math.sin(n.phase)*.075*pace;
 n.head.rotation.y=Math.sin(time*1.3+n.seed)*.21;
 for(const {arm,leg,knee,side} of n.limbs){
   const wave=greeting&&side===1,step=Math.sin(n.phase)*side*pace,k=1-Math.exp(-14*dt);
   leg.rotation.x+=(-step*.34-leg.rotation.x)*k;
   knee.rotation.x+=(Math.max(0,side*Math.cos(n.phase))*.54*pace-knee.rotation.x)*k;
   arm.rotation.x+=((wave?-.43:step*.32)-arm.rotation.x)*k;
   arm.rotation.z+=((wave?2.36+.32*Math.sin(time*9):side*.07)-arm.rotation.z)*k;
 }
}
