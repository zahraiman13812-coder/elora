import Store from '../../components/Store.jsx';
export const metadata={title:'ورود به حساب | ELORA'};
export default async function Page({searchParams}){const p=await searchParams;return <Store view="login" loginNext={p.next==='checkout'?'/checkout':p.next==='admin'?'/admin':'/account'}/>}
