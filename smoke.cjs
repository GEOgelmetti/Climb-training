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
const click=s=>p.locator(s).first().click(),act=s=>click('[data-act="'+s+'"]'),fill=(s,v)=>p.fill('[name='+s+']',v),submit=()=>click('dialog form .primary')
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
await act('setup')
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
console.log(width,'offline ok');await p.context().close()
}
}finally{await browser?.close();server.close()}
})
