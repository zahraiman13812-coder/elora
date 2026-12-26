import Store from '../../../components/Store.jsx';
export const metadata={title:'جزئیات محصول | ELORA'};
export default async function Page({params}){const {slug}=await params;return <Store view="product" slug={slug}/>}
