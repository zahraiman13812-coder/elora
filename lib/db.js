import pg from 'pg';
const {Pool}=pg;
export function getPool(){
 if(!process.env.DATABASE_URL) throw new Error('DATABASE_NOT_CONFIGURED');
 if(!globalThis.eloraPool)globalThis.eloraPool=new Pool({connectionString:process.env.DATABASE_URL,max:10,connectionTimeoutMillis:5000,idleTimeoutMillis:30000});
 return globalThis.eloraPool;
}
export async function tx(fn){const c=await getPool().connect();try{await c.query('BEGIN');const value=await fn(c);await c.query('COMMIT');return value}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}
