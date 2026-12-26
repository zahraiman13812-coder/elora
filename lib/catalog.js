import {paymentReady,loginReady} from './providers.js';
import {getPool} from './db.js';
export const samples=[
{ id:'sample-blazer',slug:'sample-blazer',name:'کت کلاسیک بژ',category:'کت و مانتو',description:'نمونه تصویری استایل کلاسیک',image:'/assets/blazer.webp',variants:[],sample:true},
{ id:'sample-blouse',slug:'sample-blouse',name:'شومیز ساتن شیری',category:'شومیز',description:'نمونه تصویری شومیز روشن',image:'/assets/blouse.webp',variants:[],sample:true},
{ id:'sample-trousers',slug:'sample-trousers',name:'شلوار قهوه‌ای',category:'شلوار',description:'نمونه تصویری شلوار راسته',image:'/assets/trousers.webp',variants:[],sample:true},
{ id:'sample-coat',slug:'sample-coat',name:'مانتو بلند شتری',category:'کت و مانتو',description:'نمونه تصویری مانتو بلند',image:'/assets/coat.webp',variants:[],sample:true},
{ id:'sample-knit',slug:'sample-knit',name:'بافت مینیمال نخودی',category:'بافت',description:'نمونه تصویری بافت زنانه',image:'/assets/knit.webp',variants:[],sample:true}
];
export async function catalog(admin=false){const {rows}=await getPool().query(`SELECT p.*,COALESCE((SELECT json_agg(json_build_object('id',v.id,'size',v.size,'color',v.color,'sku',v.sku,'price_toman',v.price_toman,'stock',v.stock,'active',v.active) ORDER BY v.size,v.color) FROM variants v WHERE v.product_id=p.id AND ($1 OR v.active)), '[]'::json) variants FROM products p WHERE $1 OR p.active ORDER BY p.created_at DESC`,[admin]);return rows}
export function config(){const value=process.env.SHIPPING_TOMAN;const shipping= value!==undefined&&value!==''?Number(value):null;const paymentMode=process.env.PAYMENT_MODE==='offline'?'offline':'bluepal';return {paymentMode,loginEnabled:loginReady(),shipping: Number.isSafeInteger(shipping)&&shipping>=0&&shipping<=2147483647?shipping:null,enabled:(paymentMode==='offline'||paymentReady())&&process.env.ORDERS_ENABLED==='true'&&Number.isSafeInteger(shipping)&&shipping>=0&&shipping<=2147483647}}
