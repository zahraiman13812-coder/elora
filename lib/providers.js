const BLUE='https://www.bluepal.ir';
export const loginReady=()=>Boolean(process.env.DATABASE_URL&&process.env.RESEND_API_KEY&&process.env.RESEND_FROM&&process.env.SESSION_SECRET?.length>=32);
export function callbackBase(){try{const u=new URL(process.env.APP_URL);return u.protocol==='https:'&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash?u.origin:null}catch{return null}}
export const paymentReady=()=>Boolean(loginReady()&&callbackBase()&&process.env.BLUEPAL_API_KEY&&process.env.BLUEPAL_MERCHANT_ID);
async function request(fetcher,url,key,method,body){const r=await fetcher(url,{method,headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(12000),redirect:'error',cache:'no-store'});if(!r.ok)throw Error('PROVIDER_HTTP_'+r.status);return r.json()}
function providerPath(value,allowed){if(!allowed.includes(value))throw Error('BLUEPAL_PATH_INVALID');return value}
export async function sendCode(email,code,fetcher=fetch){const d=await request(fetcher,'https://api.resend.com/emails',process.env.RESEND_API_KEY,'POST',{from:process.env.RESEND_FROM,to:[email],subject:'کد ورود الورا | ELORA',text:'کد ورود شما: '+code+'\nاین کد تا ۱۰ دقیقه اعتبار دارد. اگر درخواست نکرده‌اید، نادیده بگیرید.'});if(typeof d.id!=='string')throw Error('RESEND_INVALID_RESPONSE')}
export function safePaymentUrl(value){try{const u=new URL(value);return u.protocol==='https:'&&['bluepal.ir','www.bluepal.ir'].includes(u.hostname)&&!u.username&&!u.password&&!u.port&&u.pathname.startsWith('/pay/')?u.href:null}catch{return null}}
export async function createPayment({amount,callback,orderId},fetcher=fetch){
 const path=providerPath(process.env.BLUEPAL_REQUEST_PATH||'/api/v1/payments/request',['/api/v1/payments/request','/v1/payments/request']);
 const d=await request(fetcher,BLUE+path,process.env.BLUEPAL_API_KEY,'POST',{merchant_id:process.env.BLUEPAL_MERCHANT_ID,amount,callback_url:callback,description:'ELORA '+orderId});
 const url=safePaymentUrl(d.payment_url);if(d.result!==100||typeof d.track_id!=='string'||!d.track_id||d.track_id.length>200||!url)throw Error('BLUEPAL_INVALID_REQUEST_RESPONSE');return {track:d.track_id,url}
}
export async function verifyPayment(track,amount,fetcher=fetch){
 const path=providerPath(process.env.BLUEPAL_VERIFY_PATH||'/api/v1/payments/verify',['/api/v1/payments/verify','/v1/payments/verify']);
 const d=await request(fetcher,BLUE+path+'/'+encodeURIComponent(track),process.env.BLUEPAL_API_KEY,'GET');
 const verifiedAmount=typeof d.amount==='string'&&/^\d+$/.test(d.amount)?Number(d.amount):d.amount;
 return d.result===100&&d.status==='success'&&Number.isSafeInteger(verifiedAmount)&&verifiedAmount===amount&&(!d.track_id||d.track_id===track)&&(!d.merchant_id||d.merchant_id===process.env.BLUEPAL_MERCHANT_ID)
}
