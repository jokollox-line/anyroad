import assert from 'node:assert/strict';
import {loadTune,updateDrive,shift,purchase,cost} from '../drivetrain.mjs';
import {freeLook,rearView} from '../driver-view.mjs';
let t=loadTune(),cash=100000;
const prices=[500,900,1620,2916,5248.8,9447.84,17006.11];
for(const amount of prices){
 assert.equal(cost('gearbox',t.gearbox),amount);
 assert.equal(purchase(t,'gearbox',amount-.01),null);
 const next=purchase(t,'gearbox',cash);
 cash=next.cash;t=next.tune;
}
assert.equal(purchase(t,'gearbox',cash),null);
assert.equal(cash,62361.25);
const state={};
updateDrive(state,t,0,false,0,0);
for(let gear=1;gear<=12;gear++){
 shift(state,12,0,false);
 assert.equal(state.gear,gear);
}
shift(state,12,0,false);assert.equal(state.gear,12);
shift(state,12,0,true);assert(!state.manual);
updateDrive(state,t,150/3.6,true,1,0);assert.equal(state.gear,12);
updateDrive(state,loadTune(),150/3.6,true,1,1);assert.equal(state.gear,5);
updateDrive(state,loadTune({turbo:1}),20,true,2,1);assert(state.boost>.95);
updateDrive(state,t,0,false,2,1);assert(state.boost<.01);
const events={};globalThis.window={addEventListener:(k,fn)=>events[k]=fn};
const look=freeLook(()=>true);
events.pointerdown({button:2,clientX:40,clientY:100,target:{},preventDefault(){}});
events.pointermove({buttons:2,clientX:150,clientY:30});assert(look.yaw<0&&look.pitch>0);
events.pointerup({button:2});assert.equal(look.yaw,0);assert.equal(look.pitch,0);
let renders=0,flipped=false;
const fake={domElement:{width:1200,height:800},getPixelRatio:()=>1,shadowMap:{autoUpdate:true},setViewport(){},setScissor(){},setScissorTest(){},render(){renders++}};
const v={set(){return this},multiply(){return this},applyQuaternion(){return this},add(){return this},copy(){}};
const mirror=rearView({PerspectiveCamera:class{position=v;quaternion=v;rotateX(){}}},fake,{width:570,height:150,getContext:()=>({setTransform(x){flipped=x===-1},drawImage(){}})});
for(const now of [1,10,75])mirror({},{userData:{assetSpec:[2,2,4]}},true,now);
assert.equal(renders,2);assert(flipped&&fake.shadowMap.autoUpdate);
console.log('PASS gearbox price, cap, shifting, turbo, free look and mirrored rear pass');
const {readFileSync}=await import('node:fs');
const src=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const simulate=new Function('updateDrive','loadTune','manual','reverse',`
 const T={MathUtils:{clamp:(v,a,b)=>Math.max(a,Math.min(v,b))}},m={drive:{}},upgrade=0,damage=0;
 const life={skills:{},impound:false},gameMode="career",weather="Clear",equipmentByVehicle=[],initialGarage=()=>({systems:{}}),engineOptions=[["Stock",0,0,0,0]];const fleet=[{top:150/3.6}],vehicle=0;let speed=0;
 ${src.slice(src.indexOf('function approach('),src.indexOf('function geoDriveStep('))}
 const tune=loadTune({reverse:3,gearbox:7});
 for(let i=0;i<2400;i++){
  updateDrive(m.drive,tune,speed,!reverse,1/120,0);
  m.drive.manual=manual;transmission(m,1/120,!reverse,reverse,12,14);
 }
 return speed*3.6;
`);
assert(Math.abs(simulate(updateDrive,loadTune,true,false)-32)<.1);
assert.equal(simulate(updateDrive,loadTune,false,false),150);
assert.equal(simulate(updateDrive,loadTune,false,true),-35);
console.log('PASS manual limiter, automatic top speed and upgraded reverse');
