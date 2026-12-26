import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkoutSchema,productSchema} from '../lib/validation.js';
const id='c423b9af-c6a1-4c50-87e0-bd5325101957';
const order={key:id,name:'Test',phone:'۰۹۱۲۳۴۵۶۷۸۹',postal:'۱۲۳۴۵۶۷۸۹۰',address:'test address',items:[{id,quantity:1,expectedPrice:500}]};
test('Persian numerals normalize',()=>{const p=checkoutSchema.parse(order);assert.equal(p.phone,'09123456789');assert.equal(p.postal,'1234567890')});
test('Reject duplicate variants, invalid quantities and prices',()=>{assert.equal(checkoutSchema.safeParse({...order,items:[...order.items,...order.items]}).success,false);assert.equal(checkoutSchema.safeParse({...order,items:[{id,quantity:0,expectedPrice:500}]}).success,false)});
test('Reject active product without variants or invalid prices',()=>{const p={slug:'test',name:'test',category:'test',description:'',image:'/assets/coat.webp',active:true,variants:[]};assert.equal(productSchema.safeParse(p).success,false);assert.equal(productSchema.safeParse({...p,variants:[{size:'S',color:'cream',sku:'test',price_toman:0,stock:1,active:true}]}).success,false)});
test('Optional 3D model URL accepts local GLB and rejects non-GLB or insecure URLs',()=>{const p={slug:'test',name:'test',category:'test',description:'',image:'/assets/coat.webp',active:false,variants:[]};assert.equal(productSchema.safeParse({...p,model_url:'/assets/coat.glb'}).success,true);assert.equal(productSchema.safeParse({...p,model_url:'http://example.test/coat.glb'}).success,false);assert.equal(productSchema.safeParse({...p,model_url:'/assets/coat.exe'}).success,false)});
