// Radio registry and validated, public SoundCloud URLs. No stream extraction or proxy.
export const stations=Object.freeze({
 original:{name:'Original radio',type:'original',label:'Original in-game audio'},
 vibe:{name:'88.7 Vibe FM',type:'external',label:'Live FM · official player (external)',url:'https://vibe.mt/player/'},
 bay:{name:'89.7 Bay',type:'external',label:'Live FM · official player (external)',url:'https://bay.com.mt/player/'},
 soundcloud:{name:'SoundCloud',type:'widget',label:'On-demand · official SoundCloud player'},
 off:{name:'Radio off',type:'off',label:'Radio off · vehicle sounds remain'}
});
export function soundCloudURL(raw){
 if(typeof raw!=='string'||raw.length>2048)return null;
 const match=/^https:\/\/soundcloud\.com\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_-]+)(?:\/([a-zA-Z0-9_-]+))?\/?(?:[?#][^\s]*)?$/.exec(raw.trim());if(!match)return null;const [,user,track,third]=match;
 if(third&&track!=='sets')return null;if(!third&&['sets','tracks','likes','reposts','albums','popular-tracks','followers','following','spotlight'].includes(track))return null;
 if(['discover','stream','you','search','charts','settings','upload','pages','terms-of-use'].includes(user))return null;
 return 'https://soundcloud.com/'+user+'/'+track+(third?'/'+third:'');
}
export function normalizeRadio(raw){const v=raw&&typeof raw==='object'?raw:{};return {source:Object.hasOwn(stations,v.source)?v.source:'original',url:soundCloudURL(v.url)||'',volume:Number.isFinite(v.volume)?Math.max(0,Math.min(1,v.volume)):.8,favorites:Array.isArray(v.favorites)?[...new Set(v.favorites.filter(s=>Object.hasOwn(stations,s)&&s!=='off'))]:[]}}
export function widgetURL(raw){const url=soundCloudURL(raw);return url?'https://w.soundcloud.com/player/?url='+encodeURIComponent(url)+'&auto_play=false&show_user=true&show_artwork=true&single_active=true':null}
export function createSourceGate(){let generation=0;return {next:()=>++generation,current:id=>id===generation}}
