import {test} from 'node:test';
import assert from 'node:assert/strict';
import {findFits,measurementValue} from '../lib/sizing.js';
import {productSchema} from '../lib/validation.js';
import {categoryList} from '../lib/categories.js';
// All measurements and variants in this file are fabricated test fixtures, not a store size chart.
const variants=[{id:'one',size:'S',stock:1,color:'test'},{id:'two',size:'M',stock:0,color:'test'}];
const chart=[{size:'S',bust:[80,90],waist:[60,70]},{size:'M',bust:[90,100],waist:[70,80]}];
test('Persian measurement input and invalid cases',()=>{assert.equal(measurementValue('۸۵٫۵'),85.5);for(const v of ['','-1','1e2','301','hello'])assert.equal(measurementValue(v),null)});
test('recommendation uses all registered dimensions and never selects sold-out variants',()=>{assert.equal(findFits(chart,{bust:'85'},variants).state,'incomplete');assert.equal(findFits(chart,{bust:'85',waist:'75'},variants).state,'none');assert.equal(findFits(chart,{bust:'۸۵',waist:'۶۵'},variants).matches[0].variants[0].id,'one');assert.deepEqual(findFits(chart,{bust:'95',waist:'75'},variants).matches[0].variants,[]);assert.equal(findFits(chart,{bust:'90',waist:'70'},variants).matches.length,2)});
test('missing size chart never fabricates a fit',()=>assert.equal(findFits([],{bust:'85',waist:'65'},variants).state,'incomplete'));
test('chart validation rejects unknown or duplicate sizes, missing dimensions and reversed ranges',()=>{const p={slug:'test',name:'test',category:'test',description:'',image:'/assets/coat.webp',active:true,variants:variants.map(v=>({size:v.size,stock:v.stock,color:v.color,active:true,sku:v.id,price_toman:100}))};assert.equal(productSchema.safeParse({...p,size_chart:chart}).success,true);for(const rows of [[{size:'XS',bust:[80,90]}],[{size:'S',bust:[90,80]}],[{size:'S',bust:[80,90]},{size:'M',waist:[70,80]}],[chart[0],chart[0]]])assert.equal(productSchema.safeParse({...p,size_chart:rows}).success,false)});
test('default taxonomy preserves custom categories without duplicates',()=>{const categories=categoryList([{category:'شومیز'},{category:'گروه سفارشی'}]);assert.equal(categories.filter(c=>c==='شومیز').length,1);assert.ok(categories.includes('گروه سفارشی'));assert.ok(categories.includes('دامن'))});
