'use client';
import {measurements,measurementValue} from '../lib/sizing.js';
const blank=size=>({size,bust:['',''],waist:['',''],hips:['','']});
export function chartForSave(rows=[]){
 return rows.map(r=>{const item={size:r.size};for(const m of measurements){const a=r[m.key];if(!a||a.every(v=>v===''||v===null||v===undefined))continue;const values=a.map(measurementValue);if(values.some(v=>v===null)||values[0]>values[1])throw Error('بازه '+m.label+' برای سایز '+r.size+' معتبر نیست.');item[m.key]=values}return item});
}
export default function SizeChartEditor({rows=[],variants=[],onChange}){
 const sizes=[...new Set(variants.map(v=>v.size.trim()).filter(Boolean))];
 function patch(i,key,j,value){onChange(rows.map((r,n)=>n===i?{...r,[key]:(r[key]||['','']).map((v,k)=>k===j?value:v)}:r))}
 return <fieldset className="chart-editor"><legend>جدول اندازه بدن مخصوص محصول (سانتی‌متر)</legend><p>فقط بازه‌های واقعی اعلام‌شده توسط تولیدکننده را ثبت کنید. اگر جدول ندارید این بخش را خالی بگذارید. برای تمام ردیف‌ها ابعاد یکسان را تکمیل کنید.</p>{rows.map((r,i)=><div className="chart-editor-row" key={i}><label>سایز<select value={r.size} onChange={e=>onChange(rows.map((x,n)=>n===i?{...x,size:e.target.value}:x))}><option value="">انتخاب سایز</option>{[...new Set([...sizes,r.size])].filter(Boolean).map(s=><option key={s}>{s}</option>)}</select></label>{measurements.map(m=><div key={m.key} className="chart-editor-range"><label>{m.label} از<input inputMode="decimal" dir="ltr" value={r[m.key]?.[0]??''} onChange={e=>patch(i,m.key,0,e.target.value)}/></label><label>تا<input inputMode="decimal" dir="ltr" value={r[m.key]?.[1]??''} onChange={e=>patch(i,m.key,1,e.target.value)}/></label></div>)}<button type="button" className="btn outline" onClick={()=>onChange(rows.filter((_,n)=>n!==i))}>حذف ردیف</button></div>)}<button type="button" className="btn outline" disabled={!sizes.some(s=>!rows.some(r=>r.size===s))} onClick={()=>onChange([...rows,blank(sizes.find(s=>!rows.some(r=>r.size===s)))])}>افزودن ردیف سایز</button></fieldset>
}
