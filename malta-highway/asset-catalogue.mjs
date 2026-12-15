// Pure catalogue validation, deterministic role selection and bounded loading.
export const roles=Object.freeze({
 player:['finishline_service_van','delivery_van','high_roof_van'],
 hatch:['toyota_aygo_2015','mazda_demio_2015','toyota_vitz','suzuki_swift','fiat_500','mini_hatch','hyundai_i20','kia_picanto','vw_golf','honda_fit'],
 saloon:['toyota_corolla'],suv:['nissan_qashqai','mitsubishi_asx'],van:['panel_van_blue'],police:['police_car'],ambulance:['ambulance'],tow:['tow_truck'],
 townhouse:Array.from({length:10},(_,i)=>'townhouse_'+String(i+1).padStart(2,'0')),
 apartment:Array.from({length:10},(_,i)=>'apartment_'+String(i+1).padStart(2,'0')),
 tree:['olive_01','carob_01','palm_01','olive_02','carob_02','palm_02'],
 lamp:['streetlight_01'],pedestrian:['casual_man','casual_woman','elder_man','elder_woman','student_man','student_woman','office_man','office_woman','tourist_man','tourist_woman','construction_worker','delivery_worker'],
 character:['delivery_worker','casual_man','construction_worker']
});
export const startupIds=['finishline_service_van','delivery_worker','townhouse_01','apartment_01','olive_01','streetlight_01','toyota_aygo_2015','casual_man','casual_woman'];
export function validateRegistry(doc){
 if(!Array.isArray(doc?.assets))throw Error('registry assets array missing');
 const entries=new Map(),errors=[];
 for(const a of doc.assets){
  if(!a||typeof a.id!=='string'||!/^[a-z0-9_]+$/.test(a.id)||typeof a.category!=='string'||a.path!=='models/'+a.category+'/'+a.id+'.glb'||!/^[a-z_]+$/.test(a.category)||!Number.isSafeInteger(a.bytes)||a.bytes<20||entries.has(a.id)){errors.push(String(a?.id??'unknown'));continue}
  entries.set(a.id,a);
 }
 if(!entries.size)throw Error('registry has no valid entries');
 return {entries,errors};
}
export function pickRole(role,seed=0,registry=null){const list=(roles[role]||[]).filter(id=>!registry||registry.has(id));return list.length?list[((Math.trunc(Number(seed)||0)%list.length)+list.length)%list.length]:null}
export function createQueue(worker,limit=4){
 const queued=new Map();let active=0,peak=0,order=0;
 function pump(){while(active<limit){const job=[...queued.values()].filter(j=>!j.running).sort((a,b)=>a.priority-b.priority||a.order-b.order)[0];if(!job)break;job.running=true;active++;peak=Math.max(peak,active);Promise.resolve().then(()=>worker(job.id)).then(job.resolve,job.reject).finally(()=>{active--;queued.delete(job.id);pump()})}}
 return {request(id,priority=10){let job=queued.get(id);if(job){job.priority=Math.min(job.priority,priority);return job.promise}let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});queued.set(id,{id,priority,order:order++,running:false,promise,resolve,reject});pump();return promise},stats:()=>({active,queued:queued.size-active,peak})};
}
export function frameSummary(values){const a=values.filter(x=>Number.isFinite(x)&&x>0).sort((x,y)=>x-y);if(!a.length)return {samples:0};const p=q=>a[Math.ceil(a.length*q)-1];return {samples:a.length,medianFPS:1000/p(.5),p50:p(.5),p95:p(.95),p99:p(.99),meanFPS:1000/(a.reduce((s,v)=>s+v,0)/a.length)}}
