const {chromium}=require('playwright')
const http=require('node:http'), fs=require('node:fs'), assert=require('node:assert')
const server=http.createServer((req,res)=>{
 let file=req.url.slice(1)||'index.html'
 if(!/^[a-z0-9.-]+$/.test(file)||!fs.existsSync(file))return res.writeHead(404).end()
 res.setHeader('content-type',({'mjs':'text/javascript',js:'text/javascript',svg:'image/svg+xml',css:'text/css',html:'text/html',png:'image/png'})[file.split('.').pop()]||'application/json')
 res.end(fs.readFileSync(file))
})
server.listen(0,'127.0.0.1',async()=>{
let browser
try{
browser=await chromium.launch({channel:'msedge',headless:true})
for(let width of [1366,390]){
let p=await browser.newPage({viewport:{width,height:900}})
p.setDefaultTimeout(4000)
p.on('pageerror',console.error)
await p.goto(process.env.CRUX_LIVE?'https://geogelmetti.github.io/Climb-training/':'http://127.0.0.1:'+server.address().port+'/')
const click=s=>p.locator(s).first().click(),act=s=>click('[data-act="'+s+'"]'),fill=(s,v)=>p.fill('[name='+s+']',v),submit=()=>click('dialog form .actions .primary')
await p.waitForSelector('.banner')
assert.equal(width,await p.evaluate(()=>document.body.scrollWidth))
await p.screenshot({path:'crux'+width+'.png'})
if(width===1366){
 // Recreate the previous four-task format with a custom note and an upcoming session.
 await p.evaluate(()=>{
 const p={goal:'Bouldering',level:'Regular',boulder:true,grade:'V3',months:1,start:'2027-01-04',days:3,extras:1,
 tests:['Footwork','Body tension','Sequence reading','Endurance'].map(name=>({name,text:'Personal check',score:4}))}
 const old={name:'Past workout',day:'2026-12-01',type:'technique',notes:'Saved note',id:'legacy',minutes:50,rest:1,venue:'Wall',blocks:['Warm up'],done:true}
 localStorage.setItem('crux.planner.1',JSON.stringify({p,items:[old,{...old,id:'future',day:'2027-01-04',done:false}]}))
 })
 await p.reload();await act('Logbook');assert.match(await p.innerText('main'),/Saved note/)
 await act('Plan');assert.match(await p.innerText('main'),/Personal check/)
}
if(width===390){
 await click('.banner .white')
 assert.match(await p.innerText('dialog'),/Automatic/)
 await act('mod:automatic')
}else await act('setup')
await p.selectOption('[name=goal]','Rope climbing')
await fill('grade','6a')
if(width===1366)await click('[name=boulder]')
await click('[name=rope]')
if(width===390){
 await click('[name=hang]')
 await click('[name=ready]')
 await p.selectOption('[name=board]','MoonBoard')
 await fill('angle','40')
 await submit()
 await p.selectOption('[name=support]','Measured assistance')
 await fill('mass','70');await fill('offset','10');await fill('seconds','10');await fill('reserve','3')
 await act('pause');await p.reload();await act('resume')
 assert.match(await p.innerText('#loadResult'),/60.0 kg/)
 await fill('reps','4');await fill('repeatSetup','feet on floor')
 assert.ok(await p.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth))
}else await submit()
for(let i=0;i<(width===390?2:4);i++)await fill('score'+i,String(4-i))
await submit();await fill('start','2027-01-04');await submit()
if(width===390){
 assert.match(await p.innerText('dialog'),/Hangboard repeaters/)
 assert.match(await p.innerText('dialog'),/Board circuits/)
}
await submit()
if(width===1366){await act('Logbook');assert.match(await p.innerText('main'),/Saved note/);await act('Calendar')}
await click('.event');await act('edit');await fill('name','Test climb');await fill('day','2027-01-05');await submit()
await act('add');await act('extra:technique');await submit()
await p.locator('.event').getByText('Test climb',{exact:true}).first().click()
await click('[name=done]');await submit();await act('Logbook')
console.log(await p.innerText('main'))
await p.evaluate(()=>navigator.serviceWorker.ready)
await p.context().setOffline(true);await p.reload();await act('Logbook');await p.waitForSelector('.event')
console.log(width,'offline ok')
const mod=a=>act('mod:'+a)
await mod('newPlan');await mod('customPlan');await fill('title','Winter cycle');await fill('start','2027-01-04');await submit()
await act('day:2027-01-04');await mod('build');await fill('title','Strength A')
for(const [i,name,unit,value] of [[0,'Jog','Time','120'],[1,'Pull','Weight','20'],[1,'Route','French grade','6a']]){
 await mod('exercise:'+i)
 const k=i+'_'+(name==='Route'?1:0)
 await fill('exercise'+k,name)
 if(name==='Pull'){
  await fill('sets'+k,'4');await fill('reps'+k,'8');await fill('repRest'+k,'3')
 }
 if(unit!=='Weight')await p.selectOption('[name=unit'+k+']',unit)
 if(name==='Route')await p.selectOption('[name=value'+k+']',value)
 else await fill('value'+k,value)
}
assert.ok(await p.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth))
await submit()
await click('.event');await mod('repeat');await fill('percent','50')
const preview=()=>p.innerText('#repeatPreview')
assert.match(await preview(),/4 × 8 reps · 30 kg/)
await p.selectOption('[name=progression]','Volume')
assert.match(await preview(),/4 × 12 reps · 20 kg/)
assert.match(await preview(),/1 × 1 rep · 120 s/)
await p.selectOption('[name=dimension]','Sets')
assert.match(await preview(),/6 × 8 reps · 20 kg/)
await p.selectOption('[name=progression]','Intensity')
await fill('percent','3')
assert.match(await p.innerText('#repeatPreview'),/20.6 kg/)
assert.match(await p.innerText('#repeatPreview'),/6a\+/)
if(width===390){
 await fill('percent','50')
 await p.selectOption('[name=progression]','Volume')
 await p.selectOption('[name=dimension]','Reps per set')
}
await submit()
await click('[data-day="2027-01-11"] .event')
assert.match(await p.innerText('dialog'),width===390?/4 × 12 reps · 20 kg/:/4 × 8 reps · 20.6 kg/)
await act('close')
await click('.event');await mod('copy');await act('day:2027-01-04');await mod('paste')
await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:'crux-custom'+width+'.png'})
await p.evaluate(()=>{
 const signal=new EventTarget()
 const device=new EventTarget()
 const service={getCharacteristic:async()=>signal}
 device.gatt={connect:async()=>({getPrimaryService:async()=>service}),disconnect:()=>{}}
 signal.startNotifications=async()=>{
  for(const bpm of [125,140]){
   signal.value=new DataView(Uint8Array.from([0,bpm]).buffer)
   signal.dispatchEvent(new Event('characteristicvaluechanged'))
   await new Promise(resolve=>setTimeout(resolve,5100))
  }
 }
 Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async()=>device}})
})
await click('.event');await mod('run');await mod('connectHR')
await p.getByText('140 bpm',{exact:true}).waitFor({timeout:8000})
await fill('actualSets','2');await fill('actualReps','4');await fill('actual','100 seconds');await fill('percent','80');await fill('notes','Great');await submit()
await mod('pauseRun');await p.reload();await act('day:2027-01-04').catch(async()=>{await act('next');await act('day:2027-01-04')});await act('close')
await click('.event');await mod('run');await submit();await submit()
assert.match(await p.innerText('main'),/Great/);await click('.event');assert.match(await p.innerText('dialog'),/2 × 4 reps/)
const tcxPromise=p.waitForEvent('download')
await mod('tcx')
const tcxData=fs.readFileSync(await (await tcxPromise).path())
assert.match(tcxData.toString(),/<Value>140<\/Value>/)
await act('close')
await act('Library');await mod('tab:exercises');assert.match(await p.innerText('main'),/Jog/)
await act('Calendar');await mod('phase:1');await act('day:2027-02-01');await mod('buildTest');await fill('title','Test A')
await mod('which:sections:all');await mod('pick:sections:all:0');await submit()
await act('Library');await mod('tab:tests');assert.match(await p.innerText('main'),/Test A/)
await act('Calendar');await mod('duplicate');await fill('start','2028-03-01');await submit()
assert.match(await p.innerText('main'),/Winter cycle copy/)
await mod('plans');await mod('switch:1');await act('Library');assert.match(await p.innerText('main'),/Test A/)
await mod('plans');await mod('exportPlan:1')
const downloadPromise=p.waitForEvent('download')
await mod('downloadPlan')
const file=await downloadPromise
const bytes=fs.readFileSync(await file.path())
assert.ok(!bytes.toString().includes('Great')&&!bytes.toString().includes('pulse'))
await act('close');await mod('plans');await mod('importPlan')
await p.setInputFiles('#planInput',{name:'plan.json',mimeType:'application/json',buffer:bytes})
await fill('start','2027-05-10');await submit()
await click('.event');await click('dialog details summary')
const workout=p.waitForEvent('download')
await mod('watchFile')
assert.equal(fs.readFileSync(await (await workout).path()).toString('ascii',8,12),'.FIT')
await act('close');await mod('plans');await mod('restart:0');await submit()
await mod('plans');await mod('drop:0');await mod('removePlan:0');await act('close')
await act('Logbook');await mod('devices')
await p.setInputFiles('#recording',{name:'record.fit',mimeType:'application/octet-stream',buffer:Buffer.from('0e20e752410000002e464954099640000000000500010001028402028403048c0404860004ff0001000c00000000d8c1424100001200040204860804860b02841001020100d8c14280ee36002c0170db84','hex')})
await fill('day','2027-05-10');await submit()
assert.match(await p.innerText('main'),/112 bpm/)
await mod('devices');await p.selectOption('#provider','Suunto')
await p.setInputFiles('#recording',{name:'record.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from('<gpx><trk><trkseg><trkpt><time>2027-05-11T09:00:00Z</time></trkpt><trkpt><time>2027-05-11T09:15:00Z</time></trkpt></trkseg></trk></gpx>')})
await p.waitForSelector('#activity');await submit()
assert.match(await p.innerText('main'),/Suunto.*15 min/)
await mod('devices');await p.selectOption('#provider','Strava')
await p.setInputFiles('#recording',{name:'work.tcx',mimeType:'application/xml',buffer:tcxData})
await p.waitForSelector('#activity');assert.match(await p.innerText('#activity'),/133 bpm/)
console.log(width,'custom planner, imports, recreation, deletion and log ok');await p.context().close()
}
}finally{await browser?.close();server.close()}
})
