import test from 'node:test';
import assert from 'node:assert/strict';
import {review,find_alternative} from '../bin/review.mjs';
const rules = {date:{type:'date'},currency:{type:'string',equals:'KRW'},
  total:{type:'number',min:0},confidence:{type:'number',min:0.95,max:1}};
const result = {date:'2024-02-29',currency:'KRW',total:0,confidence:0.95};
test('boundary and leap day',()=>assert.equal(review({result,rules}).next,'confirm_accuracy'));
for(const change of [{date:'2026-02-29'},{currency:'USD'},{total:'5'},{total:-1},
  {confidence:0.94},{confidence:1.01}])
  test(JSON.stringify(change),()=>assert.equal(review({rules,result:{...result,...change}}).verdict,'fail'));
test('no inherited values',()=>assert.equal(review({rules,result:Object.create(result)}).issues.length,4));
test('invalid policy',()=> {
  for(const policy of [{},{total:{type:'number',miin:1}},{total:{type:'number',min:2,max:1}}])
    assert.throws(()=>review({result,rules:policy}));
});
test('skip attempted, unknown, negative and expensive, redact raw result',()=>{
  const candidates=[0,null,-1,0.03,0.02,0.01].map((price_usd,i)=>({price_usd,service_id:String(i)}));
  const r=review({rules,result:{secret:'PRIVATE'},retry:{candidates,attempted:['0'],remaining_usd:0.02}});
  assert.equal(r.candidate.service_id,'4');
  assert.equal(r.next,'precheck_payment');
  assert.ok(!JSON.stringify(r).includes('PRIVATE'));
  assert.equal(find_alternative(candidates,['0'],0),null);
  assert.throws(()=>find_alternative(candidates,['0'],-1));
});