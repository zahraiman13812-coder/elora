import {createHmac,createHash,timingSafeEqual} from 'node:crypto';
import {cookies} from 'next/headers';
export const authReady=()=>!!(process.env.DATABASE_URL&&process.env.ADMIN_PASSWORD?.length>=16&&process.env.SESSION_SECRET?.length>=32);
const digest=s=>createHash('sha256').update(s).digest();
export function checkPassword(p){return authReady()&&typeof p==='string'&&timingSafeEqual(digest(p),digest(process.env.ADMIN_PASSWORD))}
const sign=s=>createHmac('sha256',process.env.SESSION_SECRET).update(s).digest('base64url');
export function makeSession(){const exp=String(Date.now()+8*3600*1000);return exp+'.'+sign(exp)}
export async function authorized(){if(!authReady())return false;const val=(await cookies()).get('elora_admin')?.value||'';const [exp,sig,...rest]=val.split('.');return !rest.length&&!!sig&&Number(exp)>Date.now()&&timingSafeEqual(digest(sig),digest(sign(exp)))}
export function sameOrigin(req){const origin=req.headers.get('origin');const host=req.headers.get('host');try{return !!origin&&new URL(origin).host===host}catch{return false}}
export const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export function error(e){if(e?.publicMessage)return json({error:e.publicMessage},e.status||400);console.error('ELORA request failed:',e?.code||e?.message||'unknown');return json({error:'خطای سرور؛ دوباره تلاش کنید.'},500)}
export function fail(message,status=400){const e=new Error(message);e.publicMessage=message;e.status=status;throw e}
