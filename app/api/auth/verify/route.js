import {z} from 'zod';
import {cookies} from 'next/headers';
import {finishLogin,sessionCookie,sessionOptions,revoke} from '../../../../lib/auth.js';
import {sameOrigin,json,error} from '../../../../lib/security.js';
export async function POST(req){try{if(!sameOrigin(req))return json({error:'درخواست نامعتبر'},403);const p=z.object({challenge:z.string().uuid(),code:z.string().regex(/^\d{6}$/)}).safeParse(await req.json());if(!p.success)return json({error:'کد نامعتبر'},400);const result=await finishLogin(p.data.challenge,p.data.code);const jar=await cookies();await revoke(jar.get(sessionCookie)?.value);jar.set(sessionCookie,result.token,sessionOptions);return json({ok:true})}catch(e){return error(e)}}
