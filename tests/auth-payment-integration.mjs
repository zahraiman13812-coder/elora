// Disposable PostgreSQL only. No external API requests.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
if(!process.env.TEST_DATABASE_URL||process.env.ALLOW_DISPOSABLE_DB_TEST!=='yes')throw Error('Use a disposable TEST_DATABASE_URL and ALLOW_DISPOSABLE_DB_TEST=yes');
Object.assign(process.env,{DATABASE_URL:process.env.TEST_DATABASE_URL,SESSION_SECRET:'test-only-not-production-0123456789',RESEND_API_KEY:'fake',RESEND_FROM:'test@example.test',BLUEPAL_API_KEY:'fake',BLUEPAL_MERCHANT_ID:'fake',APP_URL:'https://example.test'});
const {getPool}=await import('../lib/db.js');
const {startLogin,finishLogin,customerForToken,revoke}=await import('../lib/auth.js');
const {beginPayment,callbackOrder,reconcilePayment}=await import('../lib/payments.js');
const pool=getPool();
try{
 await pool.query(await readFile(new URL('../db/001_init.sql',import.meta.url),'utf8'));
 let code;const challenge=await startLogin('test-'+randomUUID()+'@example.test',async(_email,otp)=>{code=otp});
 await assert.rejects(finishLogin(challenge,code==='111111'?'222222':'111111'));
 const {token,customer}=await finishLogin(challenge,code);assert.equal((await customerForToken(token)).id,customer.id);
 await assert.rejects(finishLogin(challenge,code));await revoke(token);assert.equal(await customerForToken(token),null);
 const {rows:[order]}=await pool.query("INSERT INTO orders(request_key,customer_name,phone,address,postal_code,subtotal_toman,shipping_toman,customer_id,payment_method) VALUES($1,'TEST','TEST','TEST','TEST',10000,500,$2,'bluepal') RETURNING id",[randomUUID(),customer.id]);
 let callback,calls=0;const create=async d=>{calls++;assert.equal(d.amount,10500);callback=d.callback;return {track:'TRK-'+randomUUID(),url:'https://bluepal.ir/pay/TEST'}};
 await assert.rejects(beginPayment(randomUUID(),order.id,create));assert.equal(calls,0);
 assert.equal(await beginPayment(customer.id,order.id,create),'https://bluepal.ir/pay/TEST');assert.equal(await beginPayment(customer.id,order.id,create),'https://bluepal.ir/pay/TEST');assert.equal(calls,1);
 const id=await callbackOrder(new URL(callback).searchParams.get('token'));assert.equal(id,order.id);
 assert.equal(await reconcilePayment(id,async()=>false),false);assert.equal((await pool.query('SELECT payment_status FROM orders WHERE id=$1',[id])).rows[0].payment_status,'unpaid');
 await pool.query("UPDATE payment_attempts SET last_checked_at=now()-interval '11 seconds' WHERE order_id=$1",[id]);
 assert.equal(await reconcilePayment(id,async(_track,amount)=>amount===10500),true);
 assert.equal(await reconcilePayment(id,async()=>{throw Error('must not reverify')}),true);
 assert.equal((await pool.query('SELECT payment_status FROM orders WHERE id=$1',[id])).rows[0].payment_status,'paid');
 console.log('PASS OTP consumption, session revoke, payment owner, duplicate request, failed verification, verified payment, replay');
}finally{await pool.end()}
