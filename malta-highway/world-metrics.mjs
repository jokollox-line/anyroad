// Geographic world contract: +X east, +Z south, one scene unit = one metre.
export const GEO_SCALE=1, LEGACY_SCALE=.42, GEO_ORIGIN=[14.45,35.88], METRES_PER_DEGREE=111320, SCALE_VERSION=2;
export const project=([lon,lat])=>[(lon-GEO_ORIGIN[0])*METRES_PER_DEGREE*Math.cos(GEO_ORIGIN[1]*Math.PI/180),-(lat-GEO_ORIGIN[1])*METRES_PER_DEGREE];
export function unproject(x,z){return [GEO_ORIGIN[0]+x/(METRES_PER_DEGREE*Math.cos(GEO_ORIGIN[1]*Math.PI/180)),GEO_ORIGIN[1]-z/METRES_PER_DEGREE]}
export function migratePosition(p){if(!p||![p.x,p.z].every(Number.isFinite))return null;if(p.scaleVersion===SCALE_VERSION)return {...p};if(p.scaleVersion!==undefined&&p.scaleVersion!==1)return null;return {...p,x:p.x/LEGACY_SCALE,z:p.z/LEGACY_SCALE,scaleVersion:SCALE_VERSION}}
export const metresPosition=(x,z,heading)=>({x,z,heading,scaleVersion:SCALE_VERSION});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const yes=x=>['yes','true','1','-1'].includes(String(x));
export function roadProfile(tags={}){
 const highway=String(tags.highway||'residential'),major=/^(motorway|trunk)(_|$)/.test(highway),arterial=/^(primary|secondary|tertiary)(_|$)/.test(highway),minor=/^(service|living_street|track|path|footway|cycleway|steps)$/.test(highway);
 const round=['roundabout','circular'].includes(tags.junction),oneway=!['no','false','0'].includes(String(tags.oneway))&&(yes(tags.oneway)||round||highway==='motorway');
 const lanes=clamp(parseInt(tags.lanes)|| (round?1:major?(oneway?2:4):oneway||minor?1:2),1,6);
 const numeric=/^\s*\d+(?:\.\d+)?\s*(?:m)?\s*$/.test(String(tags.width??''))?parseFloat(tags.width):0;
 const laneWidth=major?3.75:arterial?3.65:minor?3:3.5,shoulder=major?.85:arterial?.75:.6;
 const defaultWidth=Math.max(minor?3.4:oneway?3.6:5.8,lanes*laneWidth+shoulder*2);
 // Tagged narrow historic/service roads remain narrow; arterial untagged widths allow passing.
 const total=numeric?clamp(numeric,2.4,32):defaultWidth;
 const taggedNarrow=numeric>0&&total<5.4;
 const width=total/2+(taggedNarrow?0:major?.35:.3);
 const marking=tags.lane_markings!=='no'&&!/^(living_street|service|track|path|footway|cycleway|steps)$/.test(highway);
 return {width,lanes,oneway,round,major,arterial,minor,marking,laneWidth:Math.min(laneWidth,total/lanes),taggedNarrow}
}
export function parkingWidth(profile,parking){return parking&&!profile.taggedNarrow?Math.max(profile.width+2.25,5.55):profile.width}
export function laneOffset(s,dir){const p=s.profile||roadProfile(s.tags);return p.oneway?0:dir*Math.min(Math.max(.5,s.width-1.05),p.laneWidth*.5)}
export function surfaceFor(tags={},onRoad=true){if(!onRoad)return 'grass';const s=String(tags.surface||'');if(/gravel|fine_gravel|pebblestone/.test(s))return 'gravel';if(/sand/.test(s))return 'sand';if(/mud/.test(s))return 'mud';if(/dirt|earth|ground|unpaved/.test(s)||tags.highway==='track')return 'dirt';if(/grass/.test(s))return 'grass';return 'asphalt'}
export function surfaceTune(surface,wetness=0){const t={asphalt:[1,1,1,.145],gravel:[.72,.80,.83,.26],dirt:[.66,.72,.74,.34],grass:[.59,.66,.68,.39],mud:[.42,.51,.5,.68],sand:[.48,.57,.53,.73]}[surface]||[1,1,1,.145],w=clamp(wetness,0,1);return {grip:t[0]*(1-w*(surface==='grass'||surface==='mud'?.35:.24)),drive:t[1],brake:t[2],drag:t[3],top:surface==='asphalt'?150:surface==='gravel'?95:surface==='sand'?48:75}}
export function slopeAt(height,x,z,heading){if(!height)return {long:0,cross:0};const fx=Math.sin(heading),fz=Math.cos(heading);return {long:(height(x+fx*2,z+fz*2)-height(x-fx*2,z-fz*2))/4,cross:(height(x+fz,z-fx)-height(x-fz,z+fx))/2}}
export function landFootprint(r,onLand,height){const c=Math.cos(r.a),q=Math.sin(r.a);for(const [u,v] of [[0,0],[-r.w,-r.l],[r.w,-r.l],[-r.w,r.l],[r.w,r.l],[-r.w,0],[r.w,0],[0,-r.l],[0,r.l]]){if(!onLand(r.x+c*u+q*v,r.z-q*u+c*v))return false}const g=slopeAt(height,r.x,r.z,r.a);return Math.abs(g.long)<=.78&&Math.abs(g.cross)<=.58}
