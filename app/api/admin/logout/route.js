import {logoutCustomer} from '../../../../lib/session.js';
import {sameOrigin,json} from '../../../../lib/security.js';
export async function POST(req){if(!sameOrigin(req))return json({error:'درخواست نامعتبر'},403);await logoutCustomer();return json({ok:true})}
