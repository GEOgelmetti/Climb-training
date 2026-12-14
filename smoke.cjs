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
await p.goto('http://127.0.0.1:'+server.address().port+'/')
const click=s=>p.locator(s).first().click(),act=s=>click('[data-act="'+s+'"]'),fill=(s,v)=>p.fill('[name='+s+']',v),submit=()=>click('dialog form .primary')
await p.waitForSelector('.banner')
assert.equal(width,await p.evaluate(()=>document.body.scrollWidth))
await p.screenshot({path:'crux'+width+'.png'})
await act('setup')
await p.selectOption('[name=goal]','Rope climbing')
await fill('grade','6a')
await click('[name=rope]')
await submit()
for(let i=0;i<4;i++)await fill('score'+i,String(4-i))
await submit();await fill('start','2027-01-04');await submit();await submit()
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

