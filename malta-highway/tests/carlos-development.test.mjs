import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newRoom,fits} from '../homes.mjs';
import {direction} from '../airspace.mjs';
import {stars} from '../stars.mjs';
import {suspension} from '../road-wear.mjs';
import {followGrade} from '../terrain.mjs';

for(let id=0;id<3;id++){
 const room=newRoom(id);
 assert.ok(room.every(item=>fits(room,item)));
 assert.ok(!fits(room,{...room[0],x:6}));
 assert.ok(!fits(room,{...room[1],x:room[0].x,y:room[0].y}));
 assert.ok(fits(room,{...room[1],turn:1}));
}
assert.ok(stars.length>1000);
for(let hour=0;hour<24;hour++){
 const d=direction(37.95,89.26,hour);
 assert.ok(Math.abs(Math.hypot(...d)-1)<1e-8);
 assert.ok(d[1]>.55&&d[1]<.62);
}
const o={position:{x:0,z:0},userData:{},scale:{x:1,z:1},
 rotation:{set(x,y,z){Object.assign(this,{x,y,z})}}};
let low=0;
for(let i=0;i<180;i++){
 followGrade(o,(x,z)=>.04*z,0,.12);
 const y=suspension(o,(x,z)=>x>0&&z>0&&i<6?-.07:0,0,10,1/60);
 low=Math.min(low,y);
 assert.equal(o.rotation.y,0);
 if(i===2)assert.ok(o.rotation.z<0);
}
assert.ok(low<-.007&&low>-.04);
assert.ok(Math.abs(o.position.y-.12)<1e-7);
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const drive=html.slice(html.indexOf('const handling='),html.indexOf('// Fictional game locations'));
const run=new Function('start','kick',`
 const keys=new Set(),panel={hidden:true},van={position:{x:0,z:0},rotation:{}},m={cars:[],people:[]};
 const T={MathUtils:{clamp:(v,a,b)=>Math.max(a,Math.min(v,b))}},geoVehicleFree=()=>true;
 const life={skills:{},impound:false},gameMode="career",weather="Clear",equipmentByVehicle=[],initialGarage=()=>({systems:{}}),engineOptions=[["Stock",0,0,0,0]];const fleet=[{accel:12,top:150/3.6}],wetness=0,vehicle=0,damage=0,upgrade=0,onFoot=false;
 let heading=start,yawKick=kick,speed=9,slideX=0,slideZ=0,impactCooldown=0,shake=0;
 ${drive}
 const step=left=>geoDriveStep(m,van.position,1/120,true,false,left,false);
 for(let i=0;i<1200;i++)step(false);
 const straight=heading;
 for(let i=0;i<45;i++)step(true);
 const turn=heading;
 for(let i=0;i<600;i++)step(false);
 return {straight,turn,heading};
`);
for(const a of [-3.1,-1.7,0,1.8,3.2]){
 const r=run(a,0);
 assert.equal(r.straight,a);assert.ok(r.turn>a);assert.equal(r.turn,r.heading);
 assert.ok(Math.abs(run(a,20).straight-a)<.11);
}
console.log('PASS steering release, impact recovery, grades, suspension, star projection and home layouts');
