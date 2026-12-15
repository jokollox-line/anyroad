import { WebSocketServer, WebSocket } from 'ws';
import { randomUUID } from 'node:crypto';
const wss=new WebSocketServer({host:'127.0.0.1',port:8081,maxPayload:65536});
const players=new Map();
const send=(p,m)=>{if(p.socket.readyState===WebSocket.OPEN)p.socket.send(JSON.stringify(m));};
function near(a,b){return a.state&&b.state&&a.state.locality===b.state.locality&&Math.hypot(...['x','y','z'].map(k=>a.state.position[k]-b.state.position[k]))<=40;}
function refresh(){
 for(const [id,p] of players){
  const neighbours=[...players].filter(([other,q])=>other!==id&&near(p,q)).map(([id,q])=>({id,...q.state}));
  send(p,{type:'neighbours',players:neighbours});
 }
}
wss.on('connection',(socket,req)=>{
 if(players.size>=16||!['http://localhost:8000','http://127.0.0.1:8000'].includes(req.headers.origin)){socket.close(1008,'Local development only');return;}
 const id=randomUUID(),p={socket,state:null,last:0,alive:true,count:0,window:Date.now()};players.set(id,p);send(p,{type:'welcome',id});
 socket.on('pong',()=>p.alive=true);
 socket.on('error',()=>socket.terminate());
 socket.on('close',()=>{players.delete(id);refresh();});
 socket.on('message',raw=>{
  const now=Date.now();if(now-p.window>1000){p.window=now;p.count=0;}if(++p.count>80){socket.close(1008,'Rate limit');return;}
  let m;try{m=JSON.parse(raw.toString());}catch{return;}if(!m||typeof m!=='object')return;
  if(m.type==='state'){
   if(now-p.last<90)return;
   const s=m.state,v=s?.position;
   if(!v||!['x','y','z'].every(k=>Number.isFinite(v[k])&&Math.abs(v[k])<1e6)||typeof s.locality!=='string'||s.locality.length>64)return;
   p.last=now;p.state={position:{x:v.x,y:v.y,z:v.z},locality:s.locality,voiceMode:['whisper','normal','shout'].includes(s.voiceMode)?s.voiceMode:'normal',vehicleId:typeof s.vehicleId==='string'?s.vehicleId.slice(0,64):null,insideVehicle:s.insideVehicle===true,windowsOpen:s.windowsOpen===true,talking:s.talking===true};
  }
  if(m.type==='signal'){
   const q=players.get(m.to);if(!q||q===p||!near(p,q)||!m.signal||typeof m.signal!=='object')return;
   const {description,candidate}=m.signal;
   if(description&&['offer','answer'].includes(description.type)&&typeof description.sdp==='string')send(q,{type:'signal',from:id,signal:{description}});
   else if(candidate&&typeof candidate.candidate==='string')send(q,{type:'signal',from:id,signal:{candidate}});
  }
 });
});
setInterval(()=>{for(const p of players.values())if(p.state&&Date.now()-p.last>3000)p.state=null;refresh();},200);
setInterval(()=>{for(const p of players.values()){if(!p.alive){p.socket.terminate();continue;}p.alive=false;p.socket.ping();}},15000);
console.log('Development voice signalling: ws://127.0.0.1:8081');
