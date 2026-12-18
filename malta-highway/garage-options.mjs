export const options={
 paint:{title:'Paint Job',limit:10,base:240,stars:true,items:[
 ['Site yellow',0xf6ce20],['Pearl',0xe7e7e7],['Slate',0x35485d],['Brick',0xc44129],['Pine',0x276653],['Azure',0x2483b6],['Sandstone',0xc9a875],['Lagoon',0x168b89],['Crimson',0x8f252b],['Obsidian',0x20232b]]},
 rim:{title:'Rim Installation',limit:10,base:180,stars:true,items:['Split five','Graphite seven','Bronze ten','Twin six','Rally five','Classic steel','Machined six','Mesh nine','Utility eight','Polished twelve']},
 decal:{title:'Sticker Application',limit:10,base:105,stars:true,items:['Tower crane','Brickwork','Hard hat','Crossed tools','Roofline','Paint roller','Excavator','Lightning','Pipework','Tile diamond']},
 decoration:{title:'Decorations',limit:10,base:90,stars:true,items:['Maltese flag','EU flag','Italian flag','UK flag','Santahat','Mr Bean on sofa','Car antenna','Solar roof panel','Rosette mirror charm','Finishline pennant']},
 system:{title:'Vehicle Systems Upgrade',limit:20,items:['Suspension','Brakes','Exhaust system','Hybrid engine','V6 engine','V8 engine','V12 engine']}
};
export const engines=[['Starting engine',0,0,0,0],['V6 engine',.10,.05,-.10,3000],['V8 engine',.25,.10,-.20,10000],['V12 engine',.50,.15,-.30,15000]];
export function initialGarage(){return{levels:{paint:0,rim:0,decal:0,decoration:0,system:0},ratings:{paint:[],rim:[],decal:[],decoration:[]},systems:{suspension:0,brakes:0,exhaust:0,hybrid:0,engine:0},decorations:[],paintColor:null,rimStyle:0,decalStyle:0}}
export const cost=(type,n)=>Math.round(options[type].base*3*1.35**n);
export const stars=(type,n)=>options[type].stars?1+n%3:0;
export function gearTab(container,active,render){container.replaceChildren();let index=active;const update=()=>render(index,{back:()=>{index=(index+4)%5;update()},next:()=>{index=(index+1)%5;update()},index});update()}
