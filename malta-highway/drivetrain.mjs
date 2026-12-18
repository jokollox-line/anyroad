// Store money as cents for the price curve, then convert at the existing wallet boundary.
export const upgrades={
 gearbox:['Gearbox',7,500],brake:['Brakes',3,175],turn:['Steering',3,200],
 reverse:['Reverse',3,140],turbo:['Turbocharger',1,950]
};
export function loadTune(saved={}){
 return Object.fromEntries(Object.entries(upgrades).map(([key,[,max]])=>[key,Math.min(max,Math.max(0,Math.floor(+saved?.[key]||0)))]));
}
export function cost(key,level){
 const [,max,base]=upgrades[key];
 return level>=max?null:Math.round(base*100*(key==='gearbox'?1.8:1.55)**level)/100;
}
export function purchase(tune,key,cash){
 const amount=cost(key,tune[key]);
 if(amount===null||!Number.isFinite(cash)||cash<amount)return null;
 return {cash:Math.round((cash-amount)*100)/100,tune:{...tune,[key]:tune[key]+1}};
}
export function performanceMenu(menu,action,model,tune,cash,buy,back){
 const details={
  gearbox:(5+tune.gearbox)+' of 12 gears · closer ratios',
  brake:'+'+tune.brake*12+'% braking power',
  turn:'+'+tune.turn*7+'% steering response',
  reverse:(20+5*tune.reverse)+' km/h limit',
  turbo:tune.turbo?'Installed · automatic boost':'Up to 18% more pull under sustained throttle'
 };
 const row=([key,[title]])=>{
  const price=cost(key,tune[key]);
  return '<div class="tuneRow"><div><strong>'+title+'</strong><br>'+details[key]+'</div><button id="tune-'+key+'" '+(price===null||cash<price?'disabled':'')+'>'+(price===null?'Max':(key==='gearbox'?'Gear '+(6+tune.gearbox):'Fit')+' · €'+price.toFixed(2))+'</button></div>'
 };
 menu('Performance','<p>'+model+' · €'+cash.toFixed(2)+' available</p>'+Object.entries(upgrades).map(row).join('')+'<p>G shifts up. Shift + G returns to automatic. Extra gears keep the engine in its power band. Top speed stays at 150 km/h.</p><button id="backGarage">Back to garage</button>');
 for(const key of Object.keys(upgrades))action('tune-'+key,()=>buy(key));
 action('backGarage',back)
}
// More gears reduce the gap between adjacent ratios without increasing the speed cap.
export const redline=(gear,count)=>32+124*(gear-1)/(count-1);
export function shift(state,count,speed,auto){
 if(auto){state.manual=false;return 'Automatic gearbox'}
 if(speed<-.1)return 'Stop before selecting a forward gear';
 if(!state.manual&&speed<.5)state.gear=1;
 else if(state.gear>=count)return 'Top gear · Shift + G for automatic';
 else state.gear=Math.min(count,(state.gear||1)+1);
 state.manual=true;return 'Manual · '+state.gear+' / '+count
}
export function updateDrive(state,tune,v,gas,dt,vehicle){
 if(state.vehicle!==vehicle){Object.assign(state,{vehicle,gear:1,manual:false,boost:0})}
 const n=5+tune.gearbox,k=Math.max(0,v*3.6);
 let g=Math.min(n,state.gear||1);
 if(!state.manual){
  while(g<n&&k>redline(g,n)*.92)g++;
  while(g>1&&k<redline(g-1,n)*.78)g--;
 }else if(v<-.1||(state.lastSpeed>.5&&v<=.5))g=1;
 state.gear=g;state.lastSpeed=v;
 const limit=redline(g,n),load=k/limit;
 const spool=tune.turbo&&gas&&k>=10&&load>.28&&load<1?1:0;
 state.boost+= (spool-state.boost)*(1-Math.exp(-dt*(spool?1.7:4.5)));
 state.rpm=Math.round(800+4250*Math.min(1,load)+(gas?110:0));
 state.limit=limit/3.6;
 state.pull=(1+tune.gearbox*.012)*(1+state.boost*.18)*(g===1?1:Math.min(1,.46+load));
 state.tune=tune;
}
