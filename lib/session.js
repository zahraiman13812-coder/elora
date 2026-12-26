import {cookies} from 'next/headers';
import {customerForToken,sessionCookie,revoke} from './auth.js';
export async function currentCustomer(){return customerForToken((await cookies()).get(sessionCookie)?.value)}
export async function logoutCustomer(){const jar=await cookies();await revoke(jar.get(sessionCookie)?.value);jar.delete(sessionCookie);jar.delete('elora_admin')}
