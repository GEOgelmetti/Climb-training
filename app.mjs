import {readPlan,restorePlan,sharePlan,activitySummary,watchWorkout,readActivityFit,periods,phaseAt,grades,repeatSeries,hasWall,eligible,canHang,fingerprint,boardName,rationale,iso,date,add,gap,end,tests,focus,areas,workout,generate,conflicts} from './engine.mjs'
const $=s=>document.querySelector(s), modal=$('dialog'),today=iso(new Date()),monday=s=>add(s,-((date(s).getDay()+6)%7))
const fmt=(s,o={month:'short',day:'numeric'})=>date(s).toLocaleDateString('en-US',o)
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const draftKey='crux.assessment.2',key='crux.planner.1',demo={goal:'Bouldering',level:'Regular',board:'Kilter Board',angle:25,hang:true,ready:true,fingers:{mass:70,delta:0,grip:'Open hand',edge:22,support:'Body weight',seconds:10,reserve:3,reps:5,repeatSetup:'Feet supported on the floor'},boulder:true,rope:false,band:true,start:add(monday(today),-28),months:3,days:3,extras:1,grade:'V3'}
demo.tests=tests(demo).map((t,i)=>({...t,score:[4,4][i]}))
let data=JSON.parse(localStorage.getItem(key)||'null')||{p:demo,items:generate(demo),sample:true}
let cursor=data.items.find(s=>s.results&&!s.done)?.day||(data.p.phases&&!phaseAt(data.p,today)?data.p.start:today),page='Calendar',view=matchMedia('(max-width:740px)').matches?'Agenda':'Month',draft,editing,timer
const icons={Library:'M4 4v16m5-16v16m4-16 6 16',custom:'M4 5h16v15H4z M8 3v5m8-5v5M7 13h10',test:'M4 12l5 5L20 5',hang:'M2 5h20v5H2z M6 10v5m4-5v7m4-7v7m4-7v5',board:'M3 3h18l-5 18H3z M7 7h2m4 1h2m-7 5h2m2 4h1',Calendar:'M3 6h18v15H3z M7 3v6m10-6v6M3 11h18',Plan:'M5 5h14v16H5z M9 3h6v4H9z M9 12h6m-6 4h4',Logbook:'M4 20V4h16v16z M8 4v16m3-11h6m-6 4h4',climb:'M1 20 9 5l4 7 3-5 7 13z M6 11l3 2 2-2',technique:'M12 2a10 10 0 1 0 .01 0M12 7a5 5 0 1 0 .01 0M12 12l9-10',strength:'M6 4v16m-3-13v10m15-13v16m3-13v10M6 12h12',mobility:'M4 20C0 7 10 6 21 3c0 12-6 20-17 17zm0 0L15 10',clock:'M12 2a10 10 0 1 0 .01 0M12 6v6l4 2',arrow:'M4 12h16m-6-6 6 6-6 6',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7'}
const icon=k=>'<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
const btn=(a,t,c='',extra='')=>`<button type="button" class="${c}" data-act="${a}" ${extra}>${t}</button>`
const types={custom:'Session',test:'Test',climb:'Climbing',technique:'Mixed',board:'Board',hang:'Hangboard',strength:'Off wall',mobility:'Recovery'}
const rest=s=>s.rest+' rest day'+(s.rest===1?'':'s')
const warning=s=>conflicts(data.items,s).length?'⚠ ':''
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{toast('Storage unavailable. Changes last only until reload.')}render()}
function toast(t){(modal.open?modal:document.body).append($("#toast"));clearTimeout(timer);$('#toast').textContent=t;timer=setTimeout(()=>$('#toast').textContent='',4500)}
function show(title,html){
 modal.classList.remove("builder");document.body.append($("#toast"));modal.innerHTML='<div class="row"><h2>'+title+'</h2>'+btn('close','×','close','aria-label="Close"')+'</div>'+html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function render(){
 const {p,items,sample}=data
 items.sort((a,b)=>a.day.localeCompare(b.day))
 $('nav').innerHTML=['Calendar','Plan','Library','Logbook'].map(k=>btn(k,icon(k)+k,page===k?'active':'')).join('')
 const next=items.find(s=>s.results&&!s.done)||items.find(s=>!s.done&&s.day>=today),done=items.filter(s=>s.done),core=items.filter(s=>!s.optional),count=core.filter(s=>s.done).length
 const plan=custom()?landing(p):`<section class="banner"><small>${sample?'Sample plan':'My plan'} &nbsp; / &nbsp; ${p.months} month${p.months===1?'':'s'}</small><h1>${p.goal}</h1><div>${areas[focus(p)]} focus &nbsp;·&nbsp; ${p.days} days/week</div>${btn(sample?'mod:newPlan':'setup', (sample?'Create new plan':'Edit my plan')+icon('arrow'),'white')}</section>`
 const summary=`<section class="next"><div class="row"><small>Up next</small><span>${next?next.day===today?'Today':fmt(next.day,{weekday:'short',month:'short',day:'numeric'}):''}</span></div>${next?`<h2><i class="${next.type}">${icon(next.type)}</i>${esc(next.name)}</h2><div class="meta">${icon('clock')} ${next.minutes} min &nbsp; · &nbsp; ${warning(next)+rest(next)} after</div>${btn('open:'+next.id,'View session '+icon('arrow'),'link')}`:'<h2>No upcoming sessions</h2>'+btn('add','Add a session','link')}</section>`
 $('main').innerHTML=page==='Library'?libraryPage():page==='Calendar'?'<div class="hero">'+plan+summary+'</div>'+(custom()?phaseBar():'')+calendar():page==='Plan'&&custom()?'<div class="hero">'+plan+summary+'</div>'+phaseBar()+'<section class="panel"><h2>'+count+' of '+core.length+' completed</h2><p>Select a block to open its dates. Tap a day to schedule one or more sessions or tests.</p>'+named('plans','My plans')+'</section>':page==='Plan'?`<div class="hero">${plan}<section class="next"><small>Plan progress</small><h2>${count} of ${core.length} sessions</h2><progress value="${count}" max="${core.length}"></progress><p>${fmt(p.start)} – ${fmt(add(end(p),-1))} · ${p.extras} optional/week</p></section></div>
 <section class="panel"><div class="row"><h2>Assessment</h2>${btn('retest','Edit test','outline')}</div><p>${p.level} · ${esc(p.grade)} · ${gear(p).join(', ')}</p>${report(p)}${p.tests.map(t=>'<article><b>'+esc(t.name)+' · '+t.score+'/5</b><p>'+esc(t.text)+'</p></article>').join('')}<p>${rationale(p)}</p>${(data.history||[]).map(t=>'<article><small>Previous plan · '+fmt(t.date,{dateStyle:'medium'})+'</small><p>'+esc(fingerprint(t.h))+'</p><p>'+esc(t.h.repeatSetup)+'</p></article>').join('')}</section>`:
 `<section class="panel"><small>${sample?'Sample plan':'Training history'}</small><div class="row"><h1>Logbook</h1>${named('devices','Watch & Strava')}</div><p>${done.length} completed · ${done.reduce((n,s)=>n+s.minutes,0)} planned minutes</p>${done.slice().reverse().map(s=>'<article>'+fmt(s.day,{dateStyle:'medium'})+session(s)+activityLine(s.recording)+'<p>'+esc(s.notes)+'</p></article>').join('')||'Mark a session complete to see your notes here.'}</section>`
 $('main').insertAdjacentHTML('afterbegin','<div class="planline">'+named('plans','My plans ▾','link')+'<span>'+esc(sample?'Sample plan':labelPlan(p))+'</span>'+named('newPlan','＋ New plan','link')+'</div>')
 if(localStorage.getItem(draftKey))$('main').insertAdjacentHTML('afterbegin','<div class="row pending"><b>Assessment saved</b>'+btn('resume','Continue test','outline')+btn('discard','Discard','link')+'</div>')
 $('main').insertAdjacentHTML('beforeend','<footer>Saved only in this browser · '+btn('privacy','Privacy & installation','link')+'</footer>')
}
function session(s){
 return btn('open:'+s.id,`<b>${s.done?'✓':icon(s.type)}${s.kind==='Test'?'Test · ':''}${esc(s.name)}</b><span>${s.done&&sumResults(s)?sumResults(s)+' · ':''}${warning(s)}${s.minutes}m · ${rest(s)}${s.optional?' · Optional':''}</span>`,'event '+s.type,'draggable="true"')
}
function calendar(){
 let first=cursor.slice(0,8)+'01',d=date(first);d.setMonth(d.getMonth()+1)
 let from=monday(first),length=Math.ceil(gap(from,iso(d))/7)*7
 let cells=Array.from({length},(_,i)=>{
 const day=add(from,i),other=day.slice(0,7)!==first.slice(0,7),items=data.items.filter(s=>s.day===day)
 const phase=phaseAt(data.p,day)
 if(view==='Agenda'&&(other||custom()&&!phase))return ''
 if(custom()&&!phase)return '<div class="cell outside">'+date(day).getDate()+'</div>'
 return `<div data-day="${day}" class="cell ${other?'other':''} ${day===today?'today':''}">${btn('day:'+day,(view==='Agenda'?fmt(day,{weekday:'short'})+' ':'')+date(day).getDate(),'num','aria-label="Add session on '+fmt(day)+'"')}${phase?'<span class="phaseTag tone'+phase.i%3+'">'+esc(phase.name)+'</span>':''}${items.map(session).join('')|| (view==='Agenda'?btn('day:'+day,'＋ Add session','empty'):'')}</div>`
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
 show(esc(s.name),form('details',`<div class="tools">${named('run',s.done?'Review results':s.results?'Resume session':s.kind==='Test'?'Start test':'Start session','primary')+named('copy','Copy')+named('repeat','Repeat')+named('store','Save to library')}</div><p>${s.optional?'Optional · ':''}${esc(s.venue)} · ${s.minutes} min · ${fmt(s.day,{dateStyle:'medium'})}</p>
 ${activityLine(s.recording)}${heartReport(s)}
 <details><summary>Watch workout</summary><p>Generic FIT for compatible Garmin devices. Time targets become timed steps. Other exercises advance manually. Device displays may shorten cues. Use the instructions below for Suunto App.</p>${named('watchFile','Download workout FIT')}</details>
 <article><b>${rest(s)} recommended after</b><p>${s.rest?'Next training from '+fmt(add(s.day,s.rest+1))+'. ':'Easy recovery only. '}${next?'Currently '+Math.max(0,gap(s.day,next.day)-1)+' full days before '+esc(next.name)+'.':''}</p>${conflictText(s)}</article>
 ${s.sections||s.results?moduleDetails(s):s.blocks.map((b,i)=>'<article><b>'+(i+1)+'</b> &nbsp; '+esc(b)+'</article>').join('')}
 <p>Rest longer if needed. Stop for pain or loss of control.</p>
 <label>Session notes<textarea name="notes">${esc(s.notes)}</textarea></label>
 <label class="check"><input name="done" type="checkbox" ${s.done?'checked':''}>Completed</label>
 ${s.sections||s.results?'<div class="tools">'+(!s.results?named('modify','Edit'):'')+named('move','Move')+'</div>':btn('edit','Edit or move','outline')+named('modify','Set up sets & reps')} ${btn('delete','Delete','danger')}`,'Save session'))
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
 if(custom()&&!phaseAt(data.p,s.day))return toast('Select a date inside this plan.')
 if(!custom()&&s.optional&&(s.day<data.p.start||s.day>=end(data.p)||data.items.filter(t=>t.id!==s.id&&t.optional&&week(t.day)===week(s.day)).length>=data.p.extras)){
 toast('Choose a date in the plan with a free optional slot.');return
 }
 data.items=data.items.filter(t=>t.id!==s.id);data.items.push(s)
 cursor=s.day;modal.close();save()
 if(conflicts(data.items,s).length)toast('Short recovery gap. Check the flagged sessions.')
}
modal.oninput=()=>{
 if($('#modPlan'))phaseCount()
 if($('#modRepeat'))previewRepeat()
 updateLoad()
}
modal.onchange=e=>{
 if(e.target.id==='planInput')return loadPlanFile(e.target)
 if(e.target.id==='recording')return loadRecording(e.target)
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
 case 'modRun':return runSave('next')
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
 case 'details':commit({...editing,notes:v.notes,done:!!v.done});break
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
 case 'close':modal.close();return
 case 'Calendar':case 'Library':case 'Plan':case 'Logbook':page=a;break
 case 'today':cursor=custom()&&!phaseAt(data.p,today)?data.p.start:today;break
 case 'prev':case 'next':{const d=date(cursor);d.setMonth(d.getMonth()+(a==='next'?1:-1),1);cursor=iso(d);if(custom())cursor=cursor<data.p.start?data.p.start:cursor>finish()?finish():cursor;break}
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
 if(day&&s){editing={...s,day};if(conflicts(data.items,editing).length&&!editing.sections)edit();else commit(editing)}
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
function baseSession(s){
 const sections=s.sections||[{name:'Main',exercises:s.blocks.map((text,i)=>({name:'Exercise '+(i+1),description:text,unit:'',value:'',recovery:0}))}]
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
  try{localStorage.setItem(key,JSON.stringify(next))}catch{return toast('Storage full. Your existing plan is unchanged.')}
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
 if(!monitor||monitor.signal!==event.target||!modal.open||!$('#modRun'))return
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
 show('Watch & Strava','<p>Start a session and select Connect heart rate for compatible Bluetooth watches and browsers. For file transfers, use the options below. Crux has no direct cloud account sync.</p>'+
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
   '<p>If the date falls outside this plan, switch plans or correct the date first.</p>','Save to logbook'))
 }catch{input.value='';toast('Choose a valid single activity FIT, TCX or timed GPX up to 25 MB.')}
}
function logRecording(v){
 const match=data.items.find(s=>s.id===v.match)
 const s=match?clone(match):{day:v.day,name:v.name,minutes:Math.max(1,Math.round(recording.seconds/60)),type:'climb',id:uid(),venue:recording.provider,blocks:['Recorded activity'],notes:'',rest:1}
 if(custom()&&!phaseAt(data.p,s.day))return toast('Choose a date in this plan or switch plans.')
 s.recording=recording;s.done=true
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
  if(data.items.some(s=>!phaseAt(p,s.day)))return toast('Move sessions inside the new dates before shortening the plan.')
  data.p=p;cursor=p.start;modal.close();save()
 }else{
  const items=duplicate?data.items.map(s=>occurrence(s,add(p.start,gap(data.p.start,s.day)))).filter(t=>phaseAt(p,t.day)):[]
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
 show('Saved '+kind,'<p>Select a copy to customise.</p>'+list.map((t,i)=>named('pick:'+kind+':'+where+':'+i,'<b>'+esc(t.name)+'</b><span>'+esc(summaryOf(t))+'</span>','pick')).join('')+(list.length?'':'<p>No saved '+kind+' yet.</p>')+named(where==='day'?'backDay':'compose','Back'))
}
function dayTools(){
 const phase=phaseAt(data.p,selectedDay)
 show('Add to '+fmt(selectedDay),'<p>'+esc(phase?.name||labelPlan(data.p))+' · '+lineDate(selectedDay)+'</p><div class="tools">'+named('build','＋ New session','primary')+named('buildTest','＋ New test')+named('which:sessions:day','Saved sessions')+named('which:tests:day','Saved tests')+(clipboard?named('paste','Paste '+esc(clipboard.name)):'')+'</div>'+data.items.filter(s=>s.day===selectedDay).map(session).join(''))
}
function startBuild(t,existing=false){
 composer=t?baseSession(t):{kind:'Session',name:'',minutes:60,rest:1,venue:'Gym',sections:['Warm-up','Main','Cool-down'].map(name=>({name,exercises:[]}))}
 composer.day=selectedDay||cursor
 if(existing)composer.original=t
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
 '<div class="pair">'+numberField('sets'+k,'Sets',e.sets??1,1)+numberField('reps'+k,'Reps per set',e.reps??1,1)+'</div>'+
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
 field('day','Calendar date',s.day,'date',custom()?'min="'+data.p.start+'" max="'+finish()+'"':'')+
 '<div class="pair">'+numberField('minutes','Minutes',s.minutes,1,1440)+numberField('rest','Full rest days',s.rest,0,30)+'</div>'+field('venue','Location',s.venue)+
 '<p>Rename or reorder any section. Empty sections are skipped.</p>'+
 s.sections.map((b,i)=>'<section id="part'+i+'" class="part"><div class="row"><small>Section '+(i+1)+'</small>'+arrows('part',i)+'</div>'+field('part'+i,'Section name',b.name,'text','maxlength="75"')+b.exercises.map((e,j)=>exerciseEditor(e,i,j)).join('')+'<div class="tools">'+named('exercise:'+i,'＋ Exercise')+named('which:exercises:'+i,'Reuse exercise','link')+'</div></section>').join('')+
 '<div class="tools">'+named('section','＋ Section')+named('which:sections:all','Reuse section','link')+'</div><p>Saving adds reusable copies to your library. Future edits leave other dates unchanged.</p>'+(!s.original?named('only','Save to library only'):''),
 s.original?'Save changes':'Save & schedule'))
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
 if(s.original)Object.assign(item,{id:s.original.id,notes:s.original.notes,optional:s.original.optional,recording:s.original.recording,pulse:s.original.pulse,done:s.original.done})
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
 '<h3>Progression</h3><div class="pair">'+select('progression','Change',['Intensity','Volume'],'Intensity')+numberField('percent','Per repeat (%)',0,-99,100,0.1)+'</div>'+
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
function runSession(){
 const s=editing,all=flat(baseSession(s)),e=all[runStep],r=s.results?.[runStep]||{}
 show(esc(s.name),form('modRun',hrTools()+
 '<small>'+esc(e.section)+' · '+(runStep+1)+' of '+all.length+'</small><progress max="'+all.length+'" value="'+(runStep+1)+'"></progress><h2>'+esc(e.name)+'</h2><p class="preserve">'+esc(e.description)+'</p><div class="target"><span>Target <b>'+esc(labelValue(e))+'</b></span><span>Recovery <b>'+esc(recoveryLabel(e))+'</b></span></div>'+
 (e.sets!=null?'<div class="pair">'+numberField('actualSets','Sets done',r.sets??e.sets)+numberField('actualReps','Reps per set',r.reps??e.reps)+'</div>':'')+
 '<label>What did you actually do?<input name="actual" value="'+esc(r.actual)+'" placeholder="Actual load, grade, time or uneven sets"></label>'+
 numberField('percent','Success (%) · 0 if skipped',r.percent??100,0,100,1)+
 '<label>Exercise comment<textarea name="comment">'+esc(r.comment)+'</textarea></label><label>Session notes<textarea name="notes">'+esc(s.notes)+'</textarea></label>'+
 '<div class="tools">'+(runStep?named('previous','Previous'):'')+named('pauseRun','Save & pause')+'</div>',runStep===all.length-1?'Finish '+(s.kind==='Test'?'test':'session'):'Save & next'))
}
function runSave(action){
 const f=$('#modRun')
 if(!f.reportValidity())return
 const s=editing,{actual,percent,comment,notes,actualSets,actualReps}=dataOf(f)
 s.notes=notes
 s.results??=[]
 s.results[runStep]={actual,percent:+percent,comment,...(actualSets!=null?{sets:+percent?+actualSets:0,reps:+percent?+actualReps:0}:{})}
 if(action==='next')runStep++
 if(action==='previous')runStep--
 s.done=runStep===flat(baseSession(s)).length
 if(s.done||action==='pauseRun')disconnectHR()
 s.progress=runStep
 data.items[data.items.findIndex(t=>t.id===s.id)]=clone(s)
 save()
 if(s.done){modal.close();page='Logbook';render();toast('Completed · '+sumResults(s)+' average success')}
 else if(action==='pauseRun')modal.close()
 else runSession()
}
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
 case 'run':runStep=editing.done?0:editing.progress||0;return runSession()
 case 'previous':case 'pauseRun':return runSave(action)
 }
}

render()
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js')
