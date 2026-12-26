import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const port=4198, base='http://127.0.0.1:'+port;
const env={...process.env,DATABASE_URL:'',NEXT_TELEMETRY_DISABLED:'1'};
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-p',String(port),'-H','127.0.0.1'],{env,stdio:['ignore','pipe','pipe']});
try {
 let ready=false;
 for(let i=0;i<60;i++){try{const r=await fetch(base);if(r.ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,250))}
 assert(ready,'server ready');
 const checks=[['/','استایلِ تو'],['/shop','فروشگاه الورا'],['/shop?category='+encodeURIComponent('شومیز'),'فروشگاه الورا'],['/product/sample-blazer','در حال دریافت محصول'],['/showroom','بوتیک سه‌بعدی'],['/cart','سبد خرید'],['/checkout','تکمیل سفارش'],['/favorites','علاقه‌مندی‌ها'],['/about','زیبایی فراتر از زمان'],['/contact','ارتباط با الورا'],['/admin','مدیریت الورا'],['/login','ورود به الورا'],['/account','حساب کاربری من'],['/payment/result','نتیجه پرداخت']];
 for(const [path,needle] of checks){const r=await fetch(base+path);assert.equal(r.status,200,path);assert((await r.text()).includes(needle),path);console.log('PASS',path)}
 const a=await fetch(base+'/api/catalog');assert.equal(a.status,200);const data=await a.json();assert.equal(data.demo,true);assert(data.products.every(p=>p.sample&&p.variants.length===0));console.log('PASS catalog demo (no price or inventory)');
 const origin={'Origin':base,'Content-Type':'application/json'};
 const unauthorized=await fetch(base+'/api/payments/start',{method:'POST',headers:origin,body:JSON.stringify({id:'invalid'})});assert.equal(unauthorized.status,401);
 const account=await fetch(base+'/api/account/orders');assert.equal(account.status,401);
 const csrf=await fetch(base+'/api/auth/request',{method:'POST',headers:{...origin,Origin:'https://other.example'},body:JSON.stringify({email:'test@example.test'})});assert.equal(csrf.status,403);
 console.log('PASS payment ownership, account access and login origin checks');
 for(const asset of ['showroom.webp','hero-wide.webp','blazer.webp']){const r=await fetch(base+'/assets/'+asset);assert.equal(r.status,200);assert((await r.arrayBuffer()).byteLength>1000);console.log('PASS asset',asset)}
}finally{server.kill()}
