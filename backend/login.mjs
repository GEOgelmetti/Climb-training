const main=document.querySelector('main')
const header=document.querySelector('header')
header.querySelector('button').hidden=true
const params=new URLSearchParams(location.search)
function welcome(status){
 const problem=params.get('login')
 const message=status===503?'The owner still needs to configure Strava in Cloudflare.':
  status!==401?'Could not check your account. Reconnect and reload.':
  problem==='denied'?'Allow activity access to import recordings. You can try again.':
  problem==='retry'?'Sign-in expired or failed. Try again in this browser.':''
 main.innerHTML=`<section class="panel" style="max-width:560px;margin:6vh auto">
 <small>Climb training</small><h1>Your personal logbook</h1>
 <p>Connect your own Strava account to match recorded climbs to your sessions. Only you can view your recordings in this app.</p>
 ${message?'<p role="alert">'+message+'</p>':''}
 ${status===401?'<form action="/api/connect" method="post"><button class="primary" type="submit">Connect with Strava</button></form>':'<a href="/">Try again</a>'}
 <p>Use a separate browser profile on shared devices. Your plans, exercise results and notes stay in this browser. You need internet access to sign in.</p>
 <details id="privacy"><summary>Privacy and disconnection</summary>
 <p>Crux uses read access to match activities you authorize, including private activities if you allow it. It cannot post to Strava. The app operator’s Cloudflare service stores your athlete ID, sign-in credentials for the integration and up to 50 recent activity summaries from the last 30 days. Summaries include activity ID, sport, start time, duration and average heart rate when available. GPS tracks are discarded.</p>
 <p>Each account has separate storage. The operator controls the server. Other athletes cannot browse your information. Your local entries remain on your device after signing out. Use Privacy & installation to erase local data before leaving a shared device.</p>
 <p>Choose Logbook → Automatic sync → Disconnect & delete sync data to remove the server copy and end all Crux sessions. You can also revoke access in <a href="https://www.strava.com/settings/apps">Strava settings</a>. Sessions expire after 30 days. With no valid sessions left, the service deletes its account data on the next scheduled check.</p></details>
 <p>Powered by Strava</p></section>`
 if(location.hash==='#privacy')document.querySelector('#privacy').open=true
}
async function boot(){
 try{
  const result=await fetch('/api/session',{cache:'no-store'})
  if(!result.ok)return welcome(result.status)
  const {profile,athlete}=await result.json()
  window.cruxAccount={profile,athlete}
  const channel=new BroadcastChannel('crux-auth')
  channel.onmessage=event=>{if(event.data!==profile)location.replace('/')}
  channel.postMessage(profile)
  window.addEventListener('pageshow',event=>{if(event.persisted)location.replace('/')})
  header.querySelector('button').hidden=false
  await import('./app.mjs')
 }catch{welcome(502)}
}
boot()
