export const samples=[
 ...[
 ['dress','پیراهن کمربنددار شیری','پیراهن و سارافون'],
 ['skirt','دامن پلیسه شکلاتی','دامن'],
 ['cardigan','کاردیگان شتری','ژاکت و کاردیگان']
 ].map(([slug,name,category],i)=>({id:'sample-'+slug,slug:'sample-'+slug,name,category,
 description:'تصویر مفهومی برای نمایش کالکشن الورا',image:'/assets/edit-'+i+'.webp',variants:[],sample:true})),
{ id:'sample-blazer',slug:'sample-blazer',name:'کت کلاسیک بژ',category:'کت و مانتو',description:'نمونه تصویری استایل کلاسیک',image:'/assets/blazer.webp',variants:[],sample:true},
{ id:'sample-blouse',slug:'sample-blouse',name:'شومیز ساتن شیری',category:'شومیز',description:'نمونه تصویری شومیز روشن',image:'/assets/blouse.webp',variants:[],sample:true},
{ id:'sample-trousers',slug:'sample-trousers',name:'شلوار قهوه‌ای',category:'شلوار',description:'نمونه تصویری شلوار راسته',image:'/assets/trousers.webp',variants:[],sample:true},
{ id:'sample-coat',slug:'sample-coat',name:'مانتو بلند شتری',category:'کت و مانتو',description:'نمونه تصویری مانتو بلند',image:'/assets/coat.webp',variants:[],sample:true},
{ id:'sample-knit',slug:'sample-knit',name:'بافت مینیمال نخودی',category:'بافت',description:'نمونه تصویری بافت زنانه',image:'/assets/knit.webp',variants:[],sample:true}
];
