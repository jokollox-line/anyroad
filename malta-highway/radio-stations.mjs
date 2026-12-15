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
 try{const u=new URL(raw.trim());if(u.protocol!=='https:'||u.hostname!=='soundcloud.com'||u.port||u.username||u.password)return null;
 const parts=u.pathname.split('/').filter(Boolean);if(![2,3].includes(parts.length)||!parts.every(p=>/^[a-zA-Z0-9_-]+$/.test(p)))return null;
 if(parts.length===3&&parts[1]!=='sets')return null;
 if(['sets','tracks','likes','reposts','albums','popular-tracks','followers','following','spotlight'].includes(parts[1])&&parts.length===2)return null;
 if(['discover','stream','you','search','charts','settings','upload','pages','terms-of-use'].includes(parts[0]))return null;
 return 'https://soundcloud.com/'+parts.join('/');
 }catch{return null}
}
export function normalizeRadio(raw){const v=raw&&typeof raw==='object'?raw:{};return {source:Object.hasOwn(stations,v.source)?v.source:'original',url:soundCloudURL(v.url)||'',volume:Number.isFinite(v.volume)?Math.max(0,Math.min(1,v.volume)):.8,favorites:Array.isArray(v.favorites)?[...new Set(v.favorites.filter(s=>Object.hasOwn(stations,s)&&s!=='off'))]:[]}}
export function widgetURL(raw){const url=soundCloudURL(raw);if(!url)return null;const p=new URL('https://w.soundcloud.com/player/');p.searchParams.set('url',url);p.searchParams.set('auto_play','false');p.searchParams.set('show_user','true');p.searchParams.set('show_artwork','true');p.searchParams.set('single_active','true');return p.href}
export function createSourceGate(){let generation=0;return {next:()=>++generation,current:id=>id===generation}}
