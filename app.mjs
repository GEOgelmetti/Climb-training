import {readPlan,restorePlan,sharePlan,activitySummary,watchWorkout,readActivityFit,periods,phaseAt,grades,repeatSeries,hasWall,eligible,canHang,fingerprint,boardName,rationale,iso,date,add,gap,end,tests,focus,areas,workout,generate,conflicts} from './engine.mjs'
const $=s=>document.querySelector(s), modal=$('dialog'),today=iso(new Date()),monday=s=>add(s,-((date(s).getDay()+6)%7))
const fmt=(s,o={month:'short',day:'numeric'})=>date(s).toLocaleDateString('en-US',o)
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const shared=window.cruxAccount
const prefix=shared?'crux.'+shared.profile+'.':''
const draftKey=prefix+'crux.assessment.2',key=prefix+'crux.planner.1',demo={goal:'Bouldering',level:'Regular',board:'Kilter Board',angle:25,hang:true,ready:true,fingers:{mass:70,delta:0,grip:'Open hand',edge:22,support:'Body weight',seconds:10,reserve:3,reps:5,repeatSetup:'Feet supported on the floor'},boulder:true,rope:false,band:true,start:add(monday(today),-28),months:3,days:3,extras:1,grade:'V3'}
demo.tests=tests(demo).map((t,i)=>({...t,score:[4,4][i]}))
let data=JSON.parse(localStorage.getItem(key)||'null')||{p:demo,items:generate(demo),sample:true}
let cursor=data.items.find(s=>s.results&&!s.done)?.day||(data.p.phases&&!phaseAt(data.p,today)?data.p.start:today),page='Calendar',view=matchMedia('(max-width:740px)').matches?'Agenda':'Month',draft,editing,timer
const icons={Library:'M4 4v16m5-16v16m4-16 6 16',custom:'M4 5h16v15H4z M8 3v5m8-5v5M7 13h10',test:'M4 12l5 5L20 5',hang:'M2 5h20v5H2z M6 10v5m4-5v7m4-7v7m4-7v5',board:'M3 3h18l-5 18H3z M7 7h2m4 1h2m-7 5h2m2 4h1',Calendar:'M3 6h18v15H3z M7 3v6m10-6v6M3 11h18',Plan:'M5 5h14v16H5z M9 3h6v4H9z M9 12h6m-6 4h4',Logbook:'M4 20V4h16v16z M8 4v16m3-11h6m-6 4h4',climb:'M1 20 9 5l4 7 3-5 7 13z M6 11l3 2 2-2',technique:'M12 2a10 10 0 1 0 .01 0M12 7a5 5 0 1 0 .01 0M12 12l9-10',strength:'M6 4v16m-3-13v10m15-13v16m3-13v10M6 12h12',mobility:'M4 20C0 7 10 6 21 3c0 12-6 20-17 17zm0 0L15 10',clock:'M12 2a10 10 0 1 0 .01 0M12 6v6l4 2',arrow:'M4 12h16m-6-6 6 6-6 6',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7'}
const icon=k=>'<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
const btn=(a,t,c='',extra='')=>`<button type="button" class="${c}" data-act="${a}" ${extra}>${t}</button>`
const types={custom:'Session',test:'Test',climb:'Climbing',technique:'Mixed',board:'Board',hang:'Hangboard',strength:'Off wall',mobility:'Recovery'}
const rest=s=>s.rest+' rest day'+(s.rest===1?'':'s')
const warning=s=>conflicts(data.items,s).length?'⚠ ':''
function serializePlan(value){
 // In the shared app, resolve each link from the signed-in feed instead of caching remote metrics.
 return JSON.stringify(value,shared?(_,v)=>v?.recording?.id?.startsWith('Strava-')?
  {...v,feedLink:v.recording.id,recording:undefined}:v:undefined)
}
function save(){try{localStorage.setItem(key,serializePlan(data))}catch{toast('Storage unavailable. Changes last only until reload.')}render()}
function toast(t){(modal.open?modal:document.body).append($("#toast"));clearTimeout(timer);$('#toast').textContent=t;timer=setTimeout(()=>$('#toast').textContent='',4500)}
function show(title,html){
 modal.classList.remove("builder");document.body.append($("#toast"));modal.innerHTML='<div class="row"><h2>'+title+'</h2>'+btn('close','×','close','aria-label="Close"')+'</div>'+html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 for(const panel of modal.querySelectorAll('.repLog'))drawReps(panel)
}
function render(){
 const {p,items,sample}=data
 items.sort((a,b)=>a.day.localeCompare(b.day))
 $('nav').innerHTML=['Calendar','Plan','Library','Logbook'].map(k=>btn(k,icon(k)+k,page===k?'active':'')).join('')
 const next=items.find(s=>s.playback&&!s.done)||items.find(s=>!s.done&&!s.unplanned&&s.day>=today),done=items.filter(s=>s.done),core=items.filter(s=>!s.optional&&!s.unplanned),count=core.filter(s=>s.done).length
 const plan=custom()?landing(p):`<section class="banner"><small>${sample?'Sample plan':'My plan'} &nbsp; / &nbsp; ${p.months} month${p.months===1?'':'s'}</small><h1>${p.goal}</h1><div>${areas[focus(p)]} focus &nbsp;·&nbsp; ${p.days} days/week</div>${btn(sample?'mod:newPlan':'setup', (sample?'Create new plan':'Edit my plan')+icon('arrow'),'white')}</section>`
 const summary=`<section class="next"><div class="row"><small>Up next</small><span>${next?next.day===today?'Today':fmt(next.day,{weekday:'short',month:'short',day:'numeric'}):''}</span></div>${next?`<h2><i class="${next.type}">${icon(next.type)}</i>${esc(next.name)}</h2><div class="meta">${icon('clock')} ${next.minutes} min &nbsp; · &nbsp; ${warning(next)+rest(next)} after</div>${btn('open:'+next.id,'View session '+icon('arrow'),'link')}`:'<h2>No upcoming sessions</h2>'+btn('add','Add a session','link')}</section>`
 $('main').innerHTML=page==='Library'?libraryPage():page==='Calendar'?calendarTabs()+'<div class="hero">'+plan+summary+'</div>'+(custom()?phaseBar():'')+calendar():page==='Plan'&&custom()?'<div class="hero">'+plan+summary+'</div>'+phaseBar()+'<section class="panel"><h2>'+count+' of '+core.length+' completed</h2><p>Select a block to open its dates. Tap a day to schedule one or more sessions or tests.</p>'+named('plans','My plans')+'</section>':page==='Plan'?`<div class="hero">${plan}<section class="next"><small>Plan progress</small><h2>${count} of ${core.length} sessions</h2><progress value="${count}" max="${core.length}"></progress><p>${fmt(p.start)} – ${fmt(add(end(p),-1))} · ${p.extras} optional/week</p></section></div>
 <section class="panel"><div class="row"><h2>Assessment</h2>${btn('retest','Edit test','outline')}</div><p>${p.level} · ${esc(p.grade)} · ${gear(p).join(', ')}</p>${report(p)}${p.tests.map(t=>'<article><b>'+esc(t.name)+' · '+t.score+'/5</b><p>'+esc(t.text)+'</p></article>').join('')}<p>${rationale(p)}</p>${(data.history||[]).map(t=>'<article><small>Previous plan · '+fmt(t.date,{dateStyle:'medium'})+'</small><p>'+esc(fingerprint(t.h))+'</p><p>'+esc(t.h.repeatSetup)+'</p></article>').join('')}</section>`:
 completedCalendar(done)
 $('main').insertAdjacentHTML('afterbegin','<div class="planline">'+named('plans','My plans ▾','link')+'<span>'+esc(sample?'Sample plan':labelPlan(p))+'</span>'+named('newPlan','＋ New plan','link')+'</div>')
 if(localStorage.getItem(draftKey))$('main').insertAdjacentHTML('afterbegin','<div class="row pending"><b>Assessment saved</b>'+btn('resume','Continue test','outline')+btn('discard','Discard','link')+'</div>')
 if(shared)$('main').insertAdjacentHTML('afterbegin','<div class="row">'+named('cloud','Strava · '+esc(shared.athlete),'link')+named('logout','Sign out','link')+'</div>')
 $('main').insertAdjacentHTML('beforeend','<footer>'+(shared?'Powered by Strava · ':'')+'Saved only in this browser · '+btn('privacy','Privacy & installation','link')+'</footer>')
}
function session(s){
 return btn('open:'+s.id,`<b>${s.done?'✓':icon(s.type)}${s.kind==='Test'?'Test · ':''}${esc(s.name)}</b><span>${s.done&&sumResults(s)?sumResults(s)+' · ':''}${warning(s)}${s.done?(s.actualMinutes??s.minutes):s.minutes}m · ${s.unplanned?'Unplanned':rest(s)}${s.optional?' · Optional':''}</span>`,'event '+s.type,'draggable="true"')
}
function calendar(){
 const past=page==='Logbook'
 let first=cursor.slice(0,8)+'01',d=date(first);d.setMonth(d.getMonth()+1)
 let from=monday(first),length=Math.ceil(gap(from,iso(d))/7)*7
 let cells=Array.from({length},(_,i)=>{
 const day=add(from,i),other=day.slice(0,7)!==first.slice(0,7),items=data.items.filter(s=>past?s.done&&completedDay(s)===day:!s.unplanned&&s.day===day)
 const phase=!past&&phaseAt(data.p,day)
 if(past&&day>today)return view==='Agenda'?'':'<div class="cell outside">'+date(day).getDate()+'</div>'
 if(view==='Agenda'&&(other||!past&&custom()&&!phase))return ''
 if(!past&&custom()&&!phase)return '<div class="cell outside">'+date(day).getDate()+'</div>'
 return `<div data-day="${day}" class="cell ${other?'other':''} ${day===today?'today':''}">${btn('day:'+day,(view==='Agenda'?fmt(day,{weekday:'short'})+' ':'')+date(day).getDate(),'num','aria-label="Add session on '+fmt(day)+'"')}${phase?'<span class="phaseTag tone'+phase.i%3+'">'+esc(phase.name)+'</span>':''}${items.map(session).join('')|| (view==='Agenda'?btn('day:'+day,past?'＋ Log session':'＋ Add session','empty'):'')}</div>`
 }).join('')
 return `<div class="toolbar"><h2>${fmt(cursor,{month:'long',year:'numeric'})}</h2><div class="controls">${btn('prev',icon('left'),'outline','aria-label="Previous month"')+btn('today','Today','outline')+btn('next',icon('right'),'outline','aria-label="Next month"')}</div><div class="switch">${['Month','Agenda'].map(x=>btn(x,x,view===x?'selected':'')).join('')}</div></div>
 <div class="legend">${Object.entries(types).filter(([k])=>custom()?['custom','test'].includes(k):!['custom','test'].includes(k)||data.items.some(s=>s.type===k)).map(([k,v])=>'<span class="'+k+'">'+v+'</span>').join('')}</div>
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
 show('Review your plan',form('create',`<p>${p.goal} · ${areas[focus(p)]} · ${items.length} sessions</p><p>${gear(p).join(' · ')}</p><h3>First four weeks</h3>${[0,1,2,3].map(w=>'<article><b>Week '+(w+1)+(w===3?' · Lighter':'')+'</b>'+items.slice(p.days*w,p.days*(w+1)).map(s=>'<p>'+fmt(s.day)+' · '+s.name+' · '+rest(s)+'</p>').join('')+'</article>').join('')}<p>${p.extras} optional sessions available per week. ${!hasWall(p)?'Home drills replace climbing because no wall is selected.':''}</p><p>Your current plan and its log remain in My plans.</p>`,'Start plan','scheduleback'))
}
const week=day=>Math.floor(gap(data.p.start,day)/7)
function options(day){
 if(page==='Logbook')return historyDay(day)
 selectedDay=day
 if(custom()){
 if(!phaseAt(data.p,day))return toast('Select a date in this plan.')
 return dayTools()
 }
 const {p,items}=data,w=week(day),left=p.extras-items.filter(s=>s.optional&&week(s.day)===w).length
 const available=day>=p.start&&day<end(p)&&left>0
 const list=['strength','mobility',...(p.boulder||p.rope?['climb','technique']:[]),...(p.board?['board']:[]),...(canHang(p)&&Math.max(0,w)%4!==3?['hang']:[])]
 show('Add session',field('pick','Training day',day,'date')+named('backDay','Custom sessions, tests & library','primary')+(clipboard?named('paste','Paste '+esc(clipboard.name)):'')+'<p>'+(available?left+' optional slots left this training week. Choose an easy extra or add a regular session.':'No optional slots for this date. Add a regular session or change your schedule.')+'</p>'+
 (available?'<h3>Optional sessions</h3>'+list.filter(k=>k!=='hang').map(k=>btn('extra:'+k,icon(k)+esc(workout(p,k,w,true).name),'choice '+k)).join(''):'')+'<h3>Regular session</h3>'+list.map(k=>btn('regular:'+k,icon(k)+types[k],'choice '+k)).join(''))
}
function review(s){
 editing=structuredClone(s)
 const next=data.items.find(t=>t.id!==s.id&&t.day>=s.day&&t.rest)
 show(esc(s.name),form('details',`<div class="tools">${(!s.done?named('run',s.playback?'▶ Resume':'▶ Play','primary'):'')+named('register',s.done?'Edit actuals':'Register as done',s.done?'primary':'outline')+named('copy','Copy')+named('repeat','Repeat')+named('store','Save to library')}</div><p>${s.optional?'Optional · ':''}${esc(s.venue)} · ${s.minutes} min · ${fmt(s.day,{dateStyle:'medium'})}</p>
 ${!s.done&&!s.results?named('modify','Edit sets, reps & intensity','outline'):''}
 ${activityLine(s.recording)}${heartReport(s)}
 <details><summary>Watch workout</summary><p>Generic FIT for compatible Garmin devices. Time targets become timed steps. Other exercises advance manually. Device displays may shorten cues. Use the instructions below for Suunto App.</p>${named('watchFile','Download workout FIT')}</details>
 <article><b>${rest(s)} recommended after</b><p>${s.rest?'Next training from '+fmt(add(s.day,s.rest+1))+'. ':'Easy recovery only. '}${next?'Currently '+Math.max(0,gap(s.day,next.day)-1)+' full days before '+esc(next.name)+'.':''}</p>${conflictText(s)}</article>
 ${s.done||s.results?exercises(s).map((e,i)=>comparison(e,i)).join(''):s.sections?moduleDetails(s):s.blocks.map((b,i)=>'<article><b>'+(i+1)+'</b> &nbsp; '+esc(b)+'</article>').join('')}
 <p>Rest longer if needed. Stop for pain or loss of control.</p>
 <label>Session notes<textarea name="notes">${esc(s.notes)}</textarea></label>
 <input name="done" type="hidden" value="${s.done?'yes':''}">
 ${s.sections||s.results?'<div class="tools">'+named('move','Move')+'</div>':btn('edit','Edit or move','outline')} ${btn('delete','Delete','danger')}`,'Save session'))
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
 if(!s.unplanned&&custom()&&!phaseAt(data.p,s.day))return toast('Select a date inside this plan.')
 if(!custom()&&s.optional&&(s.day<data.p.start||s.day>=end(data.p)||data.items.filter(t=>t.id!==s.id&&t.optional&&week(t.day)===week(s.day)).length>=data.p.extras)){
 toast('Choose a date in the plan with a free optional slot.');return
 }
 data.items=data.items.filter(t=>t.id!==s.id);data.items.push(s)
 cursor=page==='Logbook'?completedDay(s):s.day;modal.close();save()
 if(conflicts(data.items,s).length)toast('Short recovery gap. Check the flagged sessions.')
}
modal.oninput=event=>{
 updateRepLog(event.target)
 if($('#modPlan'))phaseCount()
 if($('#modRepeat'))previewRepeat()
 updateLoad()
}
modal.onchange=e=>{
 if(e.target.id==='planInput')return loadPlanFile(e.target)
 if(e.target.id==='recording')return loadRecording(e.target)
 if(e.target.name==='completedOn'&&$('#matches'))$('#matches').outerHTML=matchPicker(editing,e.target.value)
 if($('#modBuild')&&e.target.name.startsWith('unit')){
 const k=e.target.name.slice(4),unit=e.target.value
 $('#target'+k).innerHTML=intensity({unit:unit==='Reps only'?'':unit,value:unit==='French grade'?'6a':''},k)
 }
 if($('#modRepeat'))previewRepeat()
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
 case 'receive':return receivePlan(v)
 case 'activity':return logRecording(v)
 case 'modPlan':return planSave()
 case 'modBuild':return saveBuild()
 case 'modMove':return commit({...editing,day:v.day})
 case 'modRun':return playerSave(v)
 case 'register':return recordDone(v)
 case 'pairSync':return pairSync(v)
 case 'modRepeat':previewRepeat();if(repeatDraft){data.items.push(...repeatDraft);modal.close();save();toast(repeatDraft.length+' repeats added.')}return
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
 localStorage.removeItem(draftKey);switchPlan({p,history,items:custom()?generate(p):[...past,...generate(p).filter(s=>!past.some(t=>t.day===s.day))]});break}
 case 'details':commit({...editing,notes:v.notes});break
 case 'editor':commit({...editing,...v,minutes:+v.minutes,rest:+v.rest,blocks:v.blocks.split('\n').filter(Boolean)});break
 }
}
document.onclick=e=>{
 const b=e.target.closest('[data-act]')
 if(!b){
 const cell=e.target.closest('[data-day]')
 if(cell&&!modal.open)options(cell.dataset.day)
 return
 }
 if(b.dataset.act.startsWith('mod:'))return moduleClick(...b.dataset.act.split(':').slice(1))
 const [a,id]=b.dataset.act.split(':')
 switch(a){
 case 'close':if($('#player'))return pausePlay();modal.close();return
 case 'Calendar':case 'Library':case 'Plan':case 'Logbook':page=a;if(page==='Logbook')cursor=today;else if(cursor<data.p.start||cursor>finish())cursor=data.p.start;break
 case 'today':cursor=page!=='Logbook'&&custom()&&!phaseAt(data.p,today)?data.p.start:today;break
 case 'prev':case 'next':{const d=date(cursor);d.setMonth(d.getMonth()+(a==='next'?1:-1),1);cursor=iso(d);if(page!=='Logbook'&&custom())cursor=cursor<data.p.start?data.p.start:cursor>finish()?finish():cursor;break}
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
 draft=structuredClone(custom()?demo:data.p)
 if(data.sample||custom()){draft={...draft,start:today,tests:null,grade:'',band:false,boulder:false,board:null,angle:null,hang:false,ready:false,fingers:null}}
 return a==='setup'||!draft.tests||draft.tests.some(t=>t.area==null)?setup():assessment()
 case 'backsetup':return setup()
 case 'retestdraft':return assessment()
 case 'scheduleback':return schedule()
 case 'add':case 'day':return options(id||(page==='Logbook'?today:cursor))
 case 'open':return review(data.items.find(t=>t.id===id))
 case 'edit':editing.notes=$('#details').notes.value;editing.done=$('#details').done.value==='yes';return edit()
 case 'extra':case 'regular':{
 const day=$('[name=pick]').value;if(!day)return
 editing={...workout(data.p,id,Math.max(0,week(day)),a==='extra'),day,id:crypto.randomUUID()};return edit()}
 case 'delete':return show('Delete this session?',btn('remove','Delete session','primary')+' '+btn('cancel','Cancel','outline'))
 case 'cancel':return review(editing)
 case 'remove':data.items=data.items.filter(t=>t.id!==editing.id);modal.close();save();return
 case 'privacy':return show('Privacy & installation','<p>Plans and notes stay in this browser profile. Optional sync stores provider tokens and recent activity summaries in your private Worker. Anyone using this profile can see your data. No automatic plan backup. Clearing site data removes your history.</p><p>On iPhone, open in Safari and use Share → Add to Home Screen. On Android, open in Chrome and use Install app or Add to Home screen. Install before entering data, since the home screen may have separate storage.</p><p>For adult recreational climbers. This self-assessment is a planning aid. Recovery estimates are suggestions. Seek qualified instruction before unfamiliar exercises.</p>'+btn('erase','Clear local data','outline'))
 case 'erase':return show('Erase all local training data?',btn('reset','Erase and return to sample','primary'))
 case 'reset':localStorage.removeItem(syncKey);localStorage.removeItem(draftKey);localStorage.removeItem(key);location.reload();return
 }
 render()
 if(a==='today'&&view==='Agenda')$('.today')?.scrollIntoView({block:'center'})
}
document.ondragstart=e=>{const b=e.target.closest('.event');if(b)e.dataTransfer.setData('application/crux',b.dataset.act.slice(5))}
document.ondragover=e=>{if(e.target.closest('.cell'))e.preventDefault()}
document.ondrop=e=>{
 e.preventDefault()
 const day=e.target.closest('.cell')?.dataset.day,s=data.items.find(t=>t.id===e.dataTransfer.getData('application/crux'))
 if(page!=='Logbook'&&day&&s){editing={...s,day};if(conflicts(data.items,editing).length&&!editing.sections)edit();else commit(editing)}
}

const uid=()=>crypto.randomUUID()
const clone=x=>structuredClone(x)
const custom=()=>!!data.p.phases
const library=()=>data.library??={sessions:[],tests:[],sections:[],exercises:[]}
const finish=()=>custom()?periods(data.p).at(-1).finish:add(end(data.p),-1)
const labelPlan=p=>p.title||p.goal
const named=(action,title,css='outline',extra='')=>btn('mod:'+action,title,css,extra)
const lineDate=d=>fmt(d,{day:'numeric',month:'short',year:'numeric'})
const dataOf=f=>Object.fromEntries(new FormData(f))
const numberField=(key,name,value,min=0,max=9999,step=1)=>field(key,name,value,'number','min="'+min+'" max="'+max+'" step="'+step+'"')
const loadLabel=e=>e.unit?e.value+({'Weight':' kg','Time':' s','French grade':''}[e.unit]):''
const labelValue=e=>[e.sets!=null||e.reps!=null?(e.sets??1)+' × '+(e.reps??1)+((e.reps??1)===1?' rep':' reps'):'',loadLabel(e)].filter(Boolean).join(' · ')||'As described'
const recoveryLabel=e=>e.sets==null?e.recovery+' s rest':(e.repRest?e.repRest+' s between reps · ':'')+e.recovery+' s '+(e.sets>1?'between sets':'after exercise')
const flat=s=>s.sections.flatMap(b=>b.exercises.map(e=>({...e,section:b.name})))
const sumResults=s=>s.results?.length?Math.round(s.results.reduce((n,r)=>n+Number(r?.percent||0),0)/s.results.length)+'%':''
const unitChoices=['Weight','Time','French grade','Reps only']
let composer,selectedDay,libraryTab='sessions',planDraft,sourceSession,runStep=0,clipboard,repeatDraft
function stash(kind,item){
 const list=library()[kind],key=JSON.stringify(item)
 if(!list.some(t=>JSON.stringify(t)===key))list.unshift(clone(item))
}
function guidedBlocks(s){
 const parts=[]
 for(const [i,text] of s.blocks.entries()){
  const warm=i===0&&text.startsWith('Warm up')
  const cool=/^Cool down|^Finish with/.test(text)
  const section=warm?'Warm-up':cool?'Cool-down':'Main'
  const e={name:'Step '+(i+1),description:text,unit:'',value:'',recovery:0}
  const repeat=text.match(/^(\d+) sets of (\d+) repeats · (\d+) s on \/ (\d+) s off/)
  const hang=text.match(/^(\d+) × (\d+) s · Rest (\d+) min/)
  const minutes=text.match(/^Warm up (?:for |· )(\d+)/)
  if(repeat)Object.assign(e,{name:'Repeaters',unit:'Time',sets:+repeat[1],reps:+repeat[2],value:+repeat[3],repRest:+repeat[4],recovery:180})
  else if(hang)Object.assign(e,{name:'Hangs',unit:'Time',sets:+hang[1],reps:1,value:+hang[2],repRest:0,recovery:60*hang[3]})
  else if(minutes)Object.assign(e,{name:'Warm-up',unit:'Time',sets:1,reps:1,value:60*minutes[1],repRest:0})
  if(parts.at(-1)?.name!==section)parts.push({name:section,exercises:[]})
  parts.at(-1).exercises.push(e)
 }
 return parts
}
function baseSession(s){
 const sections=s.sections||guidedBlocks(s)
 return clone({name:s.name,kind:s.kind||'Session',minutes:s.minutes,rest:s.rest,venue:s.venue,sections})
}
function remember(s){
 const t=baseSession(s)
 for(const b of t.sections){
  for(const e of b.exercises)stash('exercises',e)
  stash('sections',b)
 }
 stash(t.kind==='Test'?'tests':'sessions',t)
}
function occurrence(s,day){
 return {...baseSession(s),type:s.kind==='Test'?'test':'custom',id:uid(),day,done:false,notes:'',optional:false}
}
function switchPlan(next){
 const {library,archive=[],...old}=data
 if(!old.sample||old.items.some(s=>s.sections||s.done||s.results))archive.unshift(old)
 data={...next,library,archive}
 cursor=data.p.start
 page='Calendar';modal.close();save()
}
function landing(p){
 return '<section class="banner"><small>Custom plan · '+p.length+' days</small><h1>'+esc(p.title)+'</h1><div>'+lineDate(p.start)+' – '+lineDate(finish())+'</div>'+named('manage','Edit blocks','white')+' '+named('duplicate','Reuse plan','white')+'</section>'
}
function phaseBar(){
 return '<div class="phases">'+periods(data.p).map(b=>named('phase:'+b.i,'<small>Block '+(b.i+1)+'</small><strong>'+esc(b.name)+'</strong><span>'+fmt(b.start)+' – '+fmt(b.finish)+'</span>',phaseAt(data.p,cursor)?.i===b.i?'current':'outline')).join('')+'</div>'
}
let transfer
const plans=()=>[data,...data.archive||[]]
function planMenu(){
 show('My plans','<div class="tools">'+named('newPlan','＋ New plan','primary')+named('importPlan','Import plan')+named('devices','Watch & Strava')+'</div><p>Plans are stored on this device. Your library stays available across plans.</p>'+
 plans().map(({p,sample,items},i)=>'<article><small>'+(i?'Saved plan':'Active plan')+'</small><h3>'+esc(labelPlan(p))+(sample?' · Sample':'')+'</h3><p>'+lineDate(p.start)+' · '+items.length+' sessions</p><div class="tools">'+(i?named('switch:'+(i-1),'Open plan'):'')+named('exportPlan:'+i,'Share / export')+named('restart:'+i,'Recreate')+(!sample||items.some(s=>s.done||s.sections)?named('drop:'+i,'Delete','danger'):'')+'</div></article>').join(''))
}
function removePlan(i){
 const list=plans(),library=data.library
 list.splice(i,1)
 const next=list.shift()||{p:demo,items:generate(demo),sample:true}
 data={...next,library,archive:list}
 clipboard=null;transfer=null;editing=null
 cursor=data.sample?today:data.p.start;page='Calendar'
 modal.close();save()
 if(data.sample&&!list.length)moduleClick('newPlan')
 else planMenu()
}
function download(file){
 const url=URL.createObjectURL(file),a=document.createElement('a')
 a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function safeFileName(name){
 return name.replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,55)||'training'
}
function previewPlanFile(t){
 return '<p>'+esc(t.title)+' · '+t.sessions.length+' sessions · '+t.phases.reduce((n,b)=>n+b.days,0)+' days</p><p>'+t.phases.map(b=>esc(b.name)+' ('+b.days+' d)').join(' · ')+'</p><details><summary>Review contents</summary><div class="scroll">'+t.sessions.map(s=>'<article><b>Day '+(s.offset+1)+' · '+esc(s.name)+'</b><p>'+esc(s.venue)+'</p>'+moduleDetails(s)+'</article>').join('')+'</div></details>'
}
function prepareTransfer(i,share){
 try{
  const original=plans()[i]
  transfer=sharePlan(original,share)
  if(!share)return importPreview(true)
  const file=planFile()
  if(file.size>3000000)throw Error('Plan too large. Shorten it before sharing.')
  const omitted=original.items.length-transfer.sessions.length
  show('Share plan',previewPlanFile(transfer)+'<p>Includes dates, locations, exercise text and targets. Review these for personal details. Logs, completion, watch data and the assessment profile are excluded.</p>'+
   (omitted?'<p>'+omitted+' entries outside the plan dates excluded.</p>':'')+
   '<div class="tools">'+named('downloadPlan','Download JSON','primary')+(navigator.canShare?.({files:[file]})?named('sharePlan','Share file'):'')+'</div><p>Friends can open My plans → Import plan and choose this file.</p>')
 }catch(err){toast(err.message)}
}
const planFile=()=>new File([JSON.stringify(transfer)],safeFileName(transfer.title)+'.crux.json',{type:'application/json'})
async function shareFile(){
 try{await navigator.share({files:[planFile()]})}catch(err){if(err.name!=='AbortError')toast('Use Download JSON and send the file manually.')}
}
async function loadPlanFile(input){
 const file=input.files[0]
 if(!file)return
 try{
  if(file.size>3000000)throw Error()
  const plan=readPlan(JSON.parse(await file.text()))
  if(input.isConnected&&modal.open){transfer=plan;importPreview(false)}
 }catch{input.value='';toast('Select a valid Crux plan JSON file up to 3 MB.')}
}
function importPreview(recreate){
 show(recreate?'Recreate plan':'Import plan',form('receive',previewPlanFile(transfer)+
 '<p>Creates an editable custom plan with fresh sessions. The original stays in My plans.</p>'+
 field('title','Plan name',transfer.title,'text','maxlength="70"')+
 field('start','Start date',today,'date','min="2000-01-01" max="2099-12-31"'),recreate?'Create fresh copy':'Import as new plan'))
}
function receivePlan(v){
 try{
  const plan=restorePlan(transfer,v.start,v.title)
  const old=data
  const {library,archive=[],...current}=old
  const next={...plan,library,archive:current.sample&&!current.items.some(s=>s.done||s.sections)?archive:[current,...archive]}
  try{localStorage.setItem(key,serializePlan(next))}catch{return toast('Storage full. Your existing plan is unchanged.')}
  data=next;transfer=null;page='Calendar';cursor=plan.p.start
  modal.close();render();toast('Plan ready. Save any session to your library to reuse it.')
 }catch{toast('Check the plan name and start date.')}
}
let monitor=null
function hrTools(){
 if(!navigator.bluetooth?.requestDevice)return '<p>Live heart rate unavailable in this browser. Import a watch recording from Logbook instead.</p>'
 return '<div class="tools">'+named('connectHR',monitor?'Disconnect watch':'Connect heart rate')+'<span id="pulse" role="status">'+(monitor?'Listening…':'')+'</span></div><p>Enable Bluetooth heart rate broadcast on your Garmin or Suunto watch. Readings are saved locally with this session. Keep the screen open.</p>'
}
function disconnectHR(){
 const state=monitor
 monitor=null
 if(state){
  state.device?.removeEventListener('gattserverdisconnected',disconnectHR)
  state.signal?.removeEventListener('characteristicvaluechanged',onPulse)
  state.device?.gatt?.disconnect()
 }
 const btn=$('[data-act="mod:connectHR"]')
 if(btn)btn.textContent='Connect heart rate'
 if($('#pulse'))$('#pulse').textContent=''
}
function onPulse(event){
 if(!monitor||monitor.signal!==event.target||!modal.open||!$('#player'))return
 const raw=event.target.value
 if(!raw?.byteLength)return
 const wide=raw.getUint8(0)&1
 if(raw.byteLength<(wide?3:2))return
 const bpm=wide?raw.getUint16(1,true):raw.getUint8(1)
 if(!bpm||bpm>254)return
 $('#pulse').textContent=bpm+' bpm'
 const samples=editing.pulse??=[]
 const now=Date.now()
 if(samples.length>=5000){disconnectHR();toast('Recording limit reached. Save this session.');return}
 if(!samples.length||now-samples.at(-1)[0]>=5000)samples.push([now,bpm])
}
async function connectHR(){
 if(monitor)return disconnectHR()
 const current={}
 monitor=current
 $('#pulse').textContent='Connecting…'
 try{
  const device=await navigator.bluetooth.requestDevice({filters:[{services:['heart_rate']}]})
  if(current!==monitor)return
  current.device=device
  device.addEventListener('gattserverdisconnected',disconnectHR)
  const server=await device.gatt.connect()
  if(current!==monitor){device.gatt.disconnect();return}
  const service=await server.getPrimaryService('heart_rate')
  const signal=await service.getCharacteristic('heart_rate_measurement')
  if(current!==monitor)return
  current.signal=signal
  signal.addEventListener('characteristicvaluechanged',onPulse)
  await signal.startNotifications()
  if(current!==monitor)return
  $('[data-act="mod:connectHR"]').textContent='Disconnect watch'
  $('#pulse').textContent='Waiting for heart rate…'
 }catch(err){
  if(current!==monitor)return
  disconnectHR()
  if(err.name!=='NotFoundError')toast('Could not connect. Check Bluetooth and heart rate broadcast, or import a recording.')
 }
}
function heartReport(s){
 if(!s.pulse?.length)return ''
 const mean=Math.round(s.pulse.reduce((n,x)=>n+x[1],0)/s.pulse.length)
 return '<article><b>Watch · '+mean+' bpm average</b><p>'+s.pulse.length+' heart rate readings</p>'+
 (s.pulse.length>=2?named('tcx','Download recorded TCX')+'<p>Includes timestamps and heart rate from first to last reading, including gaps. '+linkOut('https://www.strava.com/upload/select','Upload to Strava')+'. Check privacy and avoid duplicate uploads.</p>':'')+'</article>'
}
function recordedTCX(){
 const points=editing.pulse
 const time=t=>new Date(t).toISOString()
 const start=time(points[0][0])
 const duration=(points.at(-1)[0]-points[0][0])/1000
 const track=points.map(([t,bpm])=>'<Trackpoint><Time>'+time(t)+'</Time><HeartRateBpm><Value>'+bpm+'</Value></HeartRateBpm></Trackpoint>').join('')
 const xml='<?xml version="1.0" encoding="UTF-8"?><TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity Sport="Other"><Id>'+start+'</Id><Lap StartTime="'+start+'"><TotalTimeSeconds>'+duration+'</TotalTimeSeconds><DistanceMeters>0</DistanceMeters><Calories>0</Calories><Intensity>Active</Intensity><TriggerMethod>Manual</TriggerMethod><Track>'+track+'</Track></Lap></Activity></Activities></TrainingCenterDatabase>'
 download(new File([xml],safeFileName(editing.name)+'.tcx',{type:'application/xml'}))
}
modal.addEventListener('close',disconnectHR)
let recording
const linkOut=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+label+' ↗</a>'
function deviceMenu(){
 show('Watch & Strava',named('cloud','Automatic sync','primary')+'<p>Start a session and select Connect heart rate for compatible Bluetooth watches and browsers. For file transfers, use the options below. Use Automatic sync to pair a private backend.</p>'+
 '<article><h3>Import a recorded activity</h3><p>Choose an unzipped FIT, TCX or timestamped GPX file. Only the time, duration and available heart rate and calorie summaries are kept. GPS tracks stay out of your log.</p>'+
 '<label>Recorded with<select id="provider"><option>Garmin</option><option>Suunto</option><option>Strava</option></select></label><label>Activity file<input id="recording" type="file" accept=".fit,.tcx,.gpx"></label></article>'+
 '<article><h3>Garmin</h3><p>Export the original recording from Garmin Connect. To take a plan to a compatible watch, open a session and download its workout FIT. Model support varies.</p>'+linkOut('https://support.strava.com/en-us/articles/15401903-garmin-and-strava','Garmin → Strava setup')+'</article>'+
 '<article><h3>Suunto</h3><p>Export a workout as FIT in Suunto App. Use the session steps in Crux to create a structured workout in Suunto App, then sync your watch.</p>'+linkOut('https://www.suunto.com/Support/faq-articles/suunto-app/how-can-i-create-structured-workouts-with-suunto-app/','Build a Suunto workout')+'<p>'+linkOut('https://support.strava.com/en-us/articles/15401781-suunto-app-and-strava','Suunto → Strava setup')+'</p></article>'+
 '<article><h3>Strava</h3><p>'+linkOut('https://support.strava.com/en-us/articles/15401919-how-do-i-export-my-strava-data','Export an activity')+' to import here. For uploads, use the actual recording from your watch. Planned workouts contain no recorded activity.</p>'+linkOut('https://www.strava.com/upload/select','Upload recording to Strava')+'</article>')
}
function readTrack(bytes){
 const content=new TextDecoder().decode(bytes)
 if(/<!DOCTYPE|<!ENTITY/i.test(content))throw Error()
 const doc=new DOMParser().parseFromString(content,'application/xml')
 const get=(el,name)=>el.getElementsByTagNameNS('*',name)
 const value=(el,name)=>get(el,name)[0]?.textContent
 const gpx=doc.documentElement.localName==='gpx'
 if(get(doc,'parsererror').length||(!gpx&&get(doc,'Activity').length!==1))throw Error()
 const laps=Array.from(get(doc,'Lap'))
 const points=get(doc,gpx?'trkpt':'Trackpoint')
 let first=Infinity,last=-Infinity,sum=0,count=0
 for(const pt of points){
  const time=Date.parse(value(pt,gpx?'time':'Time'))
  if(Number.isFinite(time)){first=Math.min(first,time);last=Math.max(last,time)}
  const hr=Number(value(pt,gpx?'hr':'HeartRateBpm'))
  if(hr>0&&hr<255){sum+=hr;count++}
 }
 const start=Number.isFinite(first)?first:Date.parse(laps[0]?.getAttribute('StartTime')||value(doc,'Id'))
 const total=name=>laps.reduce((n,lap)=>n+Number(value(lap,name)||0),0)
 return activitySummary(start,total('TotalTimeSeconds')||(last-first)/1000,sum/count,total('Calories'))
}
const activityLine=r=>r?'<p class="result">'+esc(r.provider)+' · '+lineDate(r.day)+' · '+Math.round(r.seconds/60)+' min'+(r.bpm?' · '+r.bpm+' bpm avg':'')+(r.calories?' · '+r.calories+' kcal':'')+'</p>':''
async function loadRecording(input){
 const file=input.files[0],provider=$('#provider').value
 if(!file)return
 try{
  if(file.size>25000000||!file.name.match(/\.(fit|tcx|gpx)$/i))throw Error()
  const bytes=new Uint8Array(await file.arrayBuffer())
  if(!input.isConnected||!modal.open)return
  recording={provider,...(file.name.toLowerCase().endsWith('.fit')?readActivityFit(bytes):readTrack(bytes))}
  if(plans().some(plan=>plan.items.some(s=>s.recording?.start===recording.start)))return toast('This recording is already logged.')
  const matches=data.items.filter(s=>s.day===recording.day&&!s.recording)
  show('Review recording',form('activity',activityLine(recording)+'<p>'+esc(new Date(recording.start).toLocaleTimeString())+' local time. Attaching marks the selected session complete and keeps your notes.</p>'+
   '<label>Link to session<select name="match"><option value="">New log entry</option>'+matches.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.name)+'</option>').join('')+'</select></label>'+
   field('name','Name for a new entry',provider+' activity','text','maxlength="90"')+
   field('day','Date for a new entry',recording.day,'date')+
   '<p>Recordings without a match go to the completed calendar.</p>','Save to logbook'))
 }catch{input.value='';toast('Choose a valid single activity FIT, TCX or timed GPX up to 25 MB.')}
}
function logRecording(v){
 const match=data.items.find(s=>s.id===v.match)
 const s=match?clone(match):{day:v.day,name:v.name,minutes:Math.max(1,Math.round(recording.seconds/60)),type:'climb',id:uid(),venue:recording.provider,blocks:['Recorded activity'],notes:'',rest:1}
 if(!match)s.unplanned=true
 s.recording=recording;s.done=true;s.actualMinutes=Math.max(1,Math.round(recording.seconds/60));s.completedOn=match?recording.day:v.day
 page='Logbook';commit(s)
}
function exportWatch(){
 try{
  const fit=watchWorkout(baseSession(editing))
  download(new File([fit],safeFileName(editing.name)+'.fit',{type:'application/octet-stream'}))
 }catch(err){toast(err.message)}
}
function planEditor(){
 const p=planDraft
 show(p.edit?'Edit plan':p.duplicate?'Reuse plan':'Build a custom plan',form('modPlan',
 field('title','Plan name',p.title,'text','maxlength="70" placeholder="Spring project"')+'<div class="pair">'+field('start','Start date',p.start,'date','min="2000-01-01" max="2099-12-31"')+numberField('length','Plan length · days',p.length,1,1095)+'</div><h3>Training blocks</h3><div id="phaseList">'+p.phases.map((b,i)=>'<div class="phaseEdit">'+field('phase'+i,'Block '+(i+1),b.name,'text','maxlength="55"')+numberField('days'+i,'Days',b.days,1,1095)+(p.phases.length>1?named('cutPhase:'+i,'×','danger','aria-label="Remove block"'):'')+'</div>').join('')+'</div>'+named('morePhase','＋ Add block')+'<p id="remaining"></p><p>'+(p.duplicate?'Copies sessions and tests at the same offsets from the new start, without results or notes. Dates beyond the new plan are skipped.':'Dates run consecutively. Sessions stay on their original dates when you edit blocks.')+'</p>',p.edit?'Save blocks':'Open calendar'))
 phaseCount()
}
function collectPhases(){
 const v=dataOf($('#modPlan'))
 Object.assign(planDraft,{title:v.title,start:v.start,length:+v.length,phases:planDraft.phases.map((_,i)=>({name:v['phase'+i],days:+v['days'+i]}))})
 return planDraft.length-planDraft.phases.reduce((n,b)=>n+b.days,0)
}
function phaseCount(){
 const n=collectPhases()
 $('#remaining').textContent=n>0?n+' days left to assign':n<0?(-n)+' days over plan length':'All days assigned'
}
function planSave(){
 if(collectPhases()!==0)return toast('Match block lengths to the plan length.')
 const {edit,duplicate,...p}=planDraft
 if(!p.title.trim()||p.phases.some(b=>!b.name.trim()))return toast('Name the plan and all blocks.')
 if(edit){
  if(data.items.some(s=>!s.unplanned&&!phaseAt(p,s.day)))return toast('Move sessions inside the new dates before shortening the plan.')
  data.p=p;cursor=p.start;modal.close();save()
 }else{
  const items=duplicate?data.items.filter(s=>!s.unplanned).map(s=>occurrence(s,add(p.start,gap(data.p.start,s.day)))).filter(t=>phaseAt(p,t.day)):[]
  switchPlan({p,items})
 }
}
function libraryPage(){
 const list=library()[libraryTab]
 return '<section class="panel"><div class="row"><h1>Library</h1>'+named('build','＋ Session','primary')+'</div><p>Saved on this device across plans. Reusing an item makes an independent copy.</p><div class="pills">'+Object.keys(library()).map(k=>named('tab:'+k,k+' · '+library()[k].length,k===libraryTab?'active':'outline')).join('')+'</div><div class="cards">'+list.map((t,i)=>'<article><small>'+esc(summaryOf(t))+'</small><h3>'+esc(t.name)+'</h3><p>'+esc(t.description||t.exercises?.map(e=>e.name).join(' · ')||t.sections?.map(b=>b.name).join(' · '))+'</p>'+named('libUse:'+i,'Use copy')+named('forget:'+i,'Remove','danger')+'</article>').join('')+'</div>'+(list.length?'':'<p>Build a session or test to save its sections and exercises here.</p>')+named('buildTest','＋ New test')+'</section>'
}
function summaryOf(t){
 return t.sections?t.minutes+' min · '+flat(t).length+' exercises':t.exercises?t.exercises.length+' exercises':labelValue(t)+' · '+t.recovery+' s rest'
}
function picker(kind,where){
 const list=library()[kind]
 show('Saved '+kind,'<p>Select a copy to customise.</p>'+list.map((t,i)=>named('pick:'+kind+':'+where+':'+i,'<b>'+esc(t.name)+'</b><span>'+esc(summaryOf(t))+'</span>','pick')).join('')+(list.length?'':'<p>No saved '+kind+' yet.</p>')+(where==='day'&&kind==='sessions'?named('build','＋ New session'):'')+named(where==='day'?(page==='Logbook'?'pastDay':'backDay'):'compose','Back'))
}
function dayTools(){
 const phase=phaseAt(data.p,selectedDay)
 show('Add to '+fmt(selectedDay),'<p>'+esc(phase?.name||labelPlan(data.p))+' · '+lineDate(selectedDay)+'</p><div class="tools">'+named('build','＋ New session','primary')+named('buildTest','＋ New test')+named('which:sessions:day','Saved sessions')+named('which:tests:day','Saved tests')+(clipboard?named('paste','Paste '+esc(clipboard.name)):'')+'</div>'+data.items.filter(s=>s.day===selectedDay).map(session).join(''))
}
function startBuild(t,existing=false){
 composer=t?baseSession(t):{kind:'Session',name:'',minutes:60,rest:1,venue:'Gym',sections:['Warm-up','Main','Cool-down'].map(name=>({name,exercises:[]}))}
 composer.day=selectedDay||cursor
 if(existing)composer.original=t
 composer.unplanned=!!t?.unplanned||(!existing&&page==='Logbook')
}
const exerciseBlank=()=>({name:'',description:'',sets:1,reps:1,repRest:0,unit:'Weight',value:'',recovery:90})
function intensity(e,i){
 return e.unit==='French grade'?select('value'+i,'Target grade',grades,e.value||'6a'):e.unit?numberField('value'+i,e.unit==='Time'?'Seconds per rep':'Weight (kg)',e.value,0,1000000,0.01):''
}
function exerciseEditor(e,i,j){
 const k=i+'_'+j
 return '<div class="drill"><div class="row"><small>Exercise '+(j+1)+'</small>'+arrows('ex',i,j)+'</div>'+
 field('exercise'+k,'Exercise name',e.name,'text','maxlength="100"')+
 '<label>Description<textarea name="desc'+k+'" placeholder="Movement cues, equipment or variations…">'+esc(e.description)+'</textarea></label>'+
 '<h3>Sets & repetitions</h3><div class="pair">'+numberField('sets'+k,'Sets',e.sets??1,1)+numberField('reps'+k,'Reps per set',e.reps??1,1)+'</div>'+
 '<div class="pair">'+select('unit'+k,'Intensity',unitChoices,e.unit||'Reps only')+'<div id="target'+k+'">'+intensity(e,k)+'</div></div>'+
 '<div class="pair">'+numberField('repRest'+k,'Rest per rep (s)',e.repRest??0,0,86400)+numberField('rest'+k,'Rest per set (s)',e.recovery,0,86400)+'</div></div>'
}
function arrows(kind,i,j){
 const key=kind+':'+i+(j==null?'':':'+j)
 return '<div class="steps">'+named('up:'+key,'↑','','aria-label="Move up"')+named('down:'+key,'↓','','aria-label="Move down"')+named('cut:'+key,'×','danger','aria-label="Remove"')+'</div>'
}
function compose(){
 const s=composer
 show((s.original?'Edit ':'Build ')+s.kind.toLowerCase(),form('modBuild',
 field('title',s.kind+' name',s.name,'text','maxlength="90" placeholder="Finger strength"')+
 field('day',s.unplanned?'Completed on':'Calendar date',s.day,'date',s.unplanned?'max="'+today+'"':custom()?'min="'+data.p.start+'" max="'+finish()+'"':'')+
 '<div class="pair">'+numberField('minutes','Minutes',s.minutes,1,1440)+numberField('rest','Full rest days',s.rest,0,30)+'</div>'+field('venue','Location',s.venue)+
 '<p>Rename or reorder any section. Empty sections are skipped.</p>'+
 s.sections.map((b,i)=>'<section id="part'+i+'" class="part"><div class="row"><small>Section '+(i+1)+'</small>'+arrows('part',i)+'</div>'+field('part'+i,'Section name',b.name,'text','maxlength="75"')+b.exercises.map((e,j)=>exerciseEditor(e,i,j)).join('')+'<div class="tools">'+named('exercise:'+i,'＋ Exercise')+named('which:exercises:'+i,'Reuse exercise','link')+'</div></section>').join('')+
 '<div class="tools">'+named('section','＋ Section')+named('which:sections:all','Reuse section','link')+'</div><p>Saving adds reusable copies to your library. Future edits leave other dates unchanged.</p>'+(!s.original?named('only','Save to library only'):''),
 s.unplanned?'Review completed session':s.original?'Save changes':'Save & schedule'))
 modal.classList.add('builder')
}
function collectBuild(){
 const v=dataOf($('#modBuild'))
 Object.assign(composer,{name:v.title,day:v.day,minutes:v.minutes,rest:v.rest,venue:v.venue})
 composer.sections.forEach((b,i)=>{
  b.name=v['part'+i]
  b.exercises=b.exercises.map((e,j)=>{
   const k=i+'_'+j
   return {name:v['exercise'+k],description:v['desc'+k],sets:v['sets'+k],reps:v['reps'+k],repRest:v['repRest'+k],unit:v['unit'+k]==='Reps only'?'':v['unit'+k],value:v['value'+k]??'',recovery:v['rest'+k]}
  })
 })
}
function saveBuild(only=false){
 if(!$('#modBuild').reportValidity())return
 collectBuild()
 const s=clone(composer)
 s.sections=s.sections.filter(b=>b.exercises.length)
 if(!s.sections.length||!s.name.trim()||s.sections.some(b=>!b.name.trim()||b.exercises.some(e=>!e.name.trim())))return toast('Name the session and add at least one named exercise.')
 s.minutes=+s.minutes;s.rest=+s.rest
 for(const e of s.sections.flatMap(b=>b.exercises)){
  if(e.unit&&e.unit!=='French grade')e.value=+e.value
  e.sets=+e.sets;e.reps=+e.reps;e.repRest=+e.repRest;e.recovery=+e.recovery
 }
 remember(s)
 if(only){modal.close();save();toast('Saved in your library.');return}
 const item=occurrence(s,s.day)
 if(s.original)Object.assign(item,{completedOn:s.original.completedOn,actualMinutes:s.original.actualMinutes,id:s.original.id,notes:s.original.notes,optional:s.original.optional,recording:s.original.recording,pulse:s.original.pulse,done:s.original.done})
 if(s.unplanned){editing={...item,unplanned:true,completedOn:s.day,results:s.original?.results};return register()}
 page='Calendar';commit(item)
}

function moduleDetails(s){
 const parts=baseSession(s).sections
 let idx=0
 return parts.map(b=>'<article><small>'+esc(b.name)+'</small>'+b.exercises.map(e=>{
 const result=s.results?.[idx++]
 return '<h3>'+esc(e.name)+'</h3><p class="preserve">'+esc(e.description)+'</p><b>'+esc(labelValue(e))+' · '+esc(recoveryLabel(e))+'</b>'+(result?'<p class="result">Achieved '+result.percent+'% · '+(result.sets!=null?esc(result.sets)+' × '+esc(result.reps)+' reps · ':'')+esc(result.actual)+' '+esc(result.comment)+'</p>':'')
 }).join('')+'</article>').join('')
}
function repeatUI(){
 const s=sourceSession,until=phaseAt(data.p,s.day)?.finish|| (finish()>s.day?finish():add(s.day,28))
 const lastMonth=iso(new Date(date(s.day).getFullYear(),date(s.day).getMonth()+1,0,12))
 show('Repeat '+esc(s.name),form('modRepeat',
 select('mode','Repeat pattern',['Weekly on '+fmt(s.day,{weekday:'long'}),'Every N days','Weekly this month'],'')+
 '<div id="spacing" hidden>'+numberField('interval','Every how many days?',3,1,1095)+'</div>'+
 field('until','Through',until,'date','min="'+add(s.day,1)+'" '+(custom()?'max="'+finish()+'"':''))+
 '<h3>Progression</h3><div class="progressButtons" role="group" aria-label="Progression">'+
 ['Intensity','Volume'].map((name,i)=>'<label><input type="radio" name="progression" value="'+name+'" '+(i?'':'checked')+'><span><b>'+name+'</b>'+(i?'Sets or reps':'Weight, time or grade')+'</span></label>').join('')+'</div>'+numberField('percent','Per repeat (%)',0,-99,100,0.1)+
 '<div id="volumeChoice" hidden>'+select('dimension','Change volume through',['Reps per set','Sets'],'Reps per set')+'</div>'+
 '<p id="progressHelp"></p><b>Apply to sections</b>'+
 s.sections.map((b,i)=>'<label class="check"><input type="checkbox" name="part" value="'+i+'" '+(b.name.toLowerCase()==='main'?'checked':'')+'>'+esc(b.name)+'</label>').join('')+
 '<div id="gradeRules">'+(flat(s).some(e=>e.unit==='French grade')?numberField('step','Cumulative % per French grade step',5,0.1,100,0.1)+'<p>Grades are ordered steps. At 3% per repeat and a 5% step, 6a becomes 6a, 6a+, then 6a+. This is an adjustable approximation.</p>':'')+
 '</div><div id="repeatPreview"></div>','Add repeats'))
 $('#modRepeat').mode.onchange=e=>{
  $('#spacing').hidden=e.target.selectedIndex!==1
  $('#modRepeat').until.value=e.target.selectedIndex===2&&(!custom()||lastMonth<until)?lastMonth:until
  previewRepeat()
 }
 previewRepeat()
}
function previewRepeat(){
 const f=$('#modRepeat'),s=sourceSession,v=dataOf(f),selected=new FormData(f).getAll('part').map(Number)
 repeatDraft=null
 const volume=v.progression==='Volume'
 const metric=volume?(v.dimension==='Sets'?'sets':'reps'):'intensity'
 $('#volumeChoice').hidden=!volume
 $('#gradeRules').hidden=volume
 if(f.step)f.step.disabled=volume
 $('#progressHelp').textContent=(volume?'Change '+(metric==='sets'?'sets':'reps per set')+' only. Counts round to whole numbers, minimum one.':'Change weight, time per rep or French grade. Reps-only exercises stay the same.')+' Negative values reduce the target.'
 try{
  if(+v.percent&&!selected.length)throw Error('Select at least one section to change.')
  const targets=selected.flatMap(j=>s.sections[j].exercises)
  if(+v.percent&&volume&&targets.some(e=>e[metric]==null))throw Error('Set the original sets and reps in the session editor before changing volume.')
  if(+v.percent&&!volume&&!targets.some(e=>e.unit))throw Error('No intensity targets here. Choose Volume or edit the exercises first.')
  const copies=repeatSeries(s,v.until,f.mode.selectedIndex===1?+v.interval:7,+v.percent,selected,+(v.step||5),metric).map(t=>occurrence(t,t.day))
  const all=[...data.items,...copies]
  const warns=copies.filter(t=>conflicts(all,t).length).length
  $('#repeatPreview').innerHTML='<h3>'+copies.length+' repeats</h3>'+(warns?'<p class="danger">'+warns+' dates have short recovery gaps. Review before saving.</p>':'')+'<div class="scroll">'+copies.map(t=>'<article><b>'+lineDate(t.day)+'</b><p>'+flat(t).map(e=>esc(e.section)+' / '+esc(e.name)+' · '+esc(labelValue(e))).join('<br>')+'</p></article>').join('')+'</div>'
  repeatDraft=copies
 }catch(err){$('#repeatPreview').textContent=err.message}
}
let tickHandle,deadline=0,liveStage='',round=1,rep=1,pausedMs=null
const completedDay=s=>s.completedOn||s.day
const exercises=s=>baseSession(s).sections.flatMap((b,i)=>b.exercises.map(e=>({...e,section:b.name,sectionNumber:i})))
const calendarTabs=()=>'<div class="tools calendarTabs">'+btn('Calendar','Planned',page==='Calendar'?'active':'outline')+btn('Logbook','Completed',page==='Logbook'?'active':'outline')+'</div>'
function completedCalendar(done){
 return calendarTabs()+'<section class="panel journal"><div class="row"><h2>Completed sessions</h2>'+named('devices','Watch & Strava')+'</div><p>'+done.length+' recorded in this plan · '+done.reduce((a,t)=>a+(t.actualMinutes??t.minutes),0)+' min including estimates</p><div class="tools">'+named('unplanned','＋ Add unplanned session','primary')+named('cloud','Automatic sync')+'</div></section>'+calendar()+
 '<section class="panel"><h2>Session history</h2>'+done.slice().sort((a,b)=>completedDay(b).localeCompare(completedDay(a))).map(s=>'<article>'+lineDate(completedDay(s))+session(s)+activityLine(s.recording)+'<p>'+esc(s.notes)+'</p></article>').join('')+'</section>'
}
function historyDay(day){
 selectedDay=day
 if(day>today)return toast('Choose today or a past day to log training.')
 const planned=data.items.filter(s=>!s.unplanned&&s.day===day&&!s.done)
 const done=data.items.filter(s=>s.done&&completedDay(s)===day)
 show(lineDate(day),'<div class="tools">'+named('unplanned','＋ Add unplanned session','primary')+named('which:sessions:day','Reuse session')+named('which:tests:day','Reuse test')+'</div>'+
 (planned.length?'<h3>Register a planned session</h3>'+planned.map(session).join(''):'')+
 (done.length?'<h3>Completed</h3>'+done.map(session).join(''):''))
}
// Store only exceptions to the bulk result. Large sessions render one page at a time.
const repPageSize=48
function repState(panel){
 const i=panel.dataset.index,e=panel.exercise,r=editing.results?.[i]
 const fields=panel.closest('form').elements
 const get=(name,fallback)=>panel.dataset.edit?fields.namedItem(name+i).value:fallback
 const sets=Math.min(9999,Math.max(0,Math.floor(+get('sets',r?.sets??e.sets))))
 const reps=Math.min(9999,Math.max(0,Math.floor(+get('reps',r?.reps??e.reps))))
 const value=get('actual',r?.actual??e.value)
 const rows=Math.max(sets,e.sets),cols=Math.max(reps,e.reps)
 const included=(s,n)=>s<=sets&&n<=reps
 let count=sets*reps
 for(const [key,item] of Object.entries(panel.changes)){
  const [s,n]=key.split('_').map(Number)
  if(s<=rows&&n<=cols)count+=Number(item.done)-Number(included(s,n))
 }
 return {rows,cols,value,included,count}
}
function drawReps(panel){
 const i=panel.dataset.index,edit=panel.dataset.edit
 const e=panel.exercise??=exercises(editing)[i]
 panel.changes??=clone(editing.results?.[i]?.changes||{})
 const {rows,cols,value,included,count}=repState(panel)
 const total=rows*cols
 const start=panel.offset=Math.max(0,Math.min(panel.offset||0,Math.floor((total-1)/repPageSize)*repPageSize))
 let html='<div class="row"><b>Individual reps</b><small class="repCount">'+count+' completed</small></div>'
 html+='<div class="repScroll"><div class="repLine repHead"><span>Set · Rep</span><span>Target</span><span>Actual</span><span>Done</span></div>'
 const unit=e.unit==='Weight'?' kg':e.unit==='Time'?' s':''
 for(let k=start;k<Math.min(start+repPageSize,total);k++){
  const s=Math.floor(k/cols)+1,n=k%cols+1,key=s+'_'+n
  const change=panel.changes[key],done=change?.done??included(s,n)
  const actual=change?.value??value
  const label='Set '+s+', rep '+n
  const attrs=' aria-label="'+label+' actual'+unit+'" class="repValue" '+(done?'':'disabled')
  const input=e.unit==='French grade'?'<select'+attrs+'>'+grades.map(g=>'<option '+(actual===g?'selected':'')+'>'+g+'</option>').join('')+'</select>':
   e.unit?'<input type="number" step="any" required '+attrs+' value="'+esc(actual)+'">':'Done'
  html+='<div class="repLine" data-rep="'+key+'"><b>'+s+' · '+n+'</b><span>'+esc(s<=e.sets&&n<=e.reps?loadLabel(e)||'1 rep':'Extra')+'</span>'+
   (edit?input+'<input class="repDone" type="checkbox" aria-label="'+label+' done" '+(done?'checked':'')+'>':
    '<span>'+esc(done?(e.unit?actual+unit:'Done'):'—')+'</span><span>'+(done?'✓':'Skip')+'</span>')+'</div>'
 }
 html+='</div>'
 if(total>repPageSize)html+='<div class="tools">'+(start?named('repPage:'+i+':-'+repPageSize,'Previous'):'')+
  (start+1)+'–'+Math.min(start+repPageSize,total)+' of '+total+
  (start+repPageSize<total?named('repPage:'+i+':'+repPageSize,'Next'):'')+'</div>'
 panel.innerHTML=html
}
function updateRepLog(input){
 const panel=input.closest('.compare')?.querySelector('.repLog')
 if(!panel)return
 const i=panel.dataset.index,row=input.closest('[data-rep]')
 if(row){
  const done=row.querySelector('.repDone').checked
  const field=row.querySelector('.repValue')
  if(field)field.disabled=!done
  const change=panel.changes[row.dataset.rep]={done}
  if(field&&field.value!=='')change.value=field.value
  if(!input.matches('.repDone'))return
 }else if(input.name==='sets'+i||input.name==='reps'+i||input.name==='actual'+i){
  if(!input.checkValidity())return
  drawReps(panel)
  if(input.name==='actual'+i)return
 }else return
 const count=repState(panel).count,e=panel.exercise
 panel.querySelector('.repCount').textContent=count+' completed'
 input.form.elements.namedItem('percent'+i).value=count?Math.max(1,Math.min(100,Math.round(100*count/(e.sets*e.reps)))):0
}
function skipAll(panel){
 panel.changes={}
 for(const name of ['sets','reps'])panel.closest('form').elements.namedItem(name+panel.dataset.index).value=0
 drawReps(panel)
}
function comparison(e,index,editable=false){
 const r=editing.results?.[index]||{}
 const numbers=e.sets!=null
 const bulk=r.actual==='Skipped'?e.value:r.actual??e.value
 const value=Number.isFinite(parseFloat(bulk))?parseFloat(bulk):e.value
 const actual=editable?
 (numbers?numberField('sets'+index,'Sets',r.sets??e.sets,0)+numberField('reps'+index,'Reps per set',r.reps??e.reps,0):'')+
 (numbers&&e.unit?(e.unit==='French grade'?select('actual'+index,'Default grade',grades,bulk):field('actual'+index,e.unit==='Weight'?'Default kg':'Default seconds',value,'number','step="any"')):
 '<label>What you did<input name="actual'+index+'" value="'+esc(r.actual??loadLabel(e))+'"></label>')+
 numberField('percent'+index,'Success (%)',r.percent??100,0,100):
 (editing.results?.[index]?'<b>'+esc(r.count!=null? r.count+' reps completed':r.sets!=null?r.sets+' × '+r.reps+' reps':'')+'</b><p>'+esc(r.count!=null&&e.unit?loadLabel({...e,value:r.actual}):r.actual)+'</p><strong>'+esc(r.percent)+'%</strong><p>'+esc(r.comment)+'</p>':'<p>Not logged</p>')
 return '<article class="compare"><small>'+esc(e.section)+'</small><h3>'+esc(e.name)+'</h3><div class="comparison"><div><strong>Planned</strong><p>'+esc(editing.unplanned?'Unplanned':labelValue(e))+'</p><p>'+esc(e.description)+'</p><p>'+esc(recoveryLabel(e))+'</p></div><div><strong>Actual</strong>'+actual+'</div></div>'+
 (numbers&&(editable||r.count!=null)?'<div class="repLog" id="repLog'+index+'" data-index="'+index+'" '+(editable?'data-edit="yes"':'')+'></div>':'')+
 (editable?'<label>Comment or substitution<textarea name="comment'+index+'">'+esc(r.comment)+'</textarea></label>':'')+'</article>'
}
function logFields(){
 return field('completedOn','Completed on',editing.completedOn||(editing.day>today?today:editing.day),'date','max="'+today+'"')+
 numberField('actualMinutes','Actual duration (min)',editing.actualMinutes??editing.minutes,1,1440)+
 '<label>Session notes<textarea name="notes">'+esc(editing.notes)+'</textarea></label>'+matchPicker(editing)
}
function register(){
 show('Register as done',form('register','<h3>'+esc(editing.name)+'</h3>'+logFields()+'<p>Reps start as completed. Change a value or untick a missed rep.</p>'+exercises(editing).map((e,i)=>comparison(e,i,true)).join(''),'Save completed session'))
}
function setResult(i,v){
 const present=v['sets'+i]!=null,percent=+v['percent'+i]
 editing.results??=[]
 const panel=$('#repLog'+i)
 editing.results[i]={actual:present||percent?v['actual'+i]:'Skipped',percent,comment:v['comment'+i],...(present?{sets:+v['sets'+i],reps:+v['reps'+i],count:repState(panel).count,changes:panel.changes}:{})}
}
function recordDone(v){
 const s=editing
 if($('#register'))exercises(s).forEach((_,i)=>setResult(i,v))
 s.completedOn=v.completedOn;s.actualMinutes=+v.actualMinutes;s.notes=v.notes
 s.done=true;delete s.progress;delete s.playback
 if(v.recording)s.noSync=v.recording==='none'
 if(v.recording==='none')delete s.recording
 else if(v.recording&&v.recording!=='keep')s.recording=cloudRows.find(r=>r.id===v.recording)
 attachMatches(s)
 if(s.unplanned){s.day=s.completedOn;remember(s)}
 stopClock();disconnectHR()
 page='Logbook';commit(s)
}
function stopClock(){clearInterval(tickHandle);deadline=0;pausedMs=null}
function persistPlay(){
 const s=editing
 s.progress=runStep
 s.playback={stage:liveStage,round,rep,remaining:pausedMs??(deadline?Math.max(1,deadline-Date.now()):null)}
 const i=data.items.findIndex(t=>t.id===s.id)
 if(i>=0)data.items[i]=clone(s)
 try{localStorage.setItem(key,serializePlan(data))}catch{toast('Storage full. This step may be lost on reload.')}
}
function startPlay(){
 if(editing.done)return register()
 const state=editing.playback
 runStep=editing.progress||0;round=state?.round||1;rep=state?.rep||1
 editing.completedOn??=iso(new Date())
 player(state?.stage||'section',state?.remaining)
}
function player(stage,remaining){
 stopClock()
 liveStage=stage
 const all=exercises(editing),e=all[runStep],last=runStep===all.length-1
 const title=esc(editing.name)
 const timed=e.unit==='Time'&&+e.value>0
 const isRest=stage==='repRest'||stage==='setRest'
 const duration=isRest?(stage==='repRest'?e.repRest:e.recovery):stage==='work'&&timed?e.value:0
 const heading='<small>'+esc(e.section)+' · Exercise '+(runStep+1)+' of '+all.length+'</small><progress max="'+all.length+'" value="'+(runStep+1)+'"></progress>'
 const plan='<h2>'+esc(e.name)+'</h2><p class="preserve">'+esc(e.description)+'</p><b>'+esc(labelValue(e))+'</b><p>'+esc(recoveryLabel(e))+'</p>'
 const position='<div class="comparison"><div><strong>Planned</strong>'+esc(labelValue(e))+'</div><div><strong>Current</strong>Set '+round+' / '+(e.sets||1)+(timed||e.repRest?' · Rep '+rep+' / '+(e.reps||1):'')+'</div></div>'
 let body
 if(stage==='section')body='<h2>'+esc(e.section)+'</h2><p>'+all.filter(x=>x.sectionNumber===e.sectionNumber).map(x=>esc(x.name)).join(' · ')+'</p>'+named('beginSection','Start section','primary')
 if(stage==='ready')body=plan+named('beginExercise','Start exercise','primary')
 if(stage==='work'||isRest){
  body=plan+position+'<div class="clockface"><small>'+(isRest?'Recovery':'Work')+'</small>'+
   (duration?'<strong id="remainingTime"></strong><div class="tools">'+named('pauseTime',remaining?'Resume':'Pause')+named('advance',isRest?'Skip recovery':'Finish early')+'</div>':named('advance',e.recovery||e.repRest?'Start recovery':'Finish effort','primary'))+'</div>'+named('stopExercise','End exercise & log','link')
 }
 if(stage==='result'){
  body=form('modRun',comparison(e,runStep,true)+(last?logFields():'<label>Session notes<textarea name="notes">'+esc(editing.notes)+'</textarea></label>'),last?'Finish session':'Save & next')
 }
 show(title,'<div id="player">'+heading+body+'<div class="tools">'+named('pauseRun','Save & pause')+(stage==='ready'?named('skipExercise','Skip exercise'):'')+'</div>'+hrTools()+'</div>')
 if(duration){
  const update=()=>{
   const out=$('#remainingTime')
   if(!out||!modal.open){stopClock();return}
   const ms=pausedMs??deadline-Date.now()
   if(ms<=0)return advance()
   const sec=Math.ceil(ms/1000)
   out.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')
  }
  deadline=Date.now()+duration*1000
  pausedMs=remaining??null
  tickHandle=setInterval(update,100);update()
 }
 persistPlay()
}
function advance(){
 const e=exercises(editing)[runStep]
 if(liveStage==='work'){
  const single=e.unit==='Time'||e.repRest>0
  if(single&&rep<(e.reps||1)){
   if(e.repRest)return player('repRest')
   rep++;return player('work')
  }
  if(e.recovery)return player('setRest')
 }
 if(liveStage==='repRest'){rep++;return player('work')}
 if(round<(e.sets||1)){round++;rep=1;return player('work')}
 player('result')
}
function pauseTime(){
 if(pausedMs!=null){deadline=Date.now()+pausedMs;pausedMs=null}
 else pausedMs=Math.max(1,deadline-Date.now())
 $('[data-act="mod:pauseTime"]').textContent=pausedMs?'Resume':'Pause'
 persistPlay()
}
function pausePlay(){
 if($('#modRun')&&$('#modRun').checkValidity()){
  const v=dataOf($('#modRun'));setResult(runStep,v);editing.notes=v.notes
  if(v.completedOn){editing.completedOn=v.completedOn;editing.actualMinutes=+v.actualMinutes}
 }
 persistPlay();stopClock();modal.close();disconnectHR();render()
}
function playerSave(v){
 setResult(runStep,v);editing.notes=v.notes
 const all=exercises(editing)
 if(runStep===all.length-1)return recordDone(v)
 const boundary=all[runStep].sectionNumber!==all[runStep+1].sectionNumber
 runStep++;round=rep=1
 player(boundary?'section':'ready')
}
modal.addEventListener('cancel',e=>{if($('#player')){e.preventDefault();pausePlay()}})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&modal.open&&$('#player')){
  if(deadline&&pausedMs==null)pauseTime()
  else persistPlay()
 }
})
function moduleClick(action,a,b,c){
 const i=+a
 if($('#modBuild'))collectBuild()
 if($('#details'))editing.notes=$('#details').notes.value
 switch(action){
 case 'plans':return planMenu()
 case 'drop':{
  const plan=plans()[i]
  return show('Delete plan?', '<p>Delete <b>'+esc(labelPlan(plan.p))+'</b> starting '+lineDate(plan.p.start)+' and all '+plan.items.length+' sessions, including notes, results and linked activity summaries? Your saved library and other plans will stay.</p><p>This cannot be undone. Share / export saves the schedule only.</p><div class="tools">'+named('plans','Cancel')+named('removePlan:'+i,'Delete plan','primary')+'</div>')}
 case 'removePlan':return removePlan(i)
 case 'restart':return prepareTransfer(i,false)
 case 'exportPlan':return prepareTransfer(i,true)
 case 'downloadPlan':return download(planFile())
 case 'sharePlan':return shareFile()
 case 'importPlan':return show('Import plan','<p>Open a Crux JSON file from a friend. Review the plan before saving a new copy.</p><label>Choose plan file<input id="planInput" type="file" accept=".json,application/json"></label>')
 case 'devices':return deviceMenu()
 case 'connectHR':return connectHR()
 case 'tcx':return recordedTCX()
 case 'watchFile':return exportWatch()
 case 'newPlan':return show('Create new plan','<p>How would you like to build your training?</p><div class="planChoices">'+
 named('automatic',icon('Plan')+'<span><b>Automatic</b>Use your goals, equipment and test results to generate a schedule.</span>'+icon('arrow'))+
 named('customPlan',icon('Calendar')+'<span><b>Custom</b>Choose your blocks, exercises, sessions and progression.</span>'+icon('arrow'))+'</div>')
 case 'automatic':
  draft={...clone(demo),start:today,tests:null,grade:'',band:false,boulder:false,board:null,angle:null,hang:false,ready:false,fingers:null}
  return setup()
 case 'customPlan':planDraft={title:'',start:today,length:84,phases:['Volume','Strength','Performance'].map(name=>({name,days:28}))};return planEditor()
 case 'duplicate':planDraft={...clone(data.p),title:data.p.title+' copy',start:today,duplicate:true};return planEditor()
 case 'manage':planDraft={...clone(data.p),edit:true};return planEditor()
 case 'cutPhase':collectPhases();planDraft.phases.splice(i,1);return planEditor()
 case 'morePhase':{const left=collectPhases();planDraft.phases.push({name:'',days:left>0?left:7});return planEditor()}
 case 'switch':return switchPlan(data.archive.splice(i,1)[0])
 case 'phase':cursor=periods(data.p)[i].start;page='Calendar';render();$('.phases .current')?.scrollIntoView({block:'nearest',inline:'center'});$('.cell[data-day="'+cursor+'"]')?.scrollIntoView({block:'center'});return
 case 'tab':libraryTab=a;render();return
 case 'libUse':{
  const t=clone(library()[libraryTab][i]);selectedDay=cursor
  startBuild(t.sections?t:null)
  if(t.exercises)composer.sections=[t]
  else if(!t.sections)composer.sections[1].exercises.push(t)
  return compose()}
 case 'forget':return show('Remove from library?', '<p>Scheduled copies will stay on the calendar.</p>'+named('confirmForget:'+i,'Remove','primary'))
 case 'confirmForget':library()[libraryTab].splice(i,1);modal.close();save();return
 case 'backDay':return dayTools()
 case 'build':case 'buildTest':
  if(!modal.open)selectedDay=cursor
  startBuild()
  if(action==='buildTest'){composer.kind='Test';composer.sections[1].name='Test'}
  return compose()
 case 'which':return picker(a,b)
 case 'pick':{
  const t=clone(library()[a][+c])
  if(b==='day')startBuild(t)
  else if(b==='all')composer.sections.push(t)
  else composer.sections[+b].exercises.push(t)
  compose();if(b!=='day')$('#part'+(b==='all'?composer.sections.length-1:b)).scrollIntoView();return}
 case 'compose':return compose()
 case 'section':composer.sections.push({name:'',exercises:[]});compose();$('#part'+(composer.sections.length-1)).scrollIntoView();return
 case 'exercise':composer.sections[i].exercises.push(exerciseBlank());compose();$('#part'+i+' .drill:last-of-type')?.scrollIntoView();$('#target'+i+'_'+(composer.sections[i].exercises.length-1)).scrollIntoView({block:'center'});return
 case 'up':case 'down':case 'cut':{
  const list=a==='part'?composer.sections:composer.sections[+b].exercises
  const idx=+(a==='part'?b:c),to=idx+(action==='up'?-1:1)
  if(action==='cut')list.splice(idx,1)
  else if(list[to])[list[to],list[idx]]=[list[idx],list[to]]
  const pos=modal.scrollTop;compose();modal.scrollTop=pos;return}
 case 'only':return saveBuild(true)
 case 'modify':startBuild(editing,true);return compose()
 case 'move':return show('Move session',form('modMove',field('day','New date',editing.day,'date',custom()?'min="'+data.p.start+'" max="'+finish()+'"':''),'Move'))
 case 'store':remember(editing);save();return toast('Saved to your library.')
 case 'copy':clipboard=baseSession(editing);modal.close();page='Calendar';render();return toast('Select another date and tap Paste.')
 case 'paste':return commit(occurrence(clipboard,selectedDay))
 case 'repeat':sourceSession={...baseSession(editing),day:editing.day};return repeatUI()
 case 'run':return startPlay()
 case 'register':return register()
 case 'beginSection':return player('ready')
 case 'beginExercise':return player('work')
 case 'pauseTime':return pauseTime()
 case 'advance':return advance()
 case 'stopExercise':return player('result')
 case 'skipExercise':player('result');$('#modRun').elements.namedItem('percent'+runStep).value=0
  if($('#modRun .repLog'))skipAll($('#modRun .repLog'))
  return
 case 'pauseRun':return pausePlay()
 case 'unplanned':
  if(!modal.open)selectedDay=today
  return show('Add unplanned session','<p>'+lineDate(selectedDay)+' · You can change the date before saving.</p><div class="planChoices">'+
   named('which:sessions:day',icon('Library')+'<span><b>Saved session</b>Choose a copy from your library ('+library().sessions.length+')</span>'+icon('arrow'))+
   named('build',icon('custom')+'<span><b>New session</b>Build from scratch or reuse exercises</span>'+icon('arrow'))+'</div>')
 case 'repPage':{
  const panel=$('#repLog'+i)
  for(const field of panel.querySelectorAll('.repValue'))if(!field.reportValidity())return
  panel.offset+=Number(b)
  drawReps(panel);panel.scrollIntoView({block:'nearest'});return}
 case 'pastDay':return historyDay(selectedDay)
 case 'cloud':cloudPanel();return syncNow()
 case 'logout':return endShared(false)
 case 'disconnectShared':return show('Disconnect Strava?','<p>Delete your server recordings and tokens, revoke Strava access and sign out on all devices? Local plans and training notes stay here.</p>'+named('deleteShared','Disconnect & delete sync data','danger')+named('cloud','Cancel'))
 case 'deleteShared':return endShared(true)
 case 'refreshCloud':return syncNow(true)
 case 'link':case 'unlink':return providerAction(a,action==='unlink')
 case 'forgetCloud':localStorage.removeItem(syncKey);connection=null;syncStatus=null;cloudRows=[];return cloudPanel()
 case 'cloudLog':return chooseRecording(i)
 }
}

const syncKey=prefix+'crux.sync.1'
let connection=shared?{url:'/api'}:JSON.parse(localStorage.getItem(syncKey)||'null'),cloudRows=[],syncStatus=null,syncError='',syncBusy=false
const providerNames=shared?['Strava']:['Garmin','Suunto','Strava']
function leaveShared(){
 new BroadcastChannel('crux-auth').postMessage(null)
 location.replace('/')
}
async function endShared(disconnect){
 if(!shared)return
 try{
  const result=await requestSync(disconnect?'/disconnect':'/logout','POST')
  if(disconnect){
   for(const p of plans())for(const item of p.items){
    if(item.recording?.id?.startsWith('Strava-'))delete item.recording
    delete item.feedLink
   }
   save()
   if(!result.revoked)alert('Sync data deleted. Please also revoke Crux in Strava settings → My Apps.')
  }
  leaveShared()
 }catch{toast('Could not confirm sign-out. Reconnect and try again.')}
}
function cleanRow(n,r){
 const start=Date.parse(r.start)
 if(!Number.isFinite(start)||typeof r.id!=='string'||!Number.isFinite(r.seconds)||r.seconds<1||r.seconds>604800)return
 return {...activitySummary(start,r.seconds,r.bpm,null),provider:n,id:r.id.slice(0,100),sport:String(r.sport||'Workout').slice(0,80)}
}
function candidates(s,day=completedDay(s)){
 const used=new Set(plans().flatMap(p=>p.items.filter(t=>t.id!==s.id).map(t=>t.recording?.start)))
 return cloudRows.filter(r=>r.day===day&&!used.has(r.start))
}
function matchPicker(s,day=completedDay(s)){
 const options=candidates(s,day)
 if(!s.recording&&!options.length)return '<div id="matches"><p>No matching watch recordings on this date.</p></div>'
 return '<div id="matches"><label>Watch recording<select name="recording">'+(s.recording?'<option value="keep">Keep '+esc(s.recording.provider)+' recording</option>':'<option value="">Match automatically</option>')+
 options.map(r=>'<option value="'+esc(r.id)+'">'+esc(r.provider+' · '+r.sport)+' · '+new Date(r.start).toLocaleTimeString()+' · '+Math.round(r.seconds/60)+' min</option>').join('')+'<option value="none">No recording</option></select></label></div>'
}
function attachMatches(s){
 if(!s.done||s.recording||s.feedLink||s.noSync)return false
 const day=completedDay(s)
 if(data.items.some(t=>t.id!==s.id&&completedDay(t)===day))return false
 const choices=candidates(s).filter(r=>/climb|boulder|escalad|arrampic/i.test(r.sport)&&Math.abs(r.seconds/60-(s.actualMinutes||s.minutes))<=Math.max(15,(s.actualMinutes||s.minutes)*0.4))
 if(choices.length!==1)return false
 s.recording=choices[0];return true
}
async function requestSync(path,method='GET',config=connection){
 const headers=shared?{'X-Crux-Profile':shared.profile}:{Authorization:'Bearer '+config.code}
 const response=await fetch(config.url+path,{method,headers,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(25000)})
 if(shared&&response.status===401){location.replace('/');throw Error('Sign in again')}
 if(!response.ok)throw Error('Sync unavailable. Check your private URL, pairing key and provider settings.')
 return response.json()
}
async function syncNow(refresh=false){
 if(!connection||syncBusy||!navigator.onLine)return
 const config=connection
 syncBusy=true
 try{
  if(refresh)await requestSync('/refresh','POST')
  const info=await requestSync('/status')
  if(connection!==config)return
  const rows=[]
  for(const name of providerNames){
   for(const raw of info.providers[name].items.slice(0,50)){
    const row=cleanRow(name,raw)
    if(row&&!rows.some(t=>Math.abs(Date.parse(t.start)-Date.parse(row.start))<90000&&Math.abs(t.seconds-row.seconds)<180))rows.push(row)
   }
  }
  cloudRows=rows.sort((a,b)=>b.start.localeCompare(a.start));syncStatus=info;syncError=''
  if(shared&&info.providers.Strava.updated){
   for(const p of plans())for(const s of p.items){
    const ref=s.feedLink||s.recording?.id
    if(!ref?.startsWith('Strava-'))continue
    s.recording=cloudRows.find(r=>r.id===ref)
    delete s.feedLink
   }
  }
  if(!modal.open||shared&&$('#cloudPanel')){
   const changed=data.items.map(s=>attachMatches(s)).some(Boolean)
   if(changed)save()
   else if(shared)render()
  }
 }catch{syncError=shared?'Sync unavailable. Check your internet connection.':'Could not reach sync. Check your connection and pairing details.'}
 finally{syncBusy=false;if(modal.open&&$('#cloudPanel'))cloudPanel()}
}
function cloudPanel(){
 if(!connection)return show('Automatic sync',form('pairSync','<p>Link your private Crux service. Only enter the pairing key for your own Worker. Never enter a provider password here.</p>'+
 field('url','Worker URL','','url','placeholder="https://crux-sync.example.workers.dev"')+
 field('code','Private pairing key','','password','minlength="32" autocomplete="off"')+
 '<p>'+linkOut('https://github.com/GEOgelmetti/Climb-training/blob/main/SYNC.md','Step-by-step setup')+'</p>','Pair this device'))
 show('Automatic sync','<div id="cloudPanel"><p>Recent recordings refresh in the background. A single climbing recording on a single-session day with similar duration links automatically after completion. For other matches choose a recording when you log.</p>'+
 '<p>'+esc(syncError)+'</p>'+providerNames.map(name=>{
 const status=syncStatus?.providers[name]
 return '<article><b>'+name+'</b><p>'+(!status?'Checking…':!status.ready?'Needs setup':status.connected?status.error?esc(status.error):status.updated?'Last updated '+new Date(status.updated).toLocaleString():'Waiting for first import':'Ready to connect')+'</p>'+
 (!shared&&status?.ready?named((status.connected?'unlink:':'link:')+name,status.connected?'Disconnect':'Connect '+name):'')+'</article>'
 }).join('')+(syncStatus?.webhookError?'<p>Check your Strava webhook registration.</p>':'')+
 '<div class="tools">'+named('refreshCloud','Refresh now')+(shared?named('logout','Sign out')+named('disconnectShared','Disconnect & delete sync data','danger')+'</div><p>Powered by Strava · Account '+esc(shared.athlete)+'. Imports run about every 30 minutes. Manual refresh is available every 15 minutes. Your planner stays on this device.</p>':named('forgetCloud','Unpair device')+'</div><p>Unpairing removes this device’s key. Disconnect providers separately to stop background imports. Saved log entries stay local.</p>')+
 '<h3>Recent recordings</h3>'+cloudRows.map((r,i)=>'<article><b>'+esc(r.sport)+'</b>'+activityLine(r)+named('cloudLog:'+i,'Choose session')+'</article>').join('')+'</div>')
}
async function pairSync(v){
 try{
 const u=new URL(v.url)
 if(u.protocol!=='https:'||!u.hostname.endsWith('.workers.dev')||u.username||u.password||u.pathname!=='/')throw Error()
 const config={url:u.origin,code:v.code.trim()}
 const info=await requestSync('/status','GET',config)
 if(!info.providers)throw Error()
 localStorage.setItem(syncKey,JSON.stringify(config));connection=config;await syncNow();cloudPanel()
 }catch{toast('Check your workers.dev address and private pairing key.')}
}
async function providerAction(name,disconnect){
 try{
  const result=await requestSync((disconnect?'/disconnect/':'/connect/')+name,'POST')
  if(result.url){
   const u=new URL(result.url)
   if(!['https://www.strava.com','https://cloudapi-oauth.suunto.com'].includes(u.origin))throw Error()
   location.assign(u.href);return
  }
  await syncNow()
 }catch{toast('Provider unavailable. Check the setup guide.')}
}
function chooseRecording(i){
 recording=cloudRows[i]
 if(plans().some(plan=>plan.items.some(s=>s.recording?.start===recording.start)))return toast('Already attached to a session.')
 const matches=data.items.filter(s=>completedDay(s)===recording.day&&!s.recording)
 show('Link recording',form('activity',activityLine(recording)+'<label>Session<select name="match"><option value="">New completed entry</option>'+matches.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.name)+'</option>').join('')+'</select></label>'+field('name','Name for new entry',recording.sport)+field('day','Date for new entry',recording.day,'date'),'Register recording'))
}
if(location.hash==='#sync'){history.replaceState(null,'',location.pathname);cloudPanel()}
if(connection)syncNow()
setInterval(()=>{if(!document.hidden)syncNow()},300000)
window.addEventListener('online',()=>syncNow())
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncNow()})

render()
if('serviceWorker'in navigator&&!shared)navigator.serviceWorker.register('./sw.js')
