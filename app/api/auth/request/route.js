import {z} from 'zod';
import {startLogin,normalizedEmail} from '../../../../lib/auth.js';
import {sameOrigin,json,error} from '../../../../lib/security.js';
export async function POST(req){try{if(!sameOrigin(req))return json({error:'درخواست نامعتبر'},403);const {email}=await req.json();const value=normalizedEmail(email);if(!z.string().email().max(254).safeParse(value).success)return json({error:'ایمیل نامعتبر است.'},400);return json({challenge:await startLogin(value)})}catch(e){return error(e)}}
