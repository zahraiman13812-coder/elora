import {callbackOrder,reconcilePayment} from '../../../../lib/payments.js';
import {callbackBase} from '../../../../lib/providers.js';
export async function GET(req){
 let paid=false;try{const id=await callbackOrder(new URL(req.url).searchParams.get('token'));if(id)paid=await reconcilePayment(id)}catch{console.error('ELORA: payment verification needs reconciliation')}
 const base=callbackBase();if(!base)return new Response('Payment callback not configured',{status:503});
 return new Response(null,{status:303,headers:{Location:base+'/payment/result?status='+(paid?'paid':'pending'),'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
}
