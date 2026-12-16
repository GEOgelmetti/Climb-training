import test from 'node:test'
import assert from 'node:assert/strict'
import worker,{PersonalSync,normalize} from './worker.mjs'
const now=Date.now()-60000
test('provider summaries have stable IDs, UTC times, no tracks or access tokens',()=>{
 const suunto=normalize('Suunto',{activityId:29,workoutKey:'abc',startTime:now,totalTime:3600,token:'private',points:[1,2]})
 assert.equal(suunto.id,'Suunto-abc')
 assert.equal(suunto.sport,'Climbing')
 assert.equal(suunto.start,new Date(now).toISOString())
 assert.equal(suunto.points,undefined)
 assert.equal(suunto.token,undefined)
 const g=normalize('Garmin',{activityId:321,startTimeGMT:'2026-02-02 11:00:00',duration:60,activityType:{typeKey:'indoor_climbing'}})
 assert.equal(g.start,'2026-02-02T11:00:00.000Z')
 assert.equal(g.sport,'indoor_climbing')
})
test('unpaired sites cannot read activity summaries',async()=>{
 const denied=await worker.fetch(new Request('https://example.com/status'),{CRUX_KEY:'x'.repeat(48)})
 assert.equal(denied.status,401)
})
test('cloud sign-in, callback state, activity import, disconnection and alarm',async t=>{
 const store=new Map()
 const env={STRAVA_ID:'123',STRAVA_SECRET:'secret',GARMIN_KEY:'personal',SUUNTO_ID:'user',SUUNTO_SECRET:'app',SUUNTO_SUBSCRIPTION:'sub'}
 const db={get:async k=>store.get(k),put:async(k,v)=>store.set(k,v),delete:async k=>[k].flat().forEach(x=>store.delete(x)),setAlarm:async a=>store.set('alarm',a)}
 const owner=new PersonalSync({storage:db,waitUntil:()=>{}},env)
 const request=(path,method='GET')=>owner.fetch(new Request('https://example.com/'+path,{method}))
 t.mock.method(globalThis,'fetch',async(url,params)=>{
  if(url.includes('personal-api-key/token'))return new Response('garminJWT')
  if(url.includes('activitylist-service')){
   assert.equal(params.headers.Authorization,'Bearer garminJWT')
   return Response.json([{activityId:12,startTimeGMT:new Date(now).toISOString(),duration:3300}])
  }
  if(url.includes('oauth/token'))return Response.json({access_token:'access',refresh_token:'refresh',athlete:{id:5}})
  if(url.includes('push_subscriptions'))return Response.json([])
  if(url.includes('/v2/workouts'))return Response.json({payload:[{workoutKey:33,activityId:29,startTime:now,totalTime:3050}]})
  return Response.json([{id:444,sport_type:'RockClimbing',start_date:new Date(now).toISOString(),elapsed_time:3000}])
 })
 for(const name of ['Strava','Suunto']){
  const start=await (await request('connect/'+name,'POST')).json()
  const state=new URL(start.url).searchParams.get('state')
  const path='callback/'+name+'?code=x&state='
  assert.equal((await request(path+'invalid')).status,403)
  assert.equal((await request(path+state)).status,303)
  assert.equal((await request(path+state)).status,403)
 }
 await request('connect/Garmin','POST')
 await owner.alarm()
 assert.ok(store.get('alarm')>Date.now())
 const status=await (await request('status')).json()
 for(const name of ['Garmin','Suunto','Strava']){
  assert.equal(status.providers[name].items.length,1)
  await request('disconnect/'+name,'POST')
  assert.ok(!store.get(name)&&!store.get('list'+name))
 }
 assert.ok(!JSON.stringify(status).includes('secret'))
})
