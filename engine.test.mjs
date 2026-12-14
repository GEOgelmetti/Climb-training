import test from 'node:test'
import assert from 'node:assert/strict'
import {generate,tests,end,focus,conflicts,add,gap} from './engine.mjs'

const p={goal:'Bouldering',start:'2026-12-14',grade:'V2',months:3,days:3,boulder:true}
p.tests=tests(p).map(t=>({...t,score:3}))
test('goal changes assessment and weighting',()=>{
 const rope={...p,goal:'Rope climbing'}
 assert.notDeepEqual(tests(p),tests(rope))
 assert.equal(focus(p),1)
 assert.equal(focus(rope),3)
 assert.equal(focus({...p,tests:p.tests.map((t,i)=>({...t,score:i?5:0}))}),0)
})
test('month boundaries and DST',()=>{
 assert.equal(end({...p,start:'2028-01-31',months:1}),'2028-02-29')
 assert.equal(gap('2027-03-27','2027-03-29'),2)
})
test('every supported schedule respects rest and equipment',()=>{
 for(let days=1;days<=5;days++)for(let wall of [true,false]){
 const plan={...p,days,boulder:wall,months:12},items=generate(plan)
 assert.equal(items.filter(s=>s.day<add(p.start,7)).length,days)
 assert.equal(new Set(items.map(s=>s.day)).size,items.length)
 for(const s of items){
 assert.ok(s.day<end(plan))
 assert.equal(conflicts(items,s).length,0)
 if(!wall)assert.equal(s.venue,'Off wall')
 assert.doesNotMatch(s.blocks.join(' '),/dumbbell|band rows|bar pulls/)
 }
 }
})
test('moving an effort flags both affected sessions',()=>{
 let [a,b]=generate(p)
 b.day=add(a.day,2)
 assert.deepEqual(conflicts([a,b],a),[b])
 assert.deepEqual(conflicts([a,b],b),[a])
})
