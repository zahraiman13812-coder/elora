const value=key=>process.env[key]?.trim()||'';
export const sender=()=>value('RESEND_FROM')||'onboarding@resend.dev';
export const sandbox=()=>/@resend\.dev>?$/i.test(sender());
export function missing(){
  const fields=[];
  if(!value('DATABASE_URL'))fields.push('DATABASE_URL');
  if(!value('RESEND_API_KEY'))fields.push('RESEND_API_KEY');
  if(value('SESSION_SECRET').length<32||value('SESSION_SECRET').startsWith('replace_'))fields.push('SESSION_SECRET');
  return fields;
}
function failure(category,message,status=503){
  return Object.assign(Error(category),{publicMessage:message,status});
}
export function checkRecipient(email){
  const allowed=value('RESEND_TEST_EMAIL').toLowerCase();
  if(sandbox()&&allowed&&email.toLowerCase()!==allowed)
    throw failure('TEST_RECIPIENT','ورود آزمایشی فقط برای ایمیل حساب Resend فعال است. برای ورود عمومی باید دامنه فرستنده تأیید شود.');
}
export async function sendCode(email,code,fetcher=fetch){
  checkRecipient(email);
  const from=sender();
  const response=await fetcher('https://api.resend.com/emails',{
    method:'POST',headers:{Authorization:'Bearer '+value('RESEND_API_KEY'),'Content-Type':'application/json'},
    body:JSON.stringify({from,to:[email],subject:'کد ورود الورا | ELORA',
      text:'کد ورود شما به الورا: '+code+'\nاعتبار کد ۱۰ دقیقه است. این کد را با کسی به اشتراک نگذارید.',
      html:'<div dir="rtl" style="padding:30px;text-align:center;background:#faf1e3;color:#4b3324"><h1>ELORA</h1><p>کد یک‌بارمصرف ورود</p><strong dir="ltr" style="letter-spacing:7px;font:32px monospace">'+code+'</strong><p>این کد ۱۰ دقیقه اعتبار دارد. آن را در اختیار دیگران قرار ندهید.</p></div>'}),
    signal:AbortSignal.timeout(12000),redirect:'error',cache:'no-store'
  });
  const result=await response.json().catch(()=>({}));
  if(response.ok&&typeof result?.id==='string'&&result.id){
    console.info('ELORA OTP accepted',result.id);
    return;
  }
  const status=response.status;
  const name=String(result?.name||'').replace(/[^a-z_]/g,'').slice(0,48);
  console.error('ELORA OTP rejected',status,name);
  if(status===429)throw failure('RATE_LIMIT','محدودیت ارسال ایمیل فعال است. کمی بعد دوباره امتحان کنید.',429);
  if(status===401||name.includes('api_key'))throw failure('KEY','اعتبار سرویس ایمیل تأیید نشد. به پشتیبانی اطلاع دهید.');
  if(status===403&&sandbox())throw failure('TEST_SENDER','ارسال آزمایشی فقط به ایمیل مالک حساب Resend امکان دارد. برای ورود عمومی دامنه فرستنده را تأیید کنید.');
  if([400,403,422].includes(status))throw failure('FROM','ارسال مجاز نشد. پشتیبانی باید فرستنده و دامنه ایمیل را بررسی کند.');
  throw failure('DELIVERY','سرویس ارسال ایمیل در دسترس نیست. کمی بعد دوباره امتحان کنید.');
}
