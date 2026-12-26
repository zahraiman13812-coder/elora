export const measurements=[{key:'bust',label:'دور سینه',help:'متر را دور برجسته‌ترین قسمت سینه، افقی و بدون فشار قرار دهید.'},{key:'waist',label:'دور کمر',help:'متر را دور قسمت طبیعی کمر قرار دهید.'},{key:'hips',label:'دور باسن',help:'متر را دور پهن‌ترین قسمت باسن به صورت افقی قرار دهید.'}];
export const digitString=s=>String(s??'').replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/٫/g,'.').trim();
export const measurementValue=s=>{const t=digitString(s);return /^\d{1,3}(?:\.\d{1,2})?$/.test(t)&&Number(t)>0&&Number(t)<=300?Number(t):null};
export function chartDimensions(chart=[]){return measurements.filter(m=>chart.some(r=>Array.isArray(r[m.key])))}
export function findFits(chart,values,variants){
 const dims=chartDimensions(chart);
 if(!chart.length||!dims.length||dims.some(m=>measurementValue(values[m.key])===null))return {state:'incomplete',matches:[]};
 const matches=chart.filter(r=>dims.every(m=>Array.isArray(r[m.key])&&measurementValue(values[m.key])>=r[m.key][0]&&measurementValue(values[m.key])<=r[m.key][1])).map(r=>({size:r.size,variants:variants.filter(v=>v.size===r.size&&v.stock>0&&v.active!==false)}));
 return {state:matches.length?'matched':'none',matches}
}
