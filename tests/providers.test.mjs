import {test} from 'node:test';
import assert from 'node:assert/strict';
import {safePaymentUrl,createPayment,verifyPayment,sendCode} from '../lib/providers.js';
const respond=(payload,status=200)=>new Response(JSON.stringify(payload),{status,headers:{'Content-Type':'application/json'}});
test('BluePal redirect is restricted to HTTPS provider payment route',()=>{
 assert.ok(safePaymentUrl('https://bluepal.ir/pay/TRK-1'));
 for(const value of ['https://bluepal.ir.evil.test/pay/1','http://bluepal.ir/pay/1','https://bluepal.ir@evil.test/pay/1','https://bluepal.ir/admin','https://www.bluepal.ir:8080/pay/1'])assert.equal(safePaymentUrl(value),null)
});
test('payment creation sends authoritative integer toman and rejects malformed response',async()=>{
 process.env.BLUEPAL_API_KEY='test';process.env.BLUEPAL_MERCHANT_ID='merchant-test';
 const input={amount:12345,callback:'https://example.test/api/payments/callback?token=test',orderId:'test-order'};
 const result=await createPayment(input,async(url,o)=>{assert.match(url,/\/api\/v1\/payments\/request$/);assert.equal(o.method,'POST');assert.equal(o.headers.Authorization,'Bearer test');assert.equal(JSON.parse(o.body).amount,12345);assert.equal(JSON.parse(o.body).merchant_id,'merchant-test');return respond({result:100,track_id:'TRK-1',payment_url:'https://bluepal.ir/pay/TRK-1'})});
 assert.equal(result.track,'TRK-1');
 await assert.rejects(createPayment(input,async()=>respond({result:100,track_id:'TRK-1',payment_url:'https://evil.test/pay/1'})));
 await assert.rejects(createPayment(input,async()=>respond({},503)));
});
test('verification fails closed for wrong or missing amount, wrong status and merchant',async()=>{
 const check=p=>verifyPayment('TRK-1',12345,async(url,o)=>{assert.equal(o.method,'GET');assert.match(url,/\/verify\/TRK-1$/);return respond(p)});
 assert.equal(await check({result:100,status:'success',amount:12345}),true);
 for(const p of [{result:100,status:'success'},{result:100,status:'success',amount:123450},{result:100,status:'failed',amount:12345},{result:100,status:'success',amount:12345,merchant_id:'wrong'},{result:100,status:'success',amount:12345,track_id:'different'}])assert.equal(await check(p),false);
});
test('Resend sends OTP via server API and rejects unsuccessful responses',async()=>{
 process.env.RESEND_API_KEY='test';process.env.RESEND_FROM='ELORA <test@example.test>';
 await sendCode('customer@example.test','123456',async(url,o)=>{assert.equal(url,'https://api.resend.com/emails');assert.equal(o.headers.Authorization,'Bearer test');const d=JSON.parse(o.body);assert.deepEqual(d.to,['customer@example.test']);assert.match(d.text,/123456/);return respond({id:'test-id'})});
 await assert.rejects(sendCode('customer@example.test','123456',async()=>respond({},429)));
});
