import test from 'node:test'
import assert from 'node:assert/strict'
import worker,{Athlete} from './shared.mjs'
const origin='https://crux.example.workers.dev'
const take=(r,key)=>r.headers.getSetCookie().find(s=>s.startsWith('__Host-'+key+'=')).split(';')[0]
export function fixture(){
 const objects=new Map(),jobs=[]
 const ctx={waitUntil:promise=>jobs.push(promise)}
 const env={STRAVA_ID:'123',STRAVA_SECRET:'private',ACCOUNTS:{
  idFromName:x=>x,get(id){
   if(!objects.has(id)){
    const map=new Map()
    const storage={get:async k=>structuredClone(map.get(k)),put:async(k,v)=>map.set(k,structuredClone(v)),setAlarm:async x=>map.set('alarm',x),deleteAlarm:async()=>map.delete('alarm'),deleteAll:async()=>map.clear()}
    const instance=new Athlete({...ctx,storage},env)
    objects.set(id,{map,instance,fetch:(r,init)=>instance.fetch(new Request(r,init))})
   }
   return objects.get(id)
  }
 }}
 const request=(path,who={},method='GET',body,from=origin)=>worker.fetch(new Request(origin+'/api/'+path,{method,headers:{cookie:who.cookie||'',origin:from,'X-Crux-Profile':who.profile||''},body}),env,ctx)
 const login=async id=>{
  const begin=await request('connect',{},'POST')
  const state=new URL(begin.headers.get('Location')).searchParams.get('state')
  const result=await request('callback?code='+id+'&state='+state+'&scope=activity:read',{cookie:take(begin,'login')})
  assert.equal(result.headers.get('Location'),'/#sync')
  assert.match(result.headers.getSetCookie().join(' '),/HttpOnly; Secure; SameSite=Lax/)
  const cookie=take(result,'crux')
  const info=await (await request('session',{cookie})).json()
  await objects.get(String(id)).instance.alarm()
  return {cookie,...info}
 }
 const flush=async()=>{while(jobs.length)await jobs.shift()}
 return {env,objects,request,login,flush,ctx}
}
function provider(url,opts){
 if(url.endsWith('/token')){
  const id=opts.body.get('code')||opts.body.get('refresh_token').split('-')[1]
  return Response.json({athlete:{id:+id},access_token:'access-'+id,refresh_token:'refresh-'+id,expires_in:3600})
 }
 if(url.includes('push_subscriptions'))return Response.json(opts.method==='POST'?{id:555}:[])
 if(url.endsWith('/deauthorize'))return Response.json({})
 const id=Number(opts.headers.Authorization.split('-')[1])
 return Response.json([id,999].map(n=>({athlete:{id:n},id:n*100,sport_type:'RockClimbing',elapsed_time:1200,start_date:new Date().toISOString(),map:'sensitive'})))
}
test('no account data without a valid browser session, OAuth state and read permission',async t=>{
 t.mock.method(globalThis,'fetch',()=>{throw Error('No external calls expected')})
 const {request}=fixture()
 assert.equal((await request('status')).status,401)
 assert.equal((await request('authorize',{},'POST')).status,404)
 assert.equal((await request('connect',{},'POST',undefined,'https://other.example')).status,403)
 const begin=await request('connect',{},'POST')
 const state=new URL(begin.headers.get('Location')).searchParams.get('state')
 const who={cookie:take(begin,'login')}
 assert.equal((await request('callback?code=1&state='+state+'&scope=activity:read')).headers.get('Location'),'/?login=retry')
 assert.equal((await request('callback?code=1&state=bad',who)).headers.get('Location'),'/?login=retry')
 assert.equal((await request('callback?code=1&state='+state+'&scope=read',who)).headers.get('Location'),'/?login=denied')
 assert.equal(fetch.mock.callCount(),0)
})
test('accounts isolated across simultaneous OAuth, cookies, stale tabs, token refresh, logout and deletion',async t=>{
 t.mock.method(globalThis,'fetch',provider)
 const {login,request,objects,flush}=fixture()
 const [a,b]=await Promise.all([login(11),login(22)])
 await flush()
 assert.notEqual(a.profile,b.profile)
 const status=async who=>(await (await request('status',who)).json()).providers.Strava
 assert.deepEqual((await status(a)).items.map(i=>i.id),['Strava-1100'])
 assert.deepEqual((await status(b)).items.map(i=>i.id),['Strava-2200'])
 assert.doesNotMatch(JSON.stringify(await status(a)),/refresh-|access-|sensitive/)
 assert.equal((await request('status',{...a,profile:b.profile})).status,401)
 assert.equal((await request('status',{...b,cookie:a.cookie.replace('=11.','=22.')})).status,401)
 assert.equal((await request('disconnect',a,'POST',undefined,'https://other.example')).status,403)
 const one=objects.get('11')
 one.map.get('account').token.expires=0
 await one.instance.alarm()
 assert.equal((await status(a)).items.length,1)
 const a2=await login(11)
 assert.equal(a2.profile,a.profile)
 assert.equal((await request('logout',a,'POST')).status,200)
 assert.equal((await request('session',a)).status,401)
 assert.equal((await request('session',a2)).status,200)
 assert.equal((await request('disconnect',a2,'POST')).status,200)
 assert.equal(one.map.size,0)
 assert.equal((await request('session',a2)).status,401)
 assert.equal((await status(b)).items.length,1)
})
test('verified subscription routes deletions and revocations only to their owner',async t=>{
 t.mock.method(globalThis,'fetch',provider)
 const {login,objects,request,flush}=fixture()
 const a=await login(33),b=await login(44)
 await flush()
 const key=objects.get('subscriptions').map.get('verify')
 const post=(secret,details)=>request('events?key='+secret,{},'POST',JSON.stringify({subscription_id:555,owner_id:33,...details}))
 assert.equal((await post('bad',{})).status,403)
 assert.equal((await post(key,{subscription_id:111})).status,403)
 await post(key,{object_type:'activity',aspect_type:'delete',object_id:3300})
 await flush()
 assert.equal(objects.get('33').map.get('account').items.length,0)
 await post(key,{object_type:'athlete',updates:{authorized:'false'}})
 await flush()
 assert.equal((await request('session',a)).status,401)
 assert.equal((await request('session',b)).status,200)
})
