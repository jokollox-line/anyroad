import fs from 'node:fs/promises';
const html=await fs.readFile(new URL('../index.html',import.meta.url),'utf8');
const run=async html=>{
 const assert=(cond,msg)=>{if(!cond)throw Error(msg)};
 const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+a.length);assert(i>=0&&j>i,'Missing production section: '+a);return html.slice(i,j)};
 new Function(html.split('<script type="module">')[1].split('</script>')[0].replace(/import\s+.*?\s+from\s+['"][^'"]+['"];/g,''));
 const handling=cut('const handling=','// Fictional game locations');
 const clock=cut('function frame(now){','function assetReport()');
 const jump=cut("const pressed=panel.hidden&&keys.has(' ');","const steps=Math.max(1,Math.ceil(Math.hypot(walkVX");
 const harness=new Function('rate','wetness','vehicle','pause',
 "const life={skills:{},impound:false},gameMode=\"career\",weather=\"Clear\",equipmentByVehicle=[],initialGarage=()=>({systems:{}}),engineOptions=[[\"Stock\",0,0,0,0]];const startupPending=false;let stamina=100;const breakdown=()=>{},saveHeartbeat=()=>{};const fixedStep=1/60,maxSteps=5,T={MathUtils:{clamp:(v,a,b)=>Math.max(a,Math.min(b,v))}};"+
 "let last=null,debt=0,lastOriginalMap=-Infinity,previousPose=null,clockMap=null,replay=null,realMap={cars:[],people:[]},speed=0,heading=0,upgrade=0,jumpY=0,jumpV=0,jumpHeld=false,impactCooldown=0,shake=0,onFoot=false,damage=0,yawKick=0,slideX=0,slideZ=0,paused=false,framesRendered=0,qaEnabled=false;"+
 "const fleet=[{accel:12,top:150/3.6},{accel:15,top:150/3.6},{accel:10,top:150/3.6}],keys=new Set(),panel={hidden:true},van={position:{x:0,z:0},rotation:{y:0}},document={hidden:false};"+
 "let ticks=0,peak=0,brakeStart=0,brakeEnd=0;"+
 "const geoRoadFree=()=>true,geoVehicleFree=()=>true,modeTick=()=>{},sampleGraphics=()=>{},snapshotPose=()=>null,geoStream=()=>{},geoGameplayFrame=()=>{},updateInstruments=()=>{},drawGeoHud=()=>{},drawMap=()=>{},renderInterpolated=()=>{},requestAnimationFrame=()=>{};"+
 handling+clock+
 "function geoFrame(dt){ticks++;const t=ticks/60;if(ticks===241)brakeStart=van.position.z;geoDriveStep(realMap,van.position,dt,t<=4,t>4&&t<=5,false,false);if(ticks===300)brakeEnd=van.position.z;if(ticks===1)keys.add(' ');else keys.delete(' ');"+jump+"peak=Math.max(peak,jumpY)}"+
 "frame(0);for(let i=1;i<=rate*5;i++)frame(i*1000/rate);if(pause)frame(65000);return {ticks,distance:van.position.z,brakeDistance:brakeEnd-brakeStart,peak,speed}");
 const rows=[30,60,120].map(rate=>harness(rate,0,0,false));
 console.log(JSON.stringify(rows));
 for(const row of rows){assert(row.ticks===300,'Expected 300 physics ticks: '+JSON.stringify(row));for(const key of ['distance','brakeDistance','peak'])assert(Math.abs(row[key]-rows[1][key])<1e-6,'Frame rate mismatch '+key)}
 assert(harness(60,0,0,true).ticks===305,'Catch-up cap');
 assert(harness(60,1,0,false).brakeDistance>rows[1].brakeDistance,'Wet braking should travel further');
 assert(harness(60,0,2,false).distance<rows[1].distance,'Heavy fleet vehicle should differ');
 const laneFns=cut('function directionAllowed','function geoStream')+cut('function geoNode','function initGeoScenery')+cut('function geoPoint','function onGeoLand')+cut('function trafficLimit','function geoNeighbors')+cut('function geoNext','function geoTraffic');
 const lanes=new Function(laneFns+'return {directionAllowed,geoNode,laneSide,trafficLimit,geoNext}')();
 const s={ax:0,az:0,bx:0,bz:10,width:4,len:10,id:1,tags:{layer:'road',junction:'roundabout'}};
 assert(lanes.directionAllowed(s,1)&&!lanes.directionAllowed(s,-1),'Roundabout direction');
 assert(lanes.directionAllowed({...s,tags:{oneway:'-1'}},-1),'Reverse one-way');
 assert(lanes.laneSide(s,1)>0&&lanes.laneSide(s,-1)<0,'Left lane offsets');
 assert(lanes.geoNode(s,true)!==lanes.geoNode({...s,tags:{layer:'road',bridge:'yes'}},true),'Grade-separated nodes');
 assert(lanes.geoNode({...s,nodeB:42},true)==='osm:42','Explicit OSM ID');
 assert(Math.abs(lanes.trafficLimit({...s,tags:{maxspeed:'30'}})-30/3.6)<1e-9,'Speed limit');
 const next={...s,id:2,ax:0,az:10,bx:10,bz:10,tags:{layer:'road',oneway:'yes'}}, wrong={...next,id:3,tags:{layer:'road',oneway:'-1'}};
 assert(lanes.geoNext({nodes:new Map([[lanes.geoNode(s,true),[s,next,wrong]]])},{s,dir:1,roundNodes:5}).s===next,'Legal roundabout exit');
 const cacheFns=cut('function validMap','async function parseGeo')+cut('async function bundledGeo','let mapRequest');
 const data={type:'FeatureCollection',features:[{properties:{layer:'mainland'}},{properties:{layer:'road'}}]};
 let version='v1',offline=false,parts=0;
 const fetch=async url=>{if(offline)throw Error('offline');return {ok:true,json:async()=>({version,roadWays:1,parts:['malta-map-0.txt']}),text:async()=>{parts++;return JSON.stringify(data)}}};
 const cache=new Function('fetch','mapRoots','parseGeo',cacheFns+'return {bundledGeo,validMap}')(fetch,['./data/'],JSON.parse);
 const a=await cache.bundledGeo();await cache.bundledGeo(a);assert(parts===1,'Warm cache should not fetch map parts');
 version='v2';const b=await cache.bundledGeo(a);assert(parts===2&&a.version!==b.version,'Manifest invalidation');
 offline=true;assert((await cache.bundledGeo(b)).offline,'Offline fallback');let invalid=false;try{cache.validMap({type:'FeatureCollection',features:[]})}catch{invalid=true}assert(invalid,'Reject corrupt map');
 console.log('PASS: syntax, fixed clock, controlled jump/braking, wet/dry, fleet, lane direction, grade separation, cache');
};
await run(html);
