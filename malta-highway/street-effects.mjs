export function animals(T,g,b,box,ball){
 const id=Math.abs(b.seed);
 if(!b.frontage||b.landmark||(!b.site&&id%17))return;
 const bird=b.site?b.site.type!=='charity'||b.site.name!=='Paws & Co.':id%3!==0;
 const a=new T.Group();g.add(a);
 const lateral=-b.side*(b.hx+.51),offset=b.hz*.66;
 const x=b.x+Math.cos(b.heading)*lateral+Math.sin(b.heading)*offset;
 const z=b.z-Math.sin(b.heading)*lateral+Math.cos(b.heading)*offset;
 a.position.set(x,.22,z);a.rotation.y=b.heading-b.side*1.35;
 (g.userData.animals??=[]).push({x,z,bird});
 if(bird){
  ball(a,0,.098,0,.088,0x596573).scale.z=1.48;
  ball(a,0,.18,.091,.058,0x32464d);box(a,0,.18,.16,.026,.02,.055,0xe3aa52);
  box(a,0,.092,-.14,.074,.025,.13,0x364358);
 }else{
  const fur=0xb47845;
  ball(a,0,.39,0,.203,fur).scale.set(.8,.9,1.66);ball(a,0,.58,.28,.155,fur);
  box(a,0,.54,.42,.15,.105,.15,0x533527);box(a,0,.49,.24,.25,.042,.23,0xa63826);
  for(const s of [-1,1]){
   ball(a,.14*s,.59,.26,.061,0x623620).scale.y=1.7;ball(a,.061*s,.61,.41,.018,0x211710);
   for(const e of [-1,1])box(a,s*.087,.185,e*.19,.074,.37,.09,fur)
  }
  box(a,0,.47,-.34,.054,.31,.06,fur).rotation.x=-.64;
 }
}
export function localSound(m,p,ctx,master,enabled,hour){
 if(!enabled||!ctx||ctx.state!=='running'||!master||ctx.currentTime<(m.nextCall||0))return;
 const sources=[];
 for(const chunk of m.chunks.values())for(const a of chunk.userData.animals||[]){
  if(a.bird&&(hour<5||hour>20))continue;
  const gain=1-Math.hypot(a.x-p.x,a.z-p.z)/(a.bird?24:38);
  if(gain>0)sources.push({gain,bird:a.bird});
 }
 if(!sources.length)return;
 const {bird,gain}=sources[Math.floor(Math.random()*sources.length)];
 m.nextCall=ctx.currentTime+4+Math.random()*10;
 for(let i=0;i<(bird?3:2);i++){
  const t=ctx.currentTime+i*(bird?.15:.34),o=ctx.createOscillator(),v=ctx.createGain(),filter=ctx.createBiquadFilter();
  const pitch=bird?2200+Math.random()*1100:138+Math.random()*45;
  o.type=bird?'sine':'sawtooth';filter.type='lowpass';filter.frequency.value=bird?6400:710;
  o.frequency.setValueAtTime(pitch,t);o.frequency.exponentialRampToValueAtTime(pitch*1.55,t+.042);o.frequency.exponentialRampToValueAtTime(pitch*.76,t+(bird?.104:.21));
  v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(gain*gain*(bird?.053:.19),t+.016);v.gain.exponentialRampToValueAtTime(.00001,t+(bird?.11:.23));
  o.connect(filter);filter.connect(v);v.connect(master);o.start(t);o.stop(t+.25)
 }
}
export function mainRoad(s){return /^(motorway|trunk|primary|secondary|tertiary)($|_)/.test(s.tags.highway)||s.width>=5.4}
export function lightsOn(hour,wet){return hour>=19||hour<6.2||wet>.6}
export function electrics(T,car,box,player,hour,wet,rain,time){
 const u=car.userData;if(!u.assetSpec)return;
 if(!u.electrics){
  const [w,h,l]=u.assetSpec,unit=new T.Group(),lights=new T.Group(),blades=new T.Group();
  car.add(unit);unit.userData.assetKeep=true;unit.add(lights,blades);u.electrics={lights,blades};
  for(const s of [-1,1]){
   const lamp=box(lights,w*.33*s,h*.34,l*.5+.018,w*.17,.118,.043,0xfff8d3);
   lamp.material=new T.MeshBasicMaterial({color:0xfff6cf});
   box(lights,w*.34*s,h*.38,-l*.5-.014,w*.14,.095,.03,0xff3926).material=new T.MeshBasicMaterial({color:0xff3d29});
   const pivot=new T.Group();blades.add(pivot);pivot.position.set(w*.208*s,h*.657,l*(player?.482:u.kind==='bus'?.502:.315));
   box(pivot,0,h*.123,0,.026,h*.25,.03,0x192224);
   if(player){
    const beam=new T.SpotLight(0xffefd0,82,36,.49,.68,1.1);beam.position.copy(lamp.position);beam.target.position.set(s*1.5,-.4,17);
    lights.add(beam,beam.target)
   }
  }
 }
 const {lights,blades}=u.electrics;
 lights.visible=lightsOn(hour,wet);blades.visible=rain||wet>.35;
 if(blades.visible)for(const pivot of blades.children)pivot.rotation.z=.42+Math.sin(time*5.7)*.98
}
export function tyreSpray(T,m,car,v,dt,wet,time){
 const pool=m.spray??=[];
 if(car===null){
  for(const puff of pool)if(puff.visible){
   const t=(time-puff.userData.start)/.69;
   if(t>1||t<0){puff.visible=false;continue}
   puff.position.y+=dt*.64;puff.scale.setScalar(.08+t*.43);puff.material.opacity=.22*(1-t)
  }
  return
 }
 if(Math.abs(v)<7||Math.random()>dt*(wet>.4?2.3:.48))return;
 let puff=pool.find(o=>!o.visible);
 if(!puff){
  if(pool.length>=22)return;
  puff=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({transparent:true,depthWrite:false}));
  pool.push(puff);m.group.add(puff)
 }
 const [w,,l]=car.userData.assetSpec;
 puff.position.set((Math.random()<.5?1:-1)*.43*w,.18,-.46*l).applyQuaternion(car.quaternion).add(car.position);
 puff.userData.start=time;puff.material.color.setHex(wet>.4?0xb7d2dc:0xc9ae88);puff.material.opacity=.18;puff.visible=true;puff.scale.setScalar(.08)
}
