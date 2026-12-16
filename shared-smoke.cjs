const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
require('./backend/assets.cjs')
async function run(){
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:390,height:850}})
  page.setDefaultTimeout(5000)
  const origin='https://crux.example.workers.dev'
  let account=null
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.route('**/*',async route=>{
   const request=route.request()
   const url=new URL(request.url())
   if(url.origin!==origin)return route.abort()
   if(url.pathname==='/api/connect'){
    account={profile:'one',athlete:'100'}
    return route.fulfill({status:303,headers:{location:'/#sync'}})
   }
   if(url.pathname.startsWith('/api/')){
    if(!account)return route.fulfill({status:401,json:{}})
    if(url.pathname==='/api/session')return route.fulfill({json:account})
    assert.equal(request.headers()['x-crux-profile'],account.profile)
    if(url.pathname==='/api/logout'||url.pathname==='/api/disconnect'){
     account=null
     return route.fulfill({json:{revoked:true}})
    }
    const items=[{id:'Strava-'+account.athlete,sport:'RockClimbing',start:new Date().toISOString(),seconds:2400,bpm:145}]
    return route.fulfill({json:{providers:{Strava:{ready:true,connected:true,items,updated:Date.now()}}}})
   }
   const file=url.pathname==='/'?'index.html':url.pathname.slice(1)
   if(!/^[a-z0-9.-]+$/.test(file)||!fs.existsSync('.crux-public/'+file))return route.fulfill({status:404})
   return route.fulfill({path:'.crux-public/'+file,contentType:file.endsWith('mjs')?'text/javascript':undefined})
  })
  await page.goto(origin)
  await page.getByText('Connect with Strava').click()
  await page.getByText('RockClimbing').waitFor()
  assert.equal(await page.locator('[name=code]').count(),0)
  await page.getByText('Choose session').click()
  await page.fill('input[name=name]','Only for account one')
  await page.click('#activity .actions .primary')
  await page.getByText('Only for account one').first().waitFor()
  assert.doesNotMatch(await page.evaluate(()=>localStorage.getItem('crux.one.crux.planner.1')),/"bpm":145/)
  await page.locator('[data-act="mod:logout"]').first().click()
  await page.getByText('Connect with Strava').waitFor()
  account={profile:'two',athlete:'200'}
  await page.reload()
  await page.click('[data-act=Logbook]')
  assert.doesNotMatch(await page.innerText('main'),/Only for account one/)
  await page.click('[data-act="mod:cloud"]')
  await page.click('[data-act="mod:disconnectShared"]')
  await page.click('[data-act="mod:deleteShared"]')
  await page.getByText('Connect with Strava').waitFor()
  assert.deepEqual(errors,[])
  console.log('Shared UI passed. Mobile sign-in, import, isolation, sign-out and disconnect.')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
