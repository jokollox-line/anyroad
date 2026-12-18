// Original Mediterranean rendering policy. No changes to simulation, saves or assets.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export function atmosphere(hour,wetness,quality=2){
 const h=((hour%24)+24)%24,alt=Math.sin((h-6)*Math.PI/12),day=smooth(-.10,.33,alt),night=1-day,warm=smooth(-.10,.03,alt)*(1-smooth(.10,.52,alt)),wet=clamp(wetness),q=clamp(Math.trunc(quality),0,3);
 return {day,night,warm,wet,exposure:(.96+night*.22+warm*.08)*(1-wet*.12),ambient:(.24+day*1.12)*(1-wet*.26),environment:(.18+day*.65)*(1-wet*.15),roadRoughness:.93-wet*.62,roadReflectivity:.25+wet*.72,fogNear:90+day*85-wet*32,fogFar:520-wet*235-night*65,detail:q===0?0:q===1?.55:1,glow:q>=2?.10+night*.12:0,post:q>=2,lights:[0,1,2,3][q],contact:q>=1};
}
export function renderSize(width,height,limit=2073600){const ratio=Math.min(1,Math.sqrt(limit/Math.max(1,width*height)));return [Math.max(1,Math.floor(width*ratio)),Math.max(1,Math.floor(height*ratio))]}
export function makeSurfaceStyler(){
 const uniforms={mhDetail:{value:1},mhWet:{value:0},mhEnabled:{value:1}},styled=new WeakSet();
 function style(mat,kind){if(!mat?.isMeshStandardMaterial||styled.has(mat))return mat;styled.add(mat);
 const previous=mat.onBeforeCompile,priorKey=mat.customProgramCacheKey?.bind(mat);const key='malta-cinematic-v1:'+kind,road=kind==='road',vehicle=kind==='vehicle';
 mat.onBeforeCompile=function(shader,renderer){previous?.call(this,shader,renderer);Object.assign(shader.uniforms,uniforms);
 if(vehicle){shader.fragmentShader='uniform float mhEnabled;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nfloat mhGlass=smoothstep(.02,.15,diffuseColor.b-diffuseColor.r)*(1.-smoothstep(.15,.55,length(diffuseColor.rgb)));float mhPaint=smoothstep(.12,.48,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));roughnessFactor=mix(roughnessFactor,mix(.78,.32,max(mhPaint,mhGlass)),mhEnabled);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.04+.18*mhPaint,mhEnabled);');return;}
 shader.vertexShader='varying vec3 mhWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
 vec4 mhP=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 mhP=instanceMatrix*mhP;
 #endif
 mhWorld=(modelMatrix*mhP).xyz;`);
 shader.fragmentShader=`varying vec3 mhWorld; uniform float mhDetail,mhWet,mhEnabled;
 float mhHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float mhNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mhHash(i),mhHash(i+vec2(1.,0.)),f.x),mix(mhHash(i+vec2(0.,1.)),mhHash(i+vec2(1.,1.)),f.x),f.y);}
 float mhStone(vec2 p){float row=floor(p.y/.33);vec2 b=vec2(p.x/.66+mod(row,2.)*.5,p.y/.33);vec2 e=min(fract(b),1.-fract(b));float mortar=1.-smoothstep(.012,.036,min(e.x,e.y));return mhNoise(floor(b)*.83)*.11-mortar*.18+(mhNoise(p*18.)-.5)*.085;}
 float mhRoad(vec2 p){return (mhNoise(p*34.)-.5)*.18+(mhNoise(p*.43)-.5)*.19;}
 `+shader.fragmentShader;
 const detail=`float mhFade=(1.-smoothstep(45.,155.,length(vViewPosition)))*mhDetail*mhEnabled;
 float mhPattern=0.; float mhPuddle=0.;
 if(mhFade>.001){${road?'mhPattern=mhRoad(mhWorld.xz); mhPuddle=smoothstep(.35,.76,mhNoise(mhWorld.xz*.19));':'vec3 w=normalize(abs(cross(dFdx(mhWorld),dFdy(mhWorld)))+vec3(.00001)); mhPattern=mhStone(mhWorld.zy)*w.x+mhStone(mhWorld.xz)*w.y+mhStone(mhWorld.xy)*w.z;'} }
 diffuseColor.rgb*=1.+mhPattern*mhFade;${road?'diffuseColor.rgb*=1.-mhWet*mhEnabled*(.16+.13*mhPuddle);':''}`;
 shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+detail);
 if(road)shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor-mhWet*mhPuddle*.22*mhFade,.09,1.);');
 // Derivative bump in view space, no additional vertex attributes/texture samplers.
 shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 if(mhFade>.001){float mhH=mhPattern*mhFade*${road?'.014':'.033'};vec3 mhDx=dFdx(-vViewPosition),mhDy=dFdy(-vViewPosition);vec3 mhR1=cross(mhDy,normal),mhR2=cross(normal,mhDx);float mhDet=dot(mhDx,mhR1);vec3 mhGrad=sign(mhDet)*(dFdx(mhH)*mhR1+dFdy(mhH)*mhR2);normal=normalize(max(abs(mhDet),.000001)*normal-mhGrad);}`);
 };
 mat.customProgramCacheKey=()=> (priorKey?.()||'')+key;mat.needsUpdate=true;return mat}
 return {style,update(s,enabled=true){uniforms.mhDetail.value=s.detail;uniforms.mhWet.value=s.wet;uniforms.mhEnabled.value=enabled?1:0}}
}
function makeEnvironment(T,renderer){
 // Original low-resolution procedural sky probe; no downloaded HDR or imagery.
 const width=128,height=64,data=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const v=y/(height-1),up=Math.sin((v-.5)*Math.PI),horizon=Math.exp(-Math.abs(up)*5),sun=Math.exp(-((x/width-.73)**2+(v-.69)**2)*185),i=(y*width+x)*4;const sky=up>0?[.20,.36,.63]:[.16,.135,.10];for(let c=0;c<3;c++)data[i+c]=Math.round(255*clamp(sky[c]+horizon*[.37,.35,.30][c]+sun*[.65,.53,.34][c]));data[i+3]=255}
 const tex=new T.DataTexture(data,width,height,T.RGBAFormat,T.UnsignedByteType);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.LinearSRGBColorSpace;tex.needsUpdate=true;
 const gen=new T.PMREMGenerator(renderer);try{return gen.fromEquirectangular(tex)}finally{tex.dispose();gen.dispose()}
}
export function createCinematic(T,renderer,scene,ambient,styler){
 let enabled=true,env=null,target=null,state=atmosphere(8,0,2),quality=2,lastLamp=-Infinity,lastMap=null,lastLamps=[],postUsed=false,warning=null;
 const oldTone=renderer.toneMapping,oldExposure=renderer.toneMappingExposure,oldAmbient=ambient.intensity,oldAmbientColor=ambient.color.clone(),oldEnv=scene.environment,oldEnvIntensity=scene.environmentIntensity;
 const tintDay=new T.Color(0xe4f3ff),tintNight=new T.Color(0x7295c6),warm=new T.Color(0xffbb79),cool=new T.Color(0xa6c9ed);
 const lamps=Array.from({length:3},()=>{const l=new T.PointLight(0xffb76b,0,24,1.8);scene.add(l);return l});
 const beam=new T.SpotLight(0xffefd7,0,85,Math.PI/5,.62,1.65);scene.add(beam,beam.target);
 const contactCanvas=document.createElement('canvas');contactCanvas.width=contactCanvas.height=64;const ctx=contactCanvas.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(22,18,14,.62)');g.addColorStop(.4,'rgba(22,18,14,.34)');g.addColorStop(1,'rgba(22,18,14,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);const contactTex=new T.CanvasTexture(contactCanvas);const contact=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:contactTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,toneMapped:false}));contact.rotation.x=-Math.PI/2;contact.renderOrder=3;contact.visible=false;scene.add(contact);
 const postScene=new T.Scene(),postCamera=new T.OrthographicCamera(-1,1,1,-1,0,1),postUniforms={source:{value:null},pixel:{value:new T.Vector2()},glow:{value:0},warm:{value:0},night:{value:0},wet:{value:0}};
 const material=new T.ShaderMaterial({uniforms:postUniforms,depthTest:false,depthWrite:false,toneMapped:true,vertexShader:'varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 uv0;uniform sampler2D source;uniform vec2 pixel;uniform float glow,warm,night,wet;
 vec3 hot(vec2 p){vec3 c=texture2D(source,clamp(p,vec2(0.),vec2(1.))).rgb;return c*smoothstep(.85,2.4,max(c.r,max(c.g,c.b)));}
 void main(){vec3 c=texture2D(source,uv0).rgb;vec2 d=pixel*2.7;
 c+=glow*.25*(hot(uv0+vec2(d.x,0.))+hot(uv0-vec2(d.x,0.))+hot(uv0+vec2(0.,d.y))+hot(uv0-vec2(0.,d.y)));
 c*=mix(vec3(1.),vec3(1.045,1.012,.94),warm);c*=mix(vec3(1.),vec3(.94,1.,1.06),night*.5);
 float l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,vec3(l),wet*.06);c*=1.-.10*smoothstep(.27,.75,length(uv0-.5));
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);quad.frustumCulled=false;postScene.add(quad);const size=new T.Vector2();
 const canPost=renderer.capabilities.isWebGL2&&renderer.extensions.has('EXT_color_buffer_float');
 function setEnabled(v){enabled=!!v;if(!enabled){target?.dispose();target=null;postUsed=false;scene.environment=oldEnv;scene.environmentIntensity=oldEnvIntensity;ambient.intensity=oldAmbient;ambient.color.copy(oldAmbientColor);renderer.toneMapping=oldTone;renderer.toneMappingExposure=oldExposure;beam.intensity=0;beam.visible=false;lamps.forEach(l=>{l.intensity=0;l.visible=false});contact.visible=false}}
 function update(hour,wet,level,light,sun,road,geoRoad){quality=level;state=atmosphere(hour,wet,level);styler.update(state,enabled);if(!enabled){road.roughness=1-.57*wet;road.envMapIntensity=1;if(geoRoad){geoRoad.roughness=.9;geoRoad.envMapIntensity=1}return}
 beam.visible=true;lamps.forEach((l,i)=>l.visible=i<state.lights);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=state.exposure;ambient.intensity=state.ambient;ambient.color.copy(tintNight).lerp(tintDay,state.day);sun.color.copy(light.sun).lerp(warm,state.warm*.38).lerp(cool,state.wet*.2);sun.intensity=light.intensity*(1+.14*state.warm);scene.fog.near=state.fogNear;scene.fog.far=Math.max(scene.fog.near+20,Math.min(state.fogFar,level===0?340:level===1?420:550));road.roughness=state.roadRoughness;road.envMapIntensity=state.roadReflectivity;if(geoRoad){geoRoad.roughness=state.roadRoughness;geoRoad.envMapIntensity=state.roadReflectivity;}
 if(level>0&&!env&&!warning?.startsWith('Environment'))try{env=makeEnvironment(T,renderer)}catch(e){warning='Environment probe unavailable: '+e.message}
 scene.environment=level>0?env?.texture||oldEnv:oldEnv;scene.environmentIntensity=state.environment;
 }
 function localLights(map,car,focus,heading,onFoot){if(!enabled)return;const p=car.position,fx=Math.sin(heading),fz=Math.cos(heading);beam.intensity=onFoot?0:state.night*110;beam.position.set(p.x+fx*2,p.y+.8,p.z+fz*2);beam.target.position.set(p.x+fx*28,p.y-1,p.z+fz*28);
 const now=performance.now();if(map!==lastMap||now-lastLamp>220){lastMap=map;lastLamp=now;lastLamps=[];if(map&&state.night>.02&&state.lights){const cx=Math.floor(focus.x/80),cz=Math.floor(focus.z/80);for(let x=cx-1;x<=cx+1;x++)for(let z=cz-1;z<=cz+1;z++)for(const r of map.worldPlan?.byChunk.get(x+','+z)||[])if(r.kind==='lamp')lastLamps.push({...r,d:Math.hypot(focus.x-r.x,focus.z-r.z)});lastLamps.sort((a,b)=>a.d-b.d);lastLamps.length=Math.min(3,lastLamps.length)}}
 for(let i=0;i<lamps.length;i++){const l=lamps[i],r=lastLamps[i];l.intensity=r&&i<state.lights&&Math.hypot(r.x-focus.x,r.z-focus.z)<42?state.night*30:0;if(r)l.position.set(r.x,map.height(r.x,r.z)+4.45,r.z)}
 // A single cheap soft contact shadow only on approximately level ground; real shadow maps handle slopes.
 const h=map?.height;if(h){const floor=h(p.x,p.z),slope=Math.max(Math.abs(h(p.x+1,p.z)-h(p.x-1,p.z)),Math.abs(h(p.x,p.z+1)-h(p.x,p.z-1)));contact.visible=state.contact&&state.day>.15&&slope<.12&&p.y-floor<.6&&!onFoot;contact.position.set(p.x,floor+.075,p.z);contact.rotation.z=-heading;contact.scale.set(3.2*car.scale.x,5.5*car.scale.z,1);contact.material.opacity=.65*state.day}else contact.visible=false;
 }
 function render(camera){renderer.info.autoReset=false;renderer.info.reset();postUsed=false;
 if(!enabled||!state.post||!canPost||warning?.startsWith('Post')){if(target){target.dispose();target=null}renderer.render(scene,camera);return}
 renderer.getDrawingBufferSize(size);const [w,h]=renderSize(size.x,size.y);try{
 if(!target)target=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:true,stencilBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});else if(target.width!==w||target.height!==h)target.setSize(w,h);
 target.texture.colorSpace=T.LinearSRGBColorSpace;postUniforms.source.value=target.texture;postUniforms.pixel.value.set(1/w,1/h);postUniforms.glow.value=state.glow;postUniforms.warm.value=state.warm;postUniforms.night.value=state.night;postUniforms.wet.value=state.wet;
 renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(postScene,postCamera);postUsed=true;
 }catch(e){renderer.setRenderTarget(null);target?.dispose();target=null;warning='Post unavailable: '+e.message;renderer.info.reset();renderer.render(scene,camera)}}
 function dispose(){setEnabled(false);env?.dispose();quad.geometry.dispose();material.dispose();contact.geometry.dispose();contact.material.dispose();contactTex.dispose();scene.remove(contact,beam,beam.target,...lamps);renderer.info.autoReset=true}
 return {setEnabled,update,localLights,render,dispose,report:()=>({enabled,quality,post:postUsed,postSupported:canPost,environment:!!env,warning,targets:target?1:0,night:state.night,warm:state.warm,wet:state.wet,exposure:state.exposure,roadRoughness:state.roadRoughness})}
}
