import {currentCustomer} from '../../../../lib/session.js';
import {adminEmail} from '../../../../lib/auth.js';
import {loginReady} from '../../../../lib/providers.js';
import {json,error} from '../../../../lib/security.js';
export async function GET(){try{const c=await currentCustomer();return json({enabled:loginReady(),adminEmailOnly:!!process.env.ADMIN_EMAIL,customer:c?{email:c.email,admin:adminEmail(c.email)}:null})}catch(e){return error(e)}}
