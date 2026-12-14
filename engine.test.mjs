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
import {workout,fingerprint,canHang} from './engine.mjs'
const trained={...p,hang:true,level:'Regular',ready:true,board:'Kilter Board',angle:30,
 fingers:{edge:20,grip:'Open hand',seconds:10,reserve:2,reps:5,support:'Measured assistance',mass:70,delta:-10,repeatSetup:'feet supported'}}
trained.tests=tests(trained).map(t=>({...t,score:4}))
test('finger metrics separate loading, capacity and form',()=>{
 assert.match(fingerprint(trained.fingers),/60.0 kg \(86%/)
 assert.equal(focus(trained),4)
 assert.equal(focus({...trained,goal:'Rope climbing'}),5)
 for(let reps of [0,2,3,4,5,6]){
  const plan={...trained,fingers:{...trained.fingers,reps}}
  const first=generate(plan)[0]
  assert.equal(first.name,reps>=3&&reps<5?'Hangboard repeaters':'Short hangs + control')
  if(reps===4)assert.match(first.blocks.join(' '),/3 repeats/)
 }
 for(let plan of [{...trained,level:'New'},{...trained,ready:false},{...trained,hang:false},{...trained,fingers:{...trained.fingers,reserve:1}}]){
  assert.ok(!canHang(plan))
  assert.ok(generate(plan).every(s=>s.type!=='hang'))
 }
})
test('equipment matrix, deload, recovery and mixed sessions',()=>{
 for(const goal of ['Rope climbing','Bouldering'])for(let bits=0;bits<16;bits++)for(let days=1;days<=5;days++){
  const plan={...trained,goal,days,hang:!!(bits&1),board:bits&2?'MoonBoard':null,boulder:!!(bits&4),rope:!!(bits&8)}
  plan.tests=tests(plan).map(t=>({...t,score:3}))
  const items=generate(plan)
  for(const s of items){
   assert.equal(conflicts(items,s).length,0)
   if(s.type==='board')assert.ok(plan.board)
   if(s.type==='hang')assert.ok(plan.hang&&Number(s.id.split('-')[0])%4!==3)
   if(s.type==='technique')assert.match(s.blocks.join(' '),/moves at easy effort/)
  }
  if(plan.board)assert.ok(items.some(s=>s.type==='board'))
  if(plan.hang)assert.ok(items.some(s=>s.type==='hang'))
  assert.ok(workout(plan,'hang',1,true).type!=='hang')
 }
})
