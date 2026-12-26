import {randomBytes} from 'node:crypto';
import {getPool,tx} from './db.js';
import {digest} from './auth.js';
import {paymentReady,callbackBase,createPayment,verifyPayment,safePaymentUrl} from './providers.js';
const issue=(message,status)=>Object.assign(Error(message),{publicMessage:message,status});
export async function beginPayment(customerId,id,create=createPayment){
 if(!paymentReady())throw issue('درگاه پرداخت تنظیم نشده است.',503);
 const token=randomBytes(32).toString('base64url');
 const claim=await tx(async c=>{
  const {rows:[o]}=await c.query('SELECT * FROM orders WHERE id=$1 AND customer_id=$2 FOR UPDATE',[id,customerId]);
  if(!o||o.payment_method!=='bluepal')throw issue('سفارش پیدا نشد.',404);
  if(o.payment_status==='paid'||o.status==='cancelled')throw issue('سفارش قابل پرداخت نیست.',409);
  const {rows:[a]}=await c.query('SELECT * FROM payment_attempts WHERE order_id=$1',[id]);
  if(a){if(a.status==='pending'&&safePaymentUrl(a.payment_url))return {url:a.payment_url};throw issue('وضعیت تراکنش در حال بررسی است؛ دوباره پرداخت ایجاد نکنید.',409)}
  const amount=Number(o.total_toman);if(!Number.isSafeInteger(amount)||amount<=0)throw issue('مبلغ سفارش معتبر نیست.',409);
  await c.query("INSERT INTO payment_attempts(order_id,callback_hash,amount_toman,status) VALUES($1,$2,$3,'creating')",[id,digest(token),amount]);
  return {amount};
 });
 if(claim.url)return claim.url;
 try{
  const result=await create({amount:claim.amount,callback:callbackBase()+'/api/payments/callback?token='+token,orderId:id});
  await getPool().query("UPDATE payment_attempts SET track_id=$1,payment_url=$2,status='pending' WHERE order_id=$3 AND status='creating'",[result.track,result.url,id]);
  return result.url;
 }catch{
  await getPool().query("UPDATE payment_attempts SET status='unknown' WHERE order_id=$1 AND status='creating'",[id]);
  throw issue('نتیجه ایجاد پرداخت نامشخص است؛ سفارش محفوظ است. با پشتیبانی تماس بگیرید.',503)
 }
}
export async function reconcilePayment(id,verify=verifyPayment){
 const claim=await tx(async c=>{
  const {rows:[a]}=await c.query('SELECT * FROM payment_attempts WHERE order_id=$1 FOR UPDATE',[id]);
  if(!a)return null;if(a.status==='paid')return {paid:true};
  if(!a.track_id||!['pending','unknown'].includes(a.status))return null;
  if(a.last_checked_at&&Date.now()-new Date(a.last_checked_at).getTime()<10000)return null;
  await c.query('UPDATE payment_attempts SET last_checked_at=now() WHERE order_id=$1',[id]);return a;
 });
 if(!claim)return false;if(claim.paid)return true;
 let verified=false;try{verified=await verify(claim.track_id,Number(claim.amount_toman))}catch{return false}
 if(!verified)return false;
 return tx(async c=>{
  const {rows:[o]}=await c.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE',[id]);
  const {rows:[a]}=await c.query('SELECT * FROM payment_attempts WHERE order_id=$1 FOR UPDATE',[id]);
  if(a.status==='paid')return true;
  if(o.status==='cancelled'||o.payment_method!=='bluepal'||o.total_toman!==a.amount_toman||a.track_id!==claim.track_id)return false;
  await c.query("UPDATE orders SET payment_status='paid',payment_reference=$1,paid_at=now() WHERE id=$2",['bluepal:'+a.track_id,id]);
  await c.query("UPDATE payment_attempts SET status='paid',verified_at=now() WHERE order_id=$1",[id]);
  await c.query("INSERT INTO order_events(order_id,from_status,to_status) VALUES($1,'unpaid','payment_verified')",[id]);return true
 });
}
export async function callbackOrder(token){if(!token||!/^[A-Za-z0-9_-]{43}$/.test(token))return null;const {rows:[r]}=await getPool().query('SELECT order_id FROM payment_attempts WHERE callback_hash=$1',[digest(token)]);return r?.order_id||null}
