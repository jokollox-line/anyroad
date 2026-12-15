import {modes,createRun,tickRun,highScore} from '../game-modes.mjs';
const assert=(v,m)=>{if(!v)throw Error(m)};
assert(Object.keys(modes).length===4,'four modes');
const run=(rate)=>{let r=createRun('challenge');for(let i=0;i<rate*90;i++)r=tickRun(r,1/rate,12,i>=rate*30?5:0);return r};
const a=run(30),b=run(60),c=run(120);assert(a.finished&&b.finished&&c.finished,'all finish');assert(a.score===b.score&&b.score===c.score&&a.score===1020,'deterministic score');assert(tickRun(a,1,100,100)===a,'finished immutable');assert(highScore(1100,a)===1100&&highScore(0,a)===1020,'personal best');assert(highScore(0,createRun('challenge'))===0,'no unfinished score');const free=createRun('free');assert(tickRun(free,1,100,100)===free,'non-challenge isolated');assert(createRun('challenge').score===0,'restart resets');
console.log('PASS: four modes, 90-second challenge, deterministic scoring, high score, restart and non-challenge isolation');