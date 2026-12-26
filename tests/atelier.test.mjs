import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {samples} from '../lib/samples.js';
import {sendCode,missing} from '../lib/mail.js';
import {ensureLoginTables} from '../lib/loginSchema.js';
import {startLogin} from '../lib/auth.js';
test('All eight display items have local photos and no inventory',()=>{
 assert.equal(new Set(samples.map(p=>p.slug)).size,8);
 for(const p of samples)assert.ok(p.sample&&!p.variants.length&&existsSync('public'+p.image));
});
test('Test sender does not redirect OTP to another user',async()=>{
 Object.assign(process.env,{RESEND_FROM:'',RESEND_TEST_EMAIL:'owner@example.test',RESEND_API_KEY:' test '});
 await assert.rejects(sendCode('other@example.test','654321',()=>assert.fail()),/TEST_RECIPIENT/);
 await sendCode('owner@example.test','654321',async(_,opts)=>{
   const data=JSON.parse(opts.body);
   assert.equal(data.from,'onboarding@resend.dev');
   assert.equal(opts.headers.Authorization,'Bearer test');
   assert.deepEqual(data.to,['owner@example.test']);
   return Response.json({id:'simulated'})
 });
});
test('Diagnoses sender and API failures without revealing provider detail',async()=>{
 Object.assign(process.env,{RESEND_FROM:'',RESEND_TEST_EMAIL:''});
 for (const [status,message] of [[403,'TEST_SENDER'],[401,'KEY'],[429,'RATE_LIMIT']]){
  await assert.rejects(sendCode('owner@example.test','123456',async()=>Response.json({message:'private'},{status})),
    e=>e.message===message&&!e.publicMessage.includes('private'));
 }
});
test('Login only bootstraps missing auth tables',async()=>{
 for(const ready of [true,false]){
  const logs=[];
  await ensureLoginTables({query:async sql=>{logs.push(sql);return {rows:[{ready}]}}});
  assert.equal(logs.length,ready?1:3);
  assert.doesNotMatch(logs.join(' '),/DROP|ALTER|orders/);
 }
});
test('OTP request reserves a hashed challenge and submits a six-digit code',async()=>{
 Object.assign(process.env,{DATABASE_URL:'fake',SESSION_SECRET:'x'.repeat(32),RESEND_API_KEY:'test',RESEND_FROM:'mail@example.test'});
 assert.deepEqual(missing(),[]);
 let values;
 globalThis.eloraPool={connect:async()=>({release(){},async query(sql,v){
  if(sql.includes('INSERT INTO email_challenges'))values=v;
  return {rows:[{ready:true,personal:0,global:0,recent:0}]}
 }})};
 try{
  const challenge=await startLogin('customer@example.test',async(email,code)=>{
   assert.equal(email,values[1]);assert.match(code,/^\d{6}$/);assert.equal(values[2].length,64)
  });
  assert.equal(challenge,values[0])
 }finally{delete globalThis.eloraPool}
});
