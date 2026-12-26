import {cookies} from 'next/headers';
import {sameOrigin,json} from '../../../../lib/security.js';
export async function POST(req){if(!sameOrigin(req))return json({error:'درخواست نامعتبر'},403);(await cookies()).delete('elora_admin');return json({ok:true})}
