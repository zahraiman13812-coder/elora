import {logoutCustomer} from '../../../../lib/session.js';
import {sameOrigin,json,error} from '../../../../lib/security.js';
export async function POST(req){try{if(!sameOrigin(req))return json({error:'درخواست نامعتبر'},403);await logoutCustomer();return json({ok:true})}catch(e){return error(e)}}
