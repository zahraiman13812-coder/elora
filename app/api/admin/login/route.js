import {cookies} from 'next/headers';
import {authReady,checkPassword,makeSession,sameOrigin,json,error} from '../../../../lib/security.js';
import {getPool} from '../../../../lib/db.js';
export const runtime='nodejs';
export async function POST(req){try{if(!sameOrigin(req))return json({error:'درخواست نامعتبر'},403);if(!authReady())return json({error:'تنظیمات مدیریت تکمیل نشده است.'},503);
 const attempt=(await getPool().query(`INSERT INTO admin_login_attempts(bucket,attempts,expires_at) VALUES('admin',1,now()+interval '10 minutes') ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN admin_login_attempts.expires_at<now() THEN 1 ELSE admin_login_attempts.attempts+1 END, expires_at=CASE WHEN admin_login_attempts.expires_at<now() THEN now()+interval '10 minutes' ELSE admin_login_attempts.expires_at END RETURNING attempts`)).rows[0];
 if(attempt.attempts>15)return json({error:'تعداد تلاش زیاد است. بعداً امتحان کنید.'},429);
 const {password}=await req.json();if(!checkPassword(password))return json({error:'رمز عبور نادرست است.'},401);
 await getPool().query("DELETE FROM admin_login_attempts WHERE bucket='admin'");
 (await cookies()).set('elora_admin',makeSession(),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:28800});return json({ok:true})
 }catch(e){return error(e)}}
