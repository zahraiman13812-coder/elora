import {catalog,samples,config} from '../../../lib/catalog.js';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(){try{if(!process.env.DATABASE_URL)return Response.json({products:samples,demo:true,config:{enabled:false,shipping:null}});return Response.json({products:await catalog(),demo:false,config:config()},{headers:{'Cache-Control':'no-store'}})}catch{return Response.json({error:'اتصال به کاتالوگ برقرار نشد.'},{status:503})}}
