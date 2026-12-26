import {z} from 'zod';
import {currentCustomer} from '../../../../lib/session.js';
import {beginPayment} from '../../../../lib/payments.js';
import {sameOrigin,json,error} from '../../../../lib/security.js';
export async function POST(req){try{if(!sameOrigin(req))return json({error:'درخواست نامعتبر'},403);const c=await currentCustomer();if(!c)return json({error:'ورود لازم است.'},401);const p=z.object({id:z.string().uuid()}).safeParse(await req.json());if(!p.success)return json({error:'سفارش نامعتبر'},400);return json({url:await beginPayment(c.id,p.data.id)})}catch(e){return error(e)}}
