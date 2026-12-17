import assert from 'node:assert/strict';
import {atmosphere,renderSize,makeSurfaceStyler} from '../cinematic-rendering.mjs';
let n=0;const check=(x,msg)=>{assert(x,msg);n++};
const noon=atmosphere(12,0,3),dusk=atmosphere(17.65,0,3),night=atmosphere(0,0,3),rain=atmosphere(12,1,3);
check(noon.day===1&&night.night===1,'day/night');check(dusk.warm>noon.warm,'golden hour');check(night.ambient<noon.ambient,'night ambient');check(rain.roadRoughness<noon.roadRoughness,'wet roughness');check(rain.roadReflectivity>noon.roadReflectivity,'wet reflectivity');check(rain.fogFar<noon.fogFar,'rain haze');check(night.glow>noon.glow,'night glow');
for(let q=0;q<4;q++){const a=atmosphere(10,0,q);check(a.post===(q>=2),'quality post');check(a.lights===q,'bounded light pool');check(a.detail>=0&&a.detail<=1,'detail bound')}
check(atmosphere(24,0).night===night.night,'clock wrap');check(atmosphere(12,5).wet===1,'rain clamp');
for(const [w,h] of [[640,360],[1920,1080],[3840,2160],[1024,2048]]){const [a,b]=renderSize(w,h);check(a*b<=2073600&&a<=w&&b<=h,'bounded render target')}
const styler=makeSurfaceStyler(),materials=[];
for(const kind of ['road','stone','vehicle']){let called=0;const mat={isMeshStandardMaterial:true,onBeforeCompile(){called++},customProgramCacheKey(){return 'original'}};styler.style(mat,kind);const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <color_fragment>\n#include <roughnessmap_fragment>\n#include <metalnessmap_fragment>\n#include <normal_fragment_maps>'};mat.onBeforeCompile(shader);check(called===1,'prior hook preserved');check(shader.fragmentShader.includes('mhEnabled')&&shader.uniforms.mhEnabled.value===1,'uniform injection');check(kind==='vehicle'?shader.fragmentShader.includes('mhGlass'):shader.vertexShader.includes('instanceMatrix')&&shader.fragmentShader.includes('dFdx'),'material-specific shader path');check(mat.customProgramCacheKey().includes(kind),'distinct shader keys');const cb=mat.onBeforeCompile;styler.style(mat,kind);check(cb===mat.onBeforeCompile,'idempotent styling');materials.push(shader)}
styler.update(rain,false);check(materials.every(s=>s.uniforms.mhEnabled.value===0&&s.uniforms.mhWet.value===1),'baseline toggle shared uniforms');
console.log(n+' cinematic rendering policy and shader injection assertions passed (not GPU compilation).');
