import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {models} from '../vehicle-pack.mjs';
import {parkingPlan} from '../parking.mjs';
import {stroll} from '../pedestrians.mjs';
import {instruments} from '../gameplay.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=html.slice(html.indexOf('function approach('),html.indexOf('function geoDriveStep('));
const transmission=new Function('accel','upgrade','damage','hz',`
 const life={skills:{},impound:false},gameMode="career",weather="Clear",equipmentByVehicle=[],initialGarage=()=>({systems:{}}),engineOptions=[["Stock",0,0,0,0]];const fleet=[{top:150/3.6}],vehicle=0;let speed=0;
 const T={MathUtils:{clamp:(v,a,b)=>Math.max(a,Math.min(v,b))}},m={};
 ${code}
 function step(up,down,seconds,drive=true){
  for(let i=0;i<Math.round(hz*seconds);i++)transmission(m,1/hz,up,down,accel,14,drive);
  return speed*3.6;
 }
 return step;
`);
for(const hz of [60,120])for(const accel of [12,15*Math.sqrt(1450/1750),10*Math.sqrt(1450/2600)]){
 const step=transmission(accel,0,0,hz);
 assert.equal(step(true,false,24),150);
 assert.equal(step(false,true,6),-20);
 assert.equal(instruments(-20/3.6,0,50,0).gear,-1);
 assert.ok(step(true,false,2)>0);
 const start=transmission(accel,5,0,hz);
 assert.equal(start(false,true,.2),0);
 assert.ok(start(false,true,.2)<0);
 assert.equal(start(true,false,24),150);
 const empty=transmission(accel,0,0,hz);
 assert.equal(empty(false,true,3,false),0);
}
assert.equal(models.length,6);
for(const model of models){
 const vertices=Buffer.from(model.v,'base64'),faces=Buffer.from(model.f,'base64');
 assert.equal(vertices.length%6,0);assert.equal(faces.length%7,0);
 for(let i=0;i<faces.length;i+=7){
   assert.ok(faces[i]<model.colors.length);
   for(const j of [1,3,5])assert.ok(faces.readUInt16LE(i+j)*6<vertices.length);
 }
}
const segments=Array.from({length:50},(_,id)=>({id,ax:id*25,az:0,bx:id*25,bz:65,len:65,width:5.55,tags:{highway:'residential'}}));
const plan=parkingPlan({segments,pois:new Map()},()=>true,()=>[]);
assert.ok(plan.lots.length>2);
assert.ok(new Set(plan.lots.map(p=>p.street)).size<plan.lots.length);
for(const p of plan.lots){
 assert.ok(Math.abs(p.x-segments[p.street].ax)-p.hx>3);
 assert.ok(p.z-p.hz>5&&p.z+p.hz<60);
}
const person={position:{x:0,z:0,set(x,y,z){Object.assign(this,{x,y,z})}},rotation:{y:0}};
const n={person,phase:0,walk:{x:0,z:0,hz:5,hx:1,heading:0},dir:1,offset:0,seed:1,head:{rotation:{}},torso:{rotation:{}},limbs:[]};
let reversed=false;
for(let i=0;i<480;i++){
 const before=person.position.z;
 stroll(n,1/60,i/60,{x:10,z:10},(x,z)=>z>=1);
 assert.ok(person.position.z<1);
 assert.ok(Math.abs(person.position.z-before)<.017);
 if(person.position.z<-.5)reversed=true;
}
assert.ok(reversed);
console.log('PASS forward cap, brake hold, reverse, all six meshes, parking buffers and pedestrian turn');
