import {ProximityVoice,VoicePeer} from './proximity.mjs';
export async function connectVoice({url='ws://127.0.0.1:8081',iceServers=[]}={}){
 const voice=new ProximityVoice(),stream=await voice.enable(),socket=new WebSocket(url),peers=new Map(),remotes=new Map();
 let id=null,closed=false,local=null,forward={x:0,y:0,z:-1},last=0;
 const send=m=>{if(socket.readyState===WebSocket.OPEN)socket.send(JSON.stringify(m));};
 function drop(key){peers.get(key)?.close();peers.delete(key);voice.remove(key);}
 function ensure(key){if(peers.has(key))return peers.get(key);const peer=new VoicePeer({stream,polite:id.localeCompare(key)>0,send:signal=>send({type:'signal',to:key,signal}),onStream:s=>voice.attach(key,s),iceServers});peers.set(key,peer);return peer;}
 let queue=Promise.resolve();
 socket.onmessage=e=>{queue=queue.then(async()=>{if(closed)return;const m=JSON.parse(e.data);if(m.type==='welcome'){id=m.id;return;}if(!id)return;
 if(m.type==='neighbours'){remotes.clear();for(const p of m.players)remotes.set(p.id,p);for(const key of peers.keys())if(!remotes.has(key))drop(key);for(const key of remotes.keys())ensure(key);}
 if(m.type==='signal')await ensure(m.from).receive(m.signal);
 }).catch(console.error);};
 async function close(){if(closed)return;closed=true;for(const key of peers.keys())drop(key);socket.close();await voice.dispose();}
 socket.onclose=()=>{void close();};socket.onerror=()=>{void close();};
 const keydown=e=>{if(e.repeat||e.target?.matches?.('input,textarea,select,[contenteditable]'))return;if(e.code==='KeyV')voice.talk(true);if(e.code==='KeyB'){const modes=['whisper','normal','shout'];voice.setMode(modes[(modes.indexOf(voice.mode)+1)%3]);}};
 const keyup=e=>{if(e.code==='KeyV')voice.talk(false);};
 window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);
 socket.addEventListener('close',()=>{window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);});
 return {voice,remotes,get id(){return id;},get connected(){return !closed&&socket.readyState===WebSocket.OPEN;},update(state,direction){if(closed)return;local=state;forward=direction;voice.update(local,forward,remotes);const now=performance.now();if(now-last>=100){last=now;send({type:'state',state:{...local,voiceMode:voice.mode,talking:voice.talking}});}},close};
}
