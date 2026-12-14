import {hasWall,eligible,canHang,fingerprint,boardName,rationale,iso,date,add,gap,end,tests,focus,areas,workout,generate,conflicts} from './engine.mjs'
const $=s=>document.querySelector(s), modal=$('dialog'),today=iso(new Date()),monday=s=>add(s,-((date(s).getDay()+6)%7))
const fmt=(s,o={month:'short',day:'numeric'})=>date(s).toLocaleDateString('en-US',o)
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const draftKey='crux.assessment.2',key='crux.planner.1',demo={goal:'Bouldering',level:'Regular',board:'Kilter Board',angle:25,hang:true,ready:true,fingers:{mass:70,delta:0,grip:'Open hand',edge:22,support:'Body weight',seconds:10,reserve:3,reps:5,repeatSetup:'Feet supported on the floor'},boulder:true,rope:false,band:true,start:add(monday(today),-28),months:3,days:3,extras:1,grade:'V3'}
demo.tests=tests(demo).map((t,i)=>({...t,score:[4,4][i]}))
let data=JSON.parse(localStorage.getItem(key)||'null')||{p:demo,items:generate(demo),sample:true}
let cursor=today,page='Calendar',view=matchMedia('(max-width:740px)').matches?'Agenda':'Month',draft,editing,timer
const icons={hang:'M2 5h20v5H2z M6 10v5m4-5v7m4-7v7m4-7v5',board:'M3 3h18l-5 18H3z M7 7h2m4 1h2m-7 5h2m2 4h1',Calendar:'M3 6h18v15H3z M7 3v6m10-6v6M3 11h18',Plan:'M5 5h14v16H5z M9 3h6v4H9z M9 12h6m-6 4h4',Logbook:'M4 20V4h16v16z M8 4v16m3-11h6m-6 4h4',climb:'M1 20 9 5l4 7 3-5 7 13z M6 11l3 2 2-2',technique:'M12 2a10 10 0 1 0 .01 0M12 7a5 5 0 1 0 .01 0M12 12l9-10',strength:'M6 4v16m-3-13v10m15-13v16m3-13v10M6 12h12',mobility:'M4 20C0 7 10 6 21 3c0 12-6 20-17 17zm0 0L15 10',clock:'M12 2a10 10 0 1 0 .01 0M12 6v6l4 2',arrow:'M4 12h16m-6-6 6 6-6 6',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7'}
const icon=k=>'<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
const btn=(a,t,c='',extra='')=>`<button type="button" class="${c}" data-act="${a}" ${extra}>${t}</button>`
const types={climb:'Climbing',technique:'Mixed',board:'Board',hang:'Hangboard',strength:'Off wall',mobility:'Recovery'}
const rest=s=>s.rest+' rest day'+(s.rest===1?'':'s')
const warning=s=>conflicts(data.items,s).length?'⚠ ':''
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{toast('Storage unavailable. Changes last only until reload.')}render()}
function toast(t){(modal.open?modal:document.body).append($("#toast"));clearTimeout(timer);$('#toast').textContent=t;timer=setTimeout(()=>$('#toast').textContent='',4500)}
function show(title,html){
 document.body.append($("#toast"));modal.innerHTML='<div class="row"><h2>'+title+'</h2>'+btn('close','×','close','aria-label="Close"')+'</div>'+html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function render(){
 const {p,items,sample}=data
 items.sort((a,b)=>a.day.localeCompare(b.day))
 $('nav').innerHTML=['Calendar','Plan','Logbook'].map(k=>btn(k,icon(k)+k,page===k?'active':'')).join('')
 const next=items.find(s=>!s.done&&s.day>=today),done=items.filter(s=>s.done),core=items.filter(s=>!s.optional),count=core.filter(s=>s.done).length
 const plan=`<section class="banner"><small>${sample?'Sample plan':'My plan'} &nbsp; / &nbsp; ${p.months} month${p.months===1?'':'s'}</small><h1>${p.goal}</h1><div>${areas[focus(p)]} focus &nbsp;·&nbsp; ${p.days} days/week</div>${btn('setup', (sample?'Create my plan':'Edit my plan')+icon('arrow'),'white')}</section>`
 const summary=`<section class="next"><div class="row"><small>Up next</small><span>${next?next.day===today?'Today':fmt(next.day,{weekday:'short',month:'short',day:'numeric'}):''}</span></div>${next?`<h2><i class="${next.type}">${icon(next.type)}</i>${esc(next.name)}</h2><div class="meta">${icon('clock')} ${next.minutes} min &nbsp; · &nbsp; ${warning(next)+rest(next)} after</div>${btn('open:'+next.id,'View session '+icon('arrow'),'link')}`:'<h2>No upcoming sessions</h2>'+btn('add','Add a session','link')}</section>`
 $('main').innerHTML=page==='Calendar'?'<div class="hero">'+plan+summary+'</div>'+calendar():page==='Plan'?`<div class="hero">${plan}<section class="next"><small>Plan progress</small><h2>${count} of ${core.length} sessions</h2><progress value="${count}" max="${core.length}"></progress><p>${fmt(p.start)} – ${fmt(add(end(p),-1))} · ${p.extras} optional/week</p></section></div>
 <section class="panel"><div class="row"><h2>Assessment</h2>${btn('retest','Edit test','outline')}</div><p>${p.level} · ${esc(p.grade)} · ${gear(p).join(', ')}</p>${report(p)}${p.tests.map(t=>'<article><b>'+esc(t.name)+' · '+t.score+'/5</b><p>'+esc(t.text)+'</p></article>').join('')}<p>${rationale(p)}</p>${(data.history||[]).map(t=>'<article><small>Previous plan · '+fmt(t.date,{dateStyle:'medium'})+'</small><p>'+esc(fingerprint(t.h))+'</p><p>'+esc(t.h.repeatSetup)+'</p></article>').join('')}</section>`:
 `<section class="panel"><small>${sample?'Sample plan':'Training history'}</small><h1>Logbook</h1><p>${done.length} completed · ${done.reduce((n,s)=>n+s.minutes,0)} planned minutes</p>${done.slice().reverse().map(s=>'<article>'+fmt(s.day,{dateStyle:'medium'})+session(s)+'<p>'+esc(s.notes)+'</p></article>').join('')||'Mark a session complete to see your notes here.'}</section>`
 if(localStorage.getItem(draftKey))$('main').insertAdjacentHTML('afterbegin','<div class="row pending"><b>Assessment saved</b>'+btn('resume','Continue test','outline')+btn('discard','Discard','link')+'</div>')
 $('main').insertAdjacentHTML('beforeend','<footer>Saved only in this browser · '+btn('privacy','Privacy & installation','link')+'</footer>')
}
function session(s){
 return btn('open:'+s.id,`<b>${s.done?'✓':icon(s.type)}${esc(s.name)}</b><span>${warning(s)}${s.minutes}m · ${rest(s)}${s.optional?' · Optional':''}</span>`,'event '+s.type,'draggable="true"')
}
function calendar(){
 let first=cursor.slice(0,8)+'01',d=date(first);d.setMonth(d.getMonth()+1)
 let from=monday(first),length=Math.ceil(gap(from,iso(d))/7)*7
 let cells=Array.from({length},(_,i)=>{
 const day=add(from,i),other=day.slice(0,7)!==first.slice(0,7),items=data.items.filter(s=>s.day===day)
 if(view==='Agenda'&&other)return ''
 return `<div data-day="${day}" class="cell ${other?'other':''} ${day===today?'today':''}">${btn('day:'+day,(view==='Agenda'?fmt(day,{weekday:'short'})+' ':'')+date(day).getDate(),'num','aria-label="Add session on '+fmt(day)+'"')}${items.map(session).join('')|| (view==='Agenda'?btn('day:'+day,'＋ Add session','empty'):'')}</div>`
 }).join('')
 return `<div class="toolbar"><h2>${fmt(cursor,{month:'long',year:'numeric'})}</h2><div class="controls">${btn('prev',icon('left'),'outline','aria-label="Previous month"')+btn('today','Today','outline')+btn('next',icon('right'),'outline','aria-label="Next month"')}</div><div class="switch">${['Month','Agenda'].map(x=>btn(x,x,view===x?'selected':'')).join('')}</div></div>
 <div class="legend">${Object.entries(types).map(([k,v])=>'<span class="'+k+'">'+v+'</span>').join('')}</div>
 <div class="grid ${view}">${view==='Month'?['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>'<small>'+x+'</small>').join(''):''}${cells}</div>`
}
const equipment={hang:'Hangboard / fingerboard',boulder:'Boulder wall',rope:'Rope wall & belayer',band:'Resistance band',weights:'Dumbbells',bar:'Low pull-up bar'}
const gear=p=>['Bodyweight',...(p.board?[boardName(p)]:[]),...Object.keys(equipment).filter(k=>p[k]).map(k=>equipment[k])]
const select=(key,label,list,value)=>`<label>${label}<select name="${key}">${list.map(v=>'<option '+(value===v?'selected':'')+'>'+v+'</option>').join('')}</select></label>`
const field=(key,label,v,type='text',extra='')=>`<label>${label}<input required type="${type}" name="${key}" value="${esc(v)}" ${extra}></label>`
const form=(name,body,action,back='')=>`<form id="${name}">${body}<div class="actions">${back?btn(back,'Back','outline'):''}<button class="primary">${action}</button></div></form>`
function report(p){
 if(!eligible(p)||!p.fingers)return ''
 const h=p.fingers
 return '<article><small>Hangboard baseline</small><h3>'+esc(fingerprint(h))+'</h3><p>Repeater support · '+esc(h.repeatSetup)+'</p><p>'+esc(h.note)+'</p></article>'
}
function setup(){
 const p=draft
 show('Your climbing goals',form('goals',select('goal','What do you want to improve?',['Bouldering','Rope climbing'],p.goal)+
 '<div class="pair">'+select('level','Experience',['New','Regular','Experienced'],p.level)+field('grade','Comfortable grade',p.grade,'text','maxlength="32" placeholder="V2 or 5c"')+'</div><h3>Available facilities & equipment</h3>'+Object.entries(equipment).map(([k,v])=>`<label class="check"><input type="checkbox" name="${k}" ${p[k]?'checked':''}>${v}</label>`).join('')+
 select('board','Training board',['None','Kilter Board','MoonBoard','Tension Board','Spray wall','System board'],p.board||'None')+
 '<div id="angle" '+(p.board?'':'hidden')+'>'+field('angle','Overhang from vertical (°)',p.angle??0,'number','min="0" max="70"')+'</div>'+
 '<div id="readiness" '+(p.hang?'':'hidden')+'><label class="check"><input type="checkbox" name="ready" '+(p.ready?'checked':'')+'>I’m 18+, pain-free and already accustomed to two-handed hangs.</label><p>Specific hangs require this confirmation and Regular or Experienced level. Otherwise use the fallback without hangs. If injured, pause training and seek qualified advice.</p></div>'+
 '<p>Choose only surfaces with accessible easy holds. Rope work requires a competent belayer.</p>','Generate test'))
}
function fingerFields(p){
 const h=p.fingers||{}
 return `<article><small>01 / Hangboard · short hold</small>
 <h3>Two hands · 10 seconds</h3>
 <p>Use a recent result or test when fresh. Warm up 15–20 min with easy movement and progressively supported pulls. Use a familiar rounded edge, four fingers, active shoulders and feet close to the floor. No full crimp. Stop for pain or loss of position.</p>
 <p>Start feet supported. Do one controlled hold for up to 10 seconds. Step down with at least 2 seconds left. Estimate that margin without testing to failure. Record added weight only from a prior familiar test.</p>
 ${select('grip','Grip',['Open hand','Half crimp'],h.grip)}
 ${field('edge','Edge depth (mm)',h.edge??20,'number','min="18" max="100" step="0.5"')}
 ${select('support','Short hold loading',['Feet supported','Body weight','Measured assistance','Prior weighted result'],h.support)}
 <div id="load">${field('mass','Body mass (kg)',h.mass,'number','min="20" max="300" step="0.1"')}
 <div id="shift">${field('offset','Assistance or added weight (kg)',h.delta?Math.abs(h.delta):'','number','min="0.1" max="200" step="0.1"')}</div></div>
 <div class="pair">${field('seconds','Held (s)',h.seconds,'number','min="0" max="10"')}${field('reserve','Seconds spare',h.reserve,'number','min="0" max="60"')}</div>
 <p id="loadResult"></p></article>
 <article><small>02 / Hangboard · repeaters</small><h3>7 seconds on · 3 off</h3>
 <p>On a separate fresh day after two full rest days, warm up again. Use the same edge and grip with extra foot support. Count up to six clean repeats, leaving one in reserve. Stop early if form changes. If the short hold was under 7 seconds or margin below 2, skip this test and enter 0 and “skipped”.</p>
 ${field('reps','Clean repeats (0–6)',h.reps,'number','min="0" max="6"')}
 ${field('repeatSetup','Repeater support and foot position',h.repeatSetup,'text','maxlength="120" placeholder="Both feet on floor below edge"')}
 <label>Test notes or protocol edits<textarea name="note" placeholder="Record the exact setup for your retest.">${esc(h.note)}</textarea></label>
 </article>`
}
function updateLoad(){
 const form=$('#test')
 if(!form?.support)return
 const mode=form.support.value,measured=mode!=='Feet supported',offset=measured&&mode!=='Body weight'
 $('#load').hidden=form.mass.disabled=!measured
 $('#shift').hidden=form.offset.disabled=!offset
 const mass=+form.mass.value,delta=offset?+form.offset.value*(mode==='Measured assistance'?-1:1):0
 form.offset.setCustomValidity(offset&&mass+delta<=0?'Assistance must be less than body mass.':'')
 $('#loadResult').textContent=!measured?'Use your exact foot position again for retesting.':mass&&mass+delta>0?'Total load · '+(mass+delta).toFixed(1)+' kg · '+Math.round((mass+delta)*100/mass)+'% of body weight':''
}
function assessment(){
 const p=draft
 show(p.goal+' test', form('test',
 '<p>Testing across days? Save your progress on this device and return when rested.</p>'+btn('pause','Save test for later','outline')+(eligible(p)?fingerFields(p):'<p>Hangboard testing is off. Select a hangboard and confirm experience in setup to enable it.</p>')+
 (p.tests.length?'<h3>Wall transfer · '+(p.goal==='Bouldering'?'short sequences':'sustained climbing')+'</h3><p>Use recent results or warm up and test when fresh. Rest fully between tasks. Count successes out of five. Edit each prompt to match your terrain.</p>':
 '<p>No wall selected. Wall tests are skipped.</p>')+
 p.tests.map((t,i)=>`<article>${field('name'+i,areas[t.area??i]+' benchmark',t.name)}<textarea required name="text${i}">${esc(t.text)}</textarea>${field('score'+i,'Score out of 5',t.score,'number','min="0" max="5"')}</article>`).join(''),'Plan schedule','backsetup'))
 updateLoad()
}
function schedule(){
 const p=draft
 show('Training schedule',form('schedule','<p>Suggested focus · <b>'+areas[focus(p)]+'</b></p>'+report(p)+'<p>'+rationale(p)+'</p>'+field('start','Start date',p.start,'date','min="2000-01-01" max="2099-12-31"')+field('months','Duration in months',p.months,'number','min="1" max="12"')+select('days','Training days per week',[1,2,3,4,5],p.days)+select('extras','Optional sessions per week',[0,1,2,3],p.extras)+'<p>Optional sessions are suggestions you can add to a free day. Weeks start on your chosen start day.</p>','Preview plan','retestdraft'))
}
function preview(){
 const p=draft,items=generate(p)
 show('Review your plan',form('create',`<p>${p.goal} · ${areas[focus(p)]} · ${items.length} sessions</p><p>${gear(p).join(' · ')}</p><h3>First four weeks</h3>${[0,1,2,3].map(w=>'<article><b>Week '+(w+1)+(w===3?' · Lighter':'')+'</b>'+items.slice(p.days*w,p.days*(w+1)).map(s=>'<p>'+fmt(s.day)+' · '+s.name+' · '+rest(s)+'</p>').join('')+'</article>').join('')}<p>${p.extras} optional sessions available per week. ${!hasWall(p)?'Home drills replace climbing because no wall is selected.':''}</p><p>Starting replaces the current schedule and keeps completed sessions in your logbook.</p>`,'Start plan','scheduleback'))
}
const week=day=>Math.floor(gap(data.p.start,day)/7)
function options(day){
 const {p,items}=data,w=week(day),left=p.extras-items.filter(s=>s.optional&&week(s.day)===w).length
 const available=day>=p.start&&day<end(p)&&left>0
 const list=['strength','mobility',...(p.boulder||p.rope?['climb','technique']:[]),...(p.board?['board']:[]),...(canHang(p)&&Math.max(0,w)%4!==3?['hang']:[])]
 show('Add session',field('pick','Training day',day,'date')+'<p>'+(available?left+' optional slots left this training week. Choose an easy extra or add a regular session.':'No optional slots for this date. Add a regular session or change your schedule.')+'</p>'+
 (available?'<h3>Optional sessions</h3>'+list.filter(k=>k!=='hang').map(k=>btn('extra:'+k,icon(k)+esc(workout(p,k,w,true).name),'choice '+k)).join(''):'')+'<h3>Regular session</h3>'+list.map(k=>btn('regular:'+k,icon(k)+types[k],'choice '+k)).join(''))
}
function review(s){
 editing=structuredClone(s)
 const next=data.items.find(t=>t.id!==s.id&&t.day>=s.day&&t.rest)
 show(esc(s.name),form('details',`<p>${s.optional?'Optional · ':''}${esc(s.venue)} · ${s.minutes} min · ${fmt(s.day,{dateStyle:'medium'})}</p>
 <article><b>${rest(s)} recommended after</b><p>${s.rest?'Next training from '+fmt(add(s.day,s.rest+1))+'. ':'Easy recovery only. '}${next?'Currently '+Math.max(0,gap(s.day,next.day)-1)+' full days before '+esc(next.name)+'.':''}</p>${conflictText(s)}</article>
 ${s.blocks.map((b,i)=>'<article><b>'+(i+1)+'</b> &nbsp; '+esc(b)+'</article>').join('')}
 <p>Rest longer if needed. Stop for pain or loss of control.</p>
 <label>Session notes<textarea name="notes">${esc(s.notes)}</textarea></label>
 <label class="check"><input name="done" type="checkbox" ${s.done?'checked':''}>Completed</label>
 ${btn('edit','Edit or move','outline')} ${btn('delete','Delete','danger')}`,'Save session'))
}
function conflictText(s){
 const names=conflicts(data.items,s).map(t=>esc(t.name)+' ('+fmt(t.day)+')')
 return names.length?'<p class="danger">Short recovery gap with '+names.join(', ')+'. Consider moving this session.</p>':''
}
function edit(){
 const s=editing
 show('Edit session',form('editor',field('name','Session name',s.name,'text','maxlength="64"')+field('day','Date',s.day,'date')+'<div id="warning">'+conflictText(s)+'</div><div class="pair">'+field('minutes','Minutes',s.minutes,'number','min="1" max="600"')+field('rest','Full rest days after',s.rest,'number','min="0" max="7"')+'</div>'+field('venue','Location',s.venue)+'<label>Exercises · one per line<textarea name="blocks" required rows="9">'+esc(s.blocks.join('\n'))+'</textarea></label><label>Notes<textarea name="notes">'+esc(s.notes)+'</textarea></label>','Save session'))
}
function commit(s){
 if(s.optional&&(s.day<data.p.start||s.day>=end(data.p)||data.items.filter(t=>t.id!==s.id&&t.optional&&week(t.day)===week(s.day)).length>=data.p.extras)){
 toast('Choose a date in the plan with a free optional slot.');return
 }
 data.items=data.items.filter(t=>t.id!==s.id);data.items.push(s)
 cursor=s.day;modal.close();save()
 if(conflicts(data.items,s).length)toast('Short recovery gap. Check the flagged sessions.')
}
modal.oninput=updateLoad
modal.onchange=e=>{
 if(e.target.name==='board')$('#angle').hidden=e.target.value==='None'
 if(e.target.name==='hang')$('#readiness').hidden=!e.target.checked
 if(e.target.name==='support')updateLoad()
 if(e.target.name==='pick'&&e.target.value)options(e.target.value)
 if($('#editor')&&$('#editor').day.value)$('#warning').innerHTML=conflictText({...editing,day:$('#editor').day.value,rest:+$('#editor').rest.value})
}
modal.onsubmit=e=>{
 e.preventDefault()
 const v=Object.fromEntries(new FormData(e.target)),p=draft
 switch(e.target.id){
 case 'goals':{
 const old=p.goal,wall=hasWall(p),prior=!!eligible(p)
 Object.assign(p,v,{board:v.board==='None'?null:v.board,angle:+v.angle,ready:!!v.ready&&!!v.hang})
 for(const k in equipment)p[k]=!!v[k]
 if(!eligible(p))delete p.fingers
 if(!p.tests||old!==p.goal||wall!==hasWall(p)||prior!==!!eligible(p))p.tests=tests(p)
 assessment();break}
 case 'test':
 if(eligible(p)){
  p.fingers={grip:v.grip,edge:+v.edge,support:v.support,mass:+v.mass||null,
   delta:(+v.offset||0)*(v.support==='Measured assistance'?-1:1),seconds:+v.seconds,reserve:+v.reserve,
   reps:+v.reps,repeatSetup:v.repeatSetup,note:v.note}
 }
 p.tests=p.tests.map((t,i)=>({area:t.area??i,name:v['name'+i],text:v['text'+i],score:+v['score'+i]}))
 schedule();break
 case 'schedule':
 if(+v.days + +v.extras>7){toast('Choose at most seven total days per week.');return}
 Object.assign(p,{start:v.start,months:+v.months,days:+v.days,extras:+v.extras});preview();break
 case 'create':{
 const history=data.history||[]
 if(!data.sample&&data.p.fingers)history.unshift({date:data.p.start,h:data.p.fingers})
 const past=data.items.filter(s=>s.done).map(s=>({...s,id:crypto.randomUUID(),optional:false}))
 data={p,history,items:[...past,...generate(p).filter(s=>!past.some(t=>t.day===s.day))]}
 localStorage.removeItem(draftKey);cursor=p.start;page='Calendar';modal.close();save();break}
 case 'details':commit({...editing,notes:v.notes,done:!!v.done});break
 case 'editor':commit({...editing,...v,minutes:+v.minutes,rest:+v.rest,blocks:v.blocks.split('\n').filter(Boolean)});break
 }
}
document.onclick=e=>{
 const b=e.target.closest('[data-act]');if(!b)return
 const [a,id]=b.dataset.act.split(':')
 switch(a){
 case 'close':modal.close();return
 case 'Calendar':case 'Plan':case 'Logbook':page=a;break
 case 'today':cursor=today;break
 case 'prev':case 'next':{const d=date(cursor);d.setMonth(d.getMonth()+(a==='next'?1:-1),1);cursor=iso(d);break}
 case 'Month':case 'Agenda':view=a;break
 case 'pause':{
 const values=Object.fromEntries(new FormData($('#test')))
 localStorage.setItem(draftKey,JSON.stringify({draft,values}))
 modal.close();render();return}
 case 'resume':{
 const saved=JSON.parse(localStorage.getItem(draftKey))
 draft=saved.draft;assessment()
 for(const [name,value] of Object.entries(saved.values)){
 const el=$('#test').elements.namedItem(name)
 if(el)el.value=value
 }
 updateLoad();return}
 case 'discard':localStorage.removeItem(draftKey);render();return
 case 'setup':case 'retest':
 draft=structuredClone(data.p)
 if(data.sample){draft={...draft,start:today,tests:null,grade:'',band:false,boulder:false,board:null,angle:null,hang:false,ready:false,fingers:null}}
 return a==='setup'||!draft.tests||draft.tests.some(t=>t.area==null)?setup():assessment()
 case 'backsetup':return setup()
 case 'retestdraft':return assessment()
 case 'scheduleback':return schedule()
 case 'add':case 'day':return options(id||cursor)
 case 'open':return review(data.items.find(t=>t.id===id))
 case 'edit':editing.notes=$('#details').notes.value;editing.done=$('#details').done.checked;return edit()
 case 'extra':case 'regular':{
 const day=$('[name=pick]').value;if(!day)return
 editing={...workout(data.p,id,Math.max(0,week(day)),a==='extra'),day,id:crypto.randomUUID()};return edit()}
 case 'delete':return show('Delete this session?',btn('remove','Delete session','primary')+' '+btn('cancel','Cancel','outline'))
 case 'cancel':return review(editing)
 case 'remove':data.items=data.items.filter(t=>t.id!==editing.id);modal.close();save();return
 case 'privacy':return show('Privacy & installation','<p>Plans and notes stay in this browser profile. Anyone using this profile can see them. No account or cloud backup. Clearing site data removes your history.</p><p>On iPhone, open in Safari and use Share → Add to Home Screen. On Android, open in Chrome and use Install app or Add to Home screen. Install before entering data, since the home screen may have separate storage.</p><p>For adult recreational climbers. This self-assessment is a planning aid. Recovery estimates are suggestions. Seek qualified instruction before unfamiliar exercises.</p>'+btn('erase','Clear local data','outline'))
 case 'erase':return show('Erase all local training data?',btn('reset','Erase and return to sample','primary'))
 case 'reset':localStorage.removeItem(draftKey);localStorage.removeItem(key);location.reload();return
 }
 render()
 if(a==='today'&&view==='Agenda')$('.today')?.scrollIntoView({block:'center'})
}
document.ondragstart=e=>{const b=e.target.closest('.event');if(b)e.dataTransfer.setData('application/crux',b.dataset.act.slice(5))}
document.ondragover=e=>{if(e.target.closest('.cell'))e.preventDefault()}
document.ondrop=e=>{
 e.preventDefault()
 const day=e.target.closest('.cell')?.dataset.day,s=data.items.find(t=>t.id===e.dataTransfer.getData('application/crux'))
 if(day&&s){editing={...s,day};if(conflicts(data.items,editing).length)edit();else commit(editing)}
}

render()
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js')
