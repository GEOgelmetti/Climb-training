import {normalize} from './worker.mjs'

const api='https://www.strava.com/api/v3/'
const oauth='https://www.strava.com/oauth/'
const day=86400000
const validId=id=>/^[1-9]\d{0,15}$/.test(String(id))
const random=()=>crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','')
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),n=>n.toString(16).padStart(2,'0')).join('')
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'}
const json=(value,status=200)=>Response.json(value,{status,headers})
const fail=status=>json({error:'Request unavailable'},status)
const cookie=(key,value,age)=>'__Host-'+key+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age
const read=(req,key)=>(req.headers.get('Cookie')||'').split(/;\s*/).find(x=>x.startsWith('__Host-'+key+'='))?.split('=')[1]||''
function redirect(path,...cookies){
 const h=new Headers({...headers,Location:path})
 for(const value of cookies)h.append('Set-Cookie',value)
 return new Response(null,{status:303,headers:h})
}
const credentials=env=>({client_id:env.STRAVA_ID,client_secret:env.STRAVA_SECRET})
const form=fields=>({method:'POST',body:new URLSearchParams(fields)})
async function send(url,opts={}){
 const response=await fetch(url,{...opts,redirect:'error',signal:AbortSignal.timeout(10000)})
 if(!response.ok)throw Object.assign(Error('Provider unavailable'),{status:response.status})
 return response.json()
}
const object=(env,id)=>env.ACCOUNTS.get(env.ACCOUNTS.idFromName(id))
// Internal calls are constructed here. Never forward a browser request or an arbitrary path to storage.
const call=(env,id,op,body={})=>object(env,id).fetch('https://internal/'+op,{method:'POST',body:JSON.stringify(body)})
const expired=cookie('crux','',0)
const clearState=cookie('login','',0)
async function callback(req,url,env,ctx){
 const params=url.searchParams
 const [nonce,end]=read(req,'login').split('.')
 const invalid=()=>redirect('/?login=retry',clearState)
 if(!nonce||!(Number(end)>Date.now())||params.get('state')!==await hash(nonce))return invalid()
 if(!params.get('code')||!params.get('scope')?.split(',').some(s=>['activity:read','activity:read_all'].includes(s)))return redirect('/?login=denied',clearState)
 try{
  const result=await send(oauth+'token',form({...credentials(env),grant_type:'authorization_code',code:params.get('code')}))
  const id=String(result.athlete?.id)
  if(!validId(id)||!result.access_token||!result.refresh_token)return invalid()
  const key=random()
  const response=await call(env,id,'authorize',{key:await hash(key),id,token:tokenFrom(result)})
  if(!response.ok)return invalid()
  ctx.waitUntil(call(env,'subscriptions','subscribe',{origin:url.origin}))
  return redirect('/#sync',clearState,cookie('crux',id+'.'+key,30*86400))
 }catch{return invalid()}
}
function tokenFrom(value){
 if(!value.access_token||!value.refresh_token)throw Error('Missing token')
 return {access:value.access_token,refresh:value.refresh_token,expires:Date.now()+1000*(value.expires_in||21600)}
}
async function route(req,env,ctx){
 const url=new URL(req.url),path=url.pathname
 if(!path.startsWith('/api/')){
  const asset=await env.ASSETS.fetch(req)
  const response=new Response(asset.body,asset)
  response.headers.set('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self' https://www.strava.com")
  response.headers.set('Referrer-Policy','same-origin')
  response.headers.set('Cache-Control','no-cache')
  return response
 }
 if(!env.STRAVA_ID||!env.STRAVA_SECRET)return fail(503)
 if(path==='/api/events')return object(env,'subscriptions').fetch(req)
 if(req.method==='POST'&&req.headers.get('Origin')!==url.origin)return fail(403)
 if(path==='/api/connect'&&req.method==='POST'){
  const nonce=random()
  const params=new URLSearchParams({client_id:env.STRAVA_ID,response_type:'code',redirect_uri:url.origin+'/api/callback',state:await hash(nonce),scope:'read,activity:read,activity:read_all',approval_prompt:'force'})
  return redirect(oauth+'authorize?'+params,cookie('login',nonce+'.'+(Date.now()+600000),600))
 }
 if(path==='/api/callback'&&req.method==='GET')return callback(req,url,env,ctx)
 const op=path.slice(5)
 if(!(req.method==='GET'&&['session','status'].includes(op)||req.method==='POST'&&['logout','disconnect','refresh'].includes(op)))return fail(404)
 const [id,key]=read(req,'crux').split('.')
 if(!validId(id)||!/^[a-f0-9]{64}$/.test(key||''))return fail(401)
 const response=await call(env,id,op,{key:await hash(key),profile:req.headers.get('X-Crux-Profile')})
 if(response.ok&&['logout','disconnect'].includes(op)){
  const result=new Response(response.body,response)
  result.headers.append('Set-Cookie',expired)
  return result
 }
 return response
}
export default {async fetch(req,env,ctx){
 try{return await route(req,env,ctx)}catch{return fail(502)}
}}

export class Athlete{
 constructor(ctx,env){this.ctx=ctx;this.db=ctx.storage;this.env=env}
 // Serialize token rotation, login and deletion, including time spent waiting on Strava.
 serialize(work){
  const next=(this.pending||Promise.resolve()).then(work)
  this.pending=next.catch(()=>{})
  return next
 }
 async fetch(req){
  const path=new URL(req.url).pathname
  if(path==='/api/events')return this.events(req)
  if(path==='/subscribe')return this.serialize(async()=>this.subscribe((await req.json()).origin))
  return this.serialize(async()=>this.handle(path,await req.json()))
 }
 async handle(path,args){
  const now=Date.now()
  if(path==='/authorize'){
   // A stable local namespace lets the same athlete reconnect without losing device-only plans.
   const account=await this.db.get('account')||{id:args.id,profile:await hash('profile:'+args.id+':'+this.env.STRAVA_SECRET),sessions:[]}
   if(account.id!==args.id)return fail(403)
   account.sessions=account.sessions.filter(s=>s.until>now).slice(-7)
   account.sessions.push({key:args.key,until:now+30*day})
   account.token=args.token
   account.items=[]
   account.updated=0
   account.last=0
   delete account.error
   await this.db.put('account',account)
   await this.db.setAlarm(now+1000)
   return json({ok:true})
  }
  const a=await this.db.get('account')
  if(!a)return fail(401)
  if(path==='/event'){
   if(String(args.owner_id)!==a.id)return fail(403)
   if(args.object_type==='athlete'&&String(args.updates?.authorized)==='false')await this.remove()
   else if(args.object_type==='activity'){
    if(args.aspect_type!=='create'){
     a.items=a.items.filter(item=>item.id!=='Strava-'+args.object_id)
     await this.db.put('account',a)
    }
    await this.db.setAlarm(now+10000)
   }
   return json({ok:true})
  }
  if(!a.sessions.some(s=>s.key===args.key&&s.until>now))return fail(401)
  if(path==='/session')return json({profile:a.profile,athlete:a.id})
  // Reject stale tabs when another athlete signed in using the same browser.
  if(args.profile!==a.profile)return fail(401)
  if(path==='/logout'){
   a.sessions=a.sessions.filter(s=>s.key!==args.key)
   await this.db.put('account',a)
   return json({ok:true})
  }
  if(path==='/disconnect'){
   let revoked=false
   try{
    await this.renew(a)
    await send(oauth+'deauthorize',form({access_token:a.token.access}))
    revoked=true
   }catch{}
   await this.remove()
   return json({revoked})
  }
  if(path==='/refresh'){
   if(now-a.last>=15*60000)await this.pull(a)
   return json({ok:true})
  }
  if(path==='/status'){
   const items=a.items.filter(r=>Date.parse(r.start)>now-30*day)
   return json({providers:{Strava:{ready:true,connected:true,updated:a.updated,error:a.error,items}}})
  }
  return fail(404)
 }
 async remove(){
  await this.db.deleteAlarm()
  await this.db.deleteAll()
 }
 async renew(a){
  if(a.token.expires>Date.now()+300000)return
  const result=await send(oauth+'token',form({...credentials(this.env),grant_type:'refresh_token',refresh_token:a.token.refresh}))
  a.token=tokenFrom(result)
  await this.db.put('account',a)
 }
 async pull(a){
  a.last=Date.now()
  try{
   await this.renew(a)
   const result=await send(api+'athlete/activities?per_page=50&after='+Math.floor((Date.now()-30*day)/1000),{headers:{Authorization:'Bearer '+a.token.access}})
   if(!Array.isArray(result))throw Error()
   a.items=result.filter(row=>String(row.athlete?.id)===a.id).map(row=>normalize('Strava',row)).filter(Boolean).slice(0,50)
   a.updated=Date.now()
   delete a.error
  }catch(err){
   if([400,401,403].includes(err.status))return this.remove()
   a.error='Import delayed. Retrying automatically.'
   if(Date.now()-a.updated>day)a.items=[]
  }
  await this.db.put('account',a)
  await this.db.setAlarm(Date.now()+1800000)
 }
 alarm(){
  return this.serialize(async()=>{
   const a=await this.db.get('account')
   if(!a)return
   if(!a.sessions.some(s=>s.until>Date.now()))return this.remove()
   await this.pull(a)
  })
 }
 async subscribe(origin){
  const secret=await this.db.get('verify')||random()
  await this.db.put('verify',secret)
  const callback_url=origin+'/api/events?key='+secret
  const creds=credentials(this.env)
  try{
   const url=api+'push_subscriptions'
   const current=await send(url+'?'+new URLSearchParams(creds))
   const sub=current.length?current[0]:await send(url,form({...creds,callback_url,verify_token:secret}))
   if(!sub.id||current.length&&sub.callback_url!==callback_url)throw Error()
   await this.db.put('subscription',sub.id)
   return json({ok:true})
  }catch{return fail(502)}
 }
 async events(req){
  const q=new URL(req.url).searchParams
  const secret=await this.db.get('verify')
  if(!secret||q.get('key')!==secret)return fail(403)
  if(req.method==='GET'){
   if(q.get('hub.mode')!=='subscribe'||q.get('hub.verify_token')!==secret)return fail(403)
   return json({'hub.challenge':q.get('hub.challenge')})
  }
  if(req.method!=='POST')return fail(405)
  const event=await req.json()
  const sub=await this.db.get('subscription')
  if(!sub||event.subscription_id!==sub||!validId(event.owner_id))return fail(403)
  this.ctx.waitUntil(call(this.env,String(event.owner_id),'event',event))
  return json({ok:true})
 }
}
