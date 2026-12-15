// Malta Highway proximity voice foundation. Browser ES module.
export const VOICE_RANGES = Object.freeze({whisper:3,normal:15,shout:35});
export function voiceGain(local, remote) {
  if (!local || !remote || local.locality !== remote.locality) return 0;
  if (local.vehicleId && local.vehicleId === remote.vehicleId) return 0.9;
  const a=local.position,b=remote.position;
  if (!a || !b || ![a.x,a.y,a.z,b.x,b.y,b.z].every(Number.isFinite)) return 0;
  const d=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  let gain=Math.pow(Math.max(0,1-d/(VOICE_RANGES[remote.voiceMode]??15)),1.5);
  for(const p of [local,remote]) if(p.insideVehicle&&!p.windowsOpen) gain*=0.3;
  return gain;
}
export class ProximityVoice {
  constructor(){this.nodes=new Map();this.muted=new Set();this.mode='normal';this.volume=1;this.talking=false;this.release=()=>this.talk(false);this.hidden=()=>{if(document.hidden)this.release()};}
  async enable(){
    if(this.context)return this.stream;
    const context=new AudioContext();
    try {
      await context.resume();
      this.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
      this.context=context;this.talk(false);
      window.addEventListener('blur',this.release);
      document.addEventListener('visibilitychange',this.hidden);
      return this.stream;
    } catch(e){await context.close();throw e;}
  }
  talk(active){this.talking=Boolean(active&&this.stream);for(const t of this.stream?.getAudioTracks()??[])t.enabled=this.talking;}
  setMode(mode){if(Object.hasOwn(VOICE_RANGES,mode))this.mode=mode;}
  attach(id,stream){
    this.remove(id);
    const c=this.context;if(!c)throw new Error('Enable voice first');
    const source=c.createMediaStreamSource(stream),pan=c.createPanner(),filter=c.createBiquadFilter(),gain=c.createGain();
    pan.panningModel='HRTF';pan.rolloffFactor=0;filter.type='lowpass';gain.gain.value=0;
    source.connect(pan);pan.connect(filter);filter.connect(gain);gain.connect(c.destination);
    this.nodes.set(id,{source,pan,filter,gain,volume:1});
  }
  mute(id,value=true){if(value)this.muted.add(id);else this.muted.delete(id);if(value&&this.nodes.has(id))this.nodes.get(id).gain.gain.value=0;}
  update(local,forward,remotes){
    if(!this.context)return;
    const l=this.context.listener,p=local.position,t=this.context.currentTime;
    for(const [key,value] of Object.entries({positionX:p.x,positionY:p.y,positionZ:p.z,forwardX:forward.x,forwardY:forward.y,forwardZ:forward.z,upX:0,upY:1,upZ:0}))l[key].value=value;
    for(const [id,n] of this.nodes){
      const r=remotes.get(id),v=this.muted.has(id)?0:voiceGain(local,r)*this.volume*n.volume;
      n.gain.gain.setTargetAtTime(v,t,0.04);
      if(!r?.position)continue;
      const same=local.vehicleId&&local.vehicleId===r.vehicleId;
      n.filter.frequency.setTargetAtTime(!same&&[local,r].some(p=>p.insideVehicle&&!p.windowsOpen)?900:20000,t,0.08);
      for(const axis of ['X','Y','Z'])n.pan['position'+axis].value=r.position[axis.toLowerCase()];
    }
  }
  remove(id){const n=this.nodes.get(id);if(!n)return;for(const k of ['source','pan','filter','gain'])n[k].disconnect();this.nodes.delete(id);}
  async dispose(){this.talk(false);window.removeEventListener('blur',this.release);document.removeEventListener('visibilitychange',this.hidden);for(const id of this.nodes.keys())this.remove(id);for(const t of this.stream?.getTracks()??[])t.stop();await this.context?.close();this.context=null;this.stream=null;}
}
// Signalling transport is supplied by the game's authenticated networking layer.
export class VoicePeer {
  constructor({stream,polite,send,onStream,iceServers=[]}){
    this.pc=new RTCPeerConnection({iceServers});this.polite=polite;this.send=send;this.making=false;this.ignore=false;this.answering=false;this.pending=[];
    const pc=this.pc;
    pc.onicecandidate=({candidate})=>{if(candidate)send({candidate:candidate.toJSON()});};
    pc.ontrack=e=>onStream(e.streams[0]??new MediaStream([e.track]));
    pc.onnegotiationneeded=async()=>{try{this.making=true;await pc.setLocalDescription();send({description:pc.localDescription.toJSON()});}catch(e){console.error('Voice negotiation',e);}finally{this.making=false;}};
    for(const track of stream.getAudioTracks())pc.addTrack(track,stream);
  }
  async receive({description,candidate}){
    const pc=this.pc;
    if(description){
      const collision=description.type==='offer'&&(this.making||!(pc.signalingState==='stable'||this.answering));
      this.ignore=!this.polite&&collision;
      if(this.ignore){this.pending=[];return;}
      this.answering=description.type==='answer';
      try{await pc.setRemoteDescription(description);}finally{this.answering=false;}
      for(const c of this.pending.splice(0))await pc.addIceCandidate(c);
      if(description.type==='offer'){await pc.setLocalDescription();this.send({description:pc.localDescription.toJSON()});}
    }
    if(candidate&&!this.ignore){if(!pc.remoteDescription)this.pending.push(candidate);else await pc.addIceCandidate(candidate);}
  }
  close(){this.pc.close();}
}
