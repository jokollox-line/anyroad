// Pure presentation policies: no physics or save-state changes.
export const trafficVariants=Object.freeze({
 hatch:['toyota_aygo_2015','mazda_demio_2015','toyota_vitz','suzuki_swift','fiat_500','mini_hatch','hyundai_i20','kia_picanto','vw_golf','honda_fit','mt_city','mt_compact'],
 saloon:['toyota_corolla','smart_roadster_2002','bmw_i8','mazda_mx5','taxi','mt_roadster','mt_coupe','mt_saloon','mt_taxi','mt_estate'],
 suv:['nissan_qashqai','mitsubishi_asx','mt_suv','mt_pickup'],van:['panel_van_blue','small_trade_van','delivery_van','mt_courier','mt_utility'],bus:['mt_bus'],
 police:['police_car'],ambulance:['ambulance'],tow:['tow_truck'],fire:[]
});
export const peopleVariants=['casual_man','casual_woman','elder_man','elder_woman','student_man','student_woman','office_man','office_woman','tourist_man','tourist_woman','construction_worker','delivery_worker'];
export function variant(kind,seed){const ids=trafficVariants[kind]||[];return ids.length?ids[((Math.trunc(seed)%ids.length)+ids.length)%ids.length]:null}
export function trafficKind(seed){const n=((Math.trunc(seed)%100)+100)%100;return n<49?'hatch':n<71?'saloon':n<83?'suv':n<96?'van':n<98?'police':n===98?'ambulance':'tow'}
export const damp=(rate,dt)=>1-Math.exp(-Math.max(0,dt)*rate);
export const drivingFov=(speed,cockpit,foot)=>foot?65:cockpit?67:67+Math.min(7,Math.abs(speed)*.22);
export function clearCameraFraction(x,z,dx,dz,blocked){for(let i=1;i<=16;i++){const t=i/16;if(blocked(x+dx*t,z+dz*t))return Math.max(.12,(i-1)/16)}return 1}
