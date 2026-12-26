import pg from 'pg';
import { readFile } from 'node:fs/promises';
const url=process.env.DATABASE_URL;
if(!url) throw new Error('DATABASE_URL is required. Run node --env-file=.env scripts/migrate.mjs');
const pool=new pg.Pool({connectionString:url});
try {await pool.query(await readFile(new URL('../db/001_init.sql',import.meta.url),'utf8'));console.log('Schema applied');} finally {await pool.end()}
