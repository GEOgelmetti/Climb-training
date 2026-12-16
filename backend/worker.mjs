// One private Worker per owner. The public planner has no embedded credentials.
const site='https://geogelmetti.github.io'
const app=site+'/Climb-training/'
const services=['Garmin','Suunto','Strava']
const garmin='https://personal.connectapi.garmin.com'
const auth={Suunto:'https://cloudapi-oauth.suunto.com/oauth/',Strava:'https://www.strava.com/oauth/'}
const webhook='https://www.strava.com/api/v3/push_subscriptions'
const headers={'Access-Control-Allow-Origin':site,'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
const json=(data,status=200)=>Response.json(data,{headers,status})
const fail=(status=400)=>json({error:'Request not accepted'},status)
const uid=()=>crypto.randomUUID()
const form=body=>({method:'POST',body:new URLSearchParams(body)})
async function send(url,opts={}){
 const r=await fetch(url,{...opts,redirect:'error',signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Error('Provider HTTP '+r.status)
 return r
}
function ready(env,name){
 if(name==='Garmin')return !!env.GARMIN_KEY
 const k=name.toUpperCase()
 return !!(env[k+'_ID']&&env[k+'_SECRET']&&(name!=='Suunto'||env.SUUNTO_SUBSCRIPTION))
}
export function normalize(name,a){
 const raw=a.start_date||a.startTimeGMT||a.startTime
 const ms=typeof raw==='number'?raw:Date.parse(raw&&raw.includes(' ')&&!raw.endsWith('Z')?raw.replace(' ','T')+'Z':raw)
 const seconds=Math.round(a.elapsed_time||a.duration||a.totalTime||((a.stopTime-a.startTime)/1000))
 const id=a.workoutKey??a.id??a.activityId
 if(!id||!Number.isFinite(ms)||ms<946684800000||ms>Date.now()+86400000||!seconds||seconds<0||seconds>604800)return
 const sport=name==='Suunto'&&Number(a.activityId)===29?'Climbing':String(a.sport_type||a.activityType?.typeKey||a.activityName||a.workoutName||'Workout').slice(0,80)
 const bpm=Math.round(a.average_heartrate||a.averageHR||a.avgHR)
 return {provider:name,id:name+'-'+String(id).slice(0,80),sport,start:new Date(ms).toISOString(),seconds,bpm:bpm>0&&bpm<255?bpm:null}
}
export default {
 async fetch(req,env){
  if(req.method==='OPTIONS')return new Response(null,{headers})
  if(!env.CRUX_KEY||env.CRUX_KEY.length<32)return fail(503)
  const path=new URL(req.url).pathname
  if(!['/callback/Strava','/callback/Suunto','/events'].includes(path)&&req.headers.get('Authorization')!=='Bearer '+env.CRUX_KEY)return fail(401)
  return env.SYNC.get(env.SYNC.idFromName('owner')).fetch(req)
 }
}
export class PersonalSync{
 constructor(ctx,env){this.ctx=ctx;this.db=ctx.storage;this.env=env}
 async token(name,fields){
  const k=name.toUpperCase(),id=this.env[k+'_ID'],secret=this.env[k+'_SECRET']
  const params=name==='Strava'?{...fields,client_id:id,client_secret:secret}:fields
  const headers=name==='Suunto'?{Authorization:'Basic '+btoa(id+':'+secret)}:{}
  const value=await (await send(auth[name]+'token',{...form(params),headers})).json()
  if(!value.access_token)throw Error()
  const prior=await this.db.get(name)
  const token={access:value.access_token,refresh:value.refresh_token||prior?.refresh,expires:Date.now()+1000*(value.expires_in||21600),athlete:value.athlete?.id||prior?.athlete}
  await this.db.put(name,token)
  return token
 }
 async pull(name){
  let token=await this.db.get(name)
  if(!ready(this.env,name)||!token)return
  let url,headers={}
  if(name==='Garmin'){
   if(!token.access||token.expires<Date.now()+300000){
    const res=await send(garmin+'/personalapitoken-service/personal-api/personal-api-key/token',{method:'POST',headers:{Authorization:'ApiKey '+this.env.GARMIN_KEY,Accept:'*/*'}})
    const raw=(await res.text()).trim()
    let val
    try{val=JSON.parse(raw)}catch{val=raw}
    token={access:val.access_token||val.accessToken||val,expires:Date.now()+23*3600000}
    await this.db.put(name,token)
   }
   url=garmin+'/activitylist-service/activities/search/activities?start=0&limit=50'
  }else{
   if(token.expires<Date.now()+300000)token=await this.token(name,{grant_type:'refresh_token',refresh_token:token.refresh})
   if(name==='Suunto'){
    headers['Ocp-Apim-Subscription-Key']=this.env.SUUNTO_SUBSCRIPTION
    url='https://cloudapi.suunto.com/v2/workouts'
   }else url='https://www.strava.com/api/v3/athlete/activities?per_page=50'
  }
  headers.Authorization='Bearer '+token.access
  const result=await (await send(url,{headers})).json()
  const rows=Array.isArray(result)?result:result.payload?.workouts||result.workouts||result.payload||result.activities
  if(!Array.isArray(rows))throw Error()
  const items=rows.map(a=>normalize(name,a)).filter(a=>a&&Date.parse(a.start)>Date.now()-30*86400000).slice(0,50)
  await this.db.put('list'+name,{items,updated:Date.now()})
  await this.db.delete('error'+name)
 }
 async refresh(force=false){
  if(this.pending)return this.pending
  this.pending=(async()=>{
   let active=false
   for(const name of services){
    if(!await this.db.get(name))continue
    active=true
    const age=Date.now()-((await this.db.get('list'+name))?.updated||0)
    if(age<(force?60000:840000))continue
    try{await this.pull(name)}catch(err){
     await this.db.put('error'+name,/^Provider HTTP \d+$/.test(err.message)?err.message:'Check credentials or response format')
    }
   }
   if(active)await this.db.setAlarm(Date.now()+900000)
  })()
  try{await this.pending}finally{this.pending=null}
 }
 async alarm(){await this.refresh()}
 async clear(name){
  await this.db.delete([name,'list'+name,'error'+name,'state'+name])
 }
 async events(req,url){
  const verify=await this.db.get('verify')
  if(!verify)return fail(403)
  if(req.method==='GET'){
   if(url.searchParams.get('hub.verify_token')!==verify||url.searchParams.get('hub.mode')!=='subscribe')return fail(403)
   return json({'hub.challenge':url.searchParams.get('hub.challenge')})
  }
  if(req.method!=='POST'||url.searchParams.get('key')!==verify)return fail(403)
  const ev=await req.json()
  const token=await this.db.get('Strava')
  if(token?.athlete&&token.athlete===ev.owner_id){
   if(ev.object_type==='athlete'&&String(ev.updates?.authorized)==='false')await this.clear('Strava')
   else if(ev.object_type==='activity'){
    const list=await this.db.get('listStrava')
    if(list)await this.db.put('listStrava',{...list,updated:0})
    await this.db.setAlarm(Date.now()+65000)
   }
  }
  return json({ok:true})
 }
 async subscribe(origin){
  const verify=await this.db.get('verify')||uid()
  await this.db.put('verify',verify)
  const creds={client_id:this.env.STRAVA_ID,client_secret:this.env.STRAVA_SECRET}
  const callback_url=origin+'/events?key='+verify
  try{
   const existing=await (await send(webhook+'?'+new URLSearchParams(creds))).json()
   if(!existing.length)await send(webhook,form({...creds,callback_url,verify_token:verify}))
   else if(existing[0].callback_url!==callback_url)throw Error()
   await this.db.delete('webhookError')
  }catch{await this.db.put('webhookError',true)}
 }
 async fetch(req){
  try{
   const url=new URL(req.url),[route,name]=url.pathname.slice(1).split('/')
   if(route==='events')return await this.events(req,url)
   if(route==='status'&&req.method==='GET'){
    const providers={}
    for(const n of services){
     const list=await this.db.get('list'+n)
     providers[n]={ready:ready(this.env,n),connected:!!await this.db.get(n),error:await this.db.get('error'+n),updated:list?.updated,items:list?.items||[]}
    }
    return json({providers,webhookError:!!await this.db.get('webhookError')})
   }
   if(route==='refresh'&&req.method==='POST'){await this.refresh(true);return json({ok:true})}
   if(!services.includes(name))return fail()
   if(route==='disconnect'&&req.method==='POST'){
    if(this.pending)await this.pending
    await this.clear(name);return json({ok:true})
   }
   if(!ready(this.env,name))return fail(409)
   const redirect_uri=url.origin+'/callback/'+name
   if(route==='connect'&&req.method==='POST'){
    if(name==='Garmin'){
     await this.db.put(name,{expires:0});await this.refresh(true);return json({ok:true})
    }
    const state=uid()
    await this.db.put('state'+name,{state,expires:Date.now()+600000})
    const params=new URLSearchParams({client_id:this.env[name.toUpperCase()+'_ID'],response_type:'code',redirect_uri,state})
    if(name==='Strava')params.set('scope','read,activity:read_all')
    return json({url:auth[name]+'authorize?'+params})
   }
   if(route==='callback'&&name!=='Garmin'&&req.method==='GET'){
    const challenge=await this.db.get('state'+name),code=url.searchParams.get('code')
    if(!code||!challenge||challenge.expires<Date.now()||challenge.state!==url.searchParams.get('state'))return fail(403)
    await this.db.delete('state'+name)
    await this.token(name,{grant_type:'authorization_code',code,redirect_uri})
    await this.db.delete('list'+name)
    if(name==='Strava')this.ctx.waitUntil(this.subscribe(url.origin))
    await this.db.setAlarm(Date.now()+1000)
    return new Response(null,{status:303,headers:{...headers,Location:app+'#sync'}})
   }
   return fail(404)
  }catch{return fail(502)}
 }
}
