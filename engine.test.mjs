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

import {periods,phaseAt,repeatSeries} from './engine.mjs'
test('blocks cover leap day and roll into the next month without overlap',()=>{
 const plan={start:'2028-02-26',phases:[{name:'Volume',days:4},{name:'Peak',days:10}]}
 assert.equal(periods(plan)[0].finish,'2028-02-29')
 assert.equal(phaseAt(plan,'2028-03-01').name,'Peak')
 assert.equal(phaseAt(plan,'2028-03-11'),undefined)
})
const sampleSet={day:'2027-03-21',sections:[
 {name:'Prep',exercises:[{unit:'Time',value:90}]},
 {name:'Main',exercises:[{unit:'Weight',value:20,recovery:120},{unit:'French grade',value:'6a'}]}
]}
test('weekly progression compounds only selected sections across DST',()=>{
 const result=repeatSeries(sampleSet,'2027-04-04',7,3,[1])
 assert.deepEqual(result.map(s=>s.day),['2027-03-28','2027-04-04'])
 assert.deepEqual(result[1].sections[1].exercises,[{unit:'Weight',value:21.22,recovery:120},{unit:'French grade',value:'6a+'}])
 assert.equal(result[1].sections[0].exercises[0].value,90)
 assert.equal(sampleSet.sections[1].exercises[0].value,20)
})
test('every three days with a reduction, optional grade steps and range limits',()=>{
 const copies=repeatSeries(sampleSet,'2027-03-28',3,-10,[0,1],10)
 assert.equal(copies.length,2)
 assert.equal(copies[1].sections[0].exercises[0].value,72.9)
 assert.equal(copies[0].sections[1].exercises[1].value,'5c+')
 assert.throws(()=>repeatSeries(sampleSet,'2027-03-28',0,10,[0]))
 assert.throws(()=>repeatSeries(sampleSet,'2027-03-22',7,0,[]))
})

test('50% targets only selected sets, reps or load',()=>{
 const exercise={sets:4,reps:8,unit:'Weight',value:20,recovery:90,repRest:3}
 const original={day:'2027-01-01',sections:['Prep','Work','Cool'].map(name=>({name,exercises:[{...exercise}]}))}
 for(const [metric,expected] of [['sets',6],['reps',12],['intensity',30]]){
  const [next]=repeatSeries(original,'2027-01-08',7,50,[1],5,metric)
  assert.deepEqual(next.sections[0],original.sections[0])
  assert.deepEqual(next.sections[2],original.sections[2])
  assert.deepEqual(next.sections[1].exercises[0],{...exercise,[metric==='intensity'?'value':metric]:expected})
 }
})
test('volume rounds from baseline, preserves rest, and never drops below one',()=>{
 const s={day:'2027-01-01',sections:[{exercises:[{unit:'',sets:2,reps:3,repRest:10}]}]}
 const counts=change=>repeatSeries(s,'2027-01-04',1,change,[0],5,'reps').map(t=>t.sections[0].exercises[0].reps)
 assert.deepEqual(counts(50),[5,7,10])
 assert.deepEqual(counts(-50),[2,1,1])
})

import {sharePlan,readPlan,restorePlan,readActivityFit,watchWorkout} from './engine.mjs'
test('shared plans keep prescription and discard personal data',()=>{
 const p={start:'2027-01-05',phases:[{name:'Volume',days:7}],length:7,title:'Cycle',fingers:{mass:70,note:'secret'}}
 const item={day:p.start,name:'A',kind:'Test',minutes:60,rest:1,venue:'Gym',sections:sampleSet.sections,done:true,notes:'secret',recording:{provider:'secret'},results:[{comment:'secret'}]}
 const normalized=structuredClone(item)
 for(const b of normalized.sections)for(const e of b.exercises)Object.assign(e,{name:'Exercise',description:'Hold',sets:2,reps:5})
 const file=sharePlan({p,items:[normalized]})
 assert.ok(!JSON.stringify(file).includes('secret'))
 const fresh=restorePlan(file,'2027-03-01','New')
 assert.equal(fresh.items[0].day,'2027-03-01')
 assert.equal(fresh.items[0].kind,'Test')
 assert.equal(fresh.items[0].sections[1].exercises[0].sets,2)
 assert.equal(fresh.items[0].done,false)
 assert.throws(()=>readPlan({...file,version:2}))
 assert.throws(()=>readPlan({...file,sessions:[{...file.sessions[0],offset:7}]}))
 assert.throws(()=>readPlan({...file,start:'2027-02-31'}))
})
test('Garmin SDK recording summary, corruption and workout rejection',()=>{
 const bytes=Buffer.from('0e20e752410000002e464954099640000000000500010001028402028403048c0404860004ff0001000c00000000d8c1424100001200040204860804860b02841001020100d8c14280ee36002c0170db84','hex')
 const summary=readActivityFit(bytes)
 assert.equal(summary.seconds,3600)
 assert.equal(summary.bpm,112)
 assert.equal(summary.calories,300)
 bytes[37]^=2
 assert.throws(()=>readActivityFit(bytes))
 const workout=watchWorkout({name:'Power',sections:sampleSet.sections})
 assert.throws(()=>readActivityFit(workout))
})
