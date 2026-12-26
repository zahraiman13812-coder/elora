'use client';
import {useEffect,useRef,useState} from 'react';
import {Ruler,X,Check} from 'lucide-react';
import {measurements,chartDimensions,findFits,measurementValue} from '../lib/sizing.js';
const fa=n=>Number(n).toLocaleString('fa-IR');
export default function SizeGuide({product,onChoose}){
 const ref=useRef(null),trigger=useRef(null);const [values,setValues]=useState({}),[result,setResult]=useState(null);
 const chart=Array.isArray(product.size_chart)?product.size_chart:[];const dims=chartDimensions(chart);
 useEffect(()=>{setValues({});setResult(null)},[product.id]);
 function close(){ref.current?.close();trigger.current?.focus()}
 function calculate(e){e.preventDefault();setResult(findFits(chart,values,product.variants||[]))}
 return <><button type="button" className="size-guide-trigger" ref={trigger} onClick={()=>ref.current?.showModal()}><Ruler size={21}/><span>چه سایزی مناسب منه؟</span><span className="size-guide-arrow">←</span></button>
 <dialog ref={ref} className="size-dialog" aria-labelledby="size-guide-title" onClose={()=>trigger.current?.focus()} onClick={e=>{if(e.target===ref.current)close()}}><div className="size-dialog-inner">
 <button className="close" type="button" aria-label="بستن راهنمای سایز" onClick={close}><X size={20}/></button>
 <div className="size-heading"><Ruler size={27}/><div><h2 id="size-guide-title">راهنمای انتخاب سایز</h2><p>{product.name}</p></div></div>
 {chart.length&&dims.length?<><p>جدول اندازه‌های دور بدن برای این مدل؛ همه اندازه‌ها به سانتی‌متر هستند.</p><div className="size-table-wrap"><table className="size-table"><thead><tr><th scope="col">سایز</th>{dims.map(m=><th key={m.key} scope="col">{m.label}</th>)}</tr></thead><tbody>{chart.map(r=><tr key={r.size}><th scope="row">{r.size}</th>{dims.map(m=><td key={m.key}><bdi>{fa(r[m.key][0])} – {fa(r[m.key][1])}</bdi></td>)}</tr>)}</tbody></table></div>
 <form onSubmit={calculate} className="form"><h3>سایز مناسب من</h3><div className="size-measure-fields">{dims.map(m=><label key={m.key}>{m.label} (cm)<input dir="ltr" inputMode="decimal" required value={values[m.key]||''} onChange={e=>{setValues(v=>({...v,[m.key]:e.target.value}));setResult(null)}}/><small>{m.help}</small></label>)}</div><button className="btn dark" disabled={dims.some(m=>measurementValue(values[m.key])===null)}>پیشنهاد سایز</button><small>اندازه‌ها فقط در همین مرورگر بررسی می‌شوند؛ پیشنهاد، تضمین فیت نیست.</small></form>
 {result&&<div className="size-result" role="status">{result.state==='none'?<p>با اندازه‌های واردشده، سایز منطبق در جدول این مدل پیدا نشد. جدول مدل دیگری را بررسی کنید.</p>:result.state==='matched'?<><h3><Check size={18}/> سایزهای منطبق با جدول</h3>{result.matches.map(m=><div key={m.size} className="size-match"><strong>{m.size}</strong>{m.variants.length?m.variants.map(v=><button type="button" className="btn outline" key={v.id} onClick={()=>{onChoose(v.id);close()}}>انتخاب {v.color}</button>):<span>فعلاً ناموجود</span>}</div>)}</>:<p>تمام اندازه‌های لازم را وارد کنید.</p>}</div>}</>:<div className="notice">جدول سایز مخصوص این مدل هنوز توسط فروشگاه ثبت نشده است. برای جلوگیری از پیشنهاد اشتباه، سایز عددی حدسی نمایش داده نمی‌شود.</div>}
 <details className="measure-help"><summary>چطور درست اندازه بگیرم؟</summary>{measurements.map(m=><p key={m.key}><strong>{m.label}: </strong>{m.help}</p>)}</details>
 </div></dialog></>
}
