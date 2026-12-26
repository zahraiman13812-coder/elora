import Store from '../../components/Store.jsx';
export const metadata={title:'فروشگاه | ELORA'};
export default async function Page({searchParams}){const p=await searchParams;return <Store view="shop" initialCategory={typeof p.category==='string'?p.category:'همه'} initialQuery={typeof p.q==='string'?p.q:''}/>}
