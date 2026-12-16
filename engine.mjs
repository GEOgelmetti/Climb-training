export const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
export const date=s=>new Date(s+'T12:00:00')
export function add(s,n){let d=date(s);d.setDate(d.getDate()+n);return iso(d)}
export const gap=(a,b)=>Math.round((date(b)-date(a))/86400000)
export function end(p){
 const d=date(p.start),day=d.getDate()
 d.setMonth(d.getMonth()+p.months,1)
 d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))
 return iso(d)
}
export const areas=['Footwork','Body tension','Sequence reading','Endurance','Finger strength','Repeat capacity','Conditioning']
export const hasWall=p=>!!(p.boulder||p.rope||p.board)
export const eligible=p=>p.hang&&p.ready&&p.level!=='New'
export const canHang=p=>eligible(p)&&p.fingers?.seconds>=7&&p.fingers.reserve>=2
export const boardName=p=>p.board+(p.angle!=null?' · '+p.angle+'°':'')
export function tests(p){
 const rope=p.goal==='Rope climbing'
 if(!hasWall(p))return []
 const prompts=[
 'Make ten foot placements on easy holds. Count one point for each pair of precise first contacts.',
 rope?'Count five controlled high steps without pulling yourself up with your arms.':'On large holds, count up to five reaches without losing either foot.',
 rope?'Preview five sections of an easy line, including rests. Count correct predictions.':'Predict five hand moves on a fresh easy problem or route. Check each as you climb.',
 rope?'On a comfortable route or low traverse, count up to five relaxed sections of six moves.':'Link up to five easy four-move sequences with a minute between. Count smooth repeats.'
 ]
 return (eligible(p)?[1,3]:[0,1,2,3]).map(i=>({area:i,name:areas[i],text:prompts[i],score:null}))
}
function movement(p){
 const weights=p.goal==='Bouldering'?[1,1.35,1.15,.8]:[1,.9,1.1,1.4]
 let best=6,high=-1
 p.tests.forEach((t,i)=>{
  const area=t.area??i,value=(6-t.score)*weights[area]
  if(value>high){high=value;best=area}
 })
 return best
}
export function focus(p){
 if(!canHang(p))return movement(p)
 const h=p.fingers
 if(h.seconds<10)return 4
 if(h.reps<3)return 4
 if(h.reps<5)return 5
 if(p.tests.some(t=>t.score<=2))return movement(p)
 return p.goal==='Rope climbing'?5:4
}
export function rationale(p){
 const base='Every fourth week reduces volume. Repeat the same tests when rested after the block. Change one variable at a time.'
 if(!eligible(p))return (hasWall(p)?'Your goal and lowest weighted movement score guide the main sets. ':'No climbing surface selected. The plan uses off-wall conditioning. ')+base
 if(!canHang(p))return 'The short hang left too little margin or lasted under 7 seconds. Dedicated hangs are paused. Use more support on a fresh retest. '+base
 const h=p.fingers
 const why=h.seconds<10?'Build steady short holds before adding repeaters.':h.reps<3?'Repeaters are paused. Check assistance before retesting.':h.reps<5?'Repeatability was limited at the tested support. Use easier intervals.':focus(p)<4?'The wall check showed a bigger priority. Maintain one finger session most weeks.':'Your benchmark supports a discipline-specific emphasis.'
 return why+' '+base
}
export function fingerprint(h){
 const load=h.support==='Feet supported'?'feet supported':(h.mass+h.delta).toFixed(1)+' kg ('+Math.round(100*(h.mass+h.delta)/h.mass)+'% of body weight)'
 return h.edge+' mm · '+h.grip+' · '+load+' · '+h.seconds+' s with '+h.reserve+' s spare · '+h.reps+'/6 repeats'
}
function sessionData(type,name,venue,minutes,rest,blocks,optional=false){
 return {type,name,venue,minutes,rest,blocks,optional,done:false,notes:''}
}
function dose(p,week){
 const weak=p.level==='New'||p.tests.some(t=>t.score<=2)
 const base=weak?2:p.level==='Experienced'?4:3
 return week%4===3?2:base+Number(week%4>0)
}
const cues=[
 'Watch each toe until weighted. Count adjustments.',
 'Turn a hip toward the wall and maintain toe pressure through the reach.',
 'Preview four moves. Change one choice after the first attempt.',
 'Find a balanced stance and relax your grip for two breaths.'
]
const warm='Warm up for 15–20 min. Raise your pulse, mobilise shoulders and hips, then build up gradually on easy holds. Skip loading if sore or unusually tired. Stop for pain or loss of control.'
function fingerSession(p,week){
 const h=p.fingers,f=focus(p)
 const repeat=h.seconds===10&&h.reps>=3&&(f===5?week%4!==1:f===4?week%4===1:p.goal==='Rope climbing')
 const setup=h.support==='Feet supported'?'Keep feet supported as in your test.':h.delta>0?'Test reference only · '+fingerprint(h)+'. Use body weight or less today.':'Use at least the assistance from your test ('+(-h.delta)+' kg).'
 const reps=Math.min(5,h.reps-1)
 const seconds=Math.min(8,h.seconds-1)
 const sets=repeat?(week%4===0||h.reps<5?2:3):Math.min(4,dose(p,week))
 const main=repeat?
 sets+' sets of '+reps+' repeats · 7 s on / 3 s off. Use more foot support than on the single hold. Rest 3 min between sets. Keep one clean repeat in reserve.':
 sets+' × '+seconds+' s · Rest 3 min between hangs. Keep at least 2 s in reserve. Step down under control.'
 const blocks=[warm,'Hangboard · Two hands, '+h.edge+' mm, '+h.grip+'. Keep shoulders active. '+setup+' Add foot support whenever needed. Never chase a missed rep.',
 main,repeat?'Use the repeater test setup or easier · '+h.repeatSetup:'If the last rep slows or your grip changes, stop the set.']
 if(p.rope||p.boulder)blocks.push('After a full rest, transfer to 2 easy '+(p.rope&&(!p.boulder||p.goal==='Rope climbing')?'top-rope sections with a competent belayer':'low traverses')+' on large holds. '+cues[movement(p)]+' Rest 2 min between. Skip if fatigued.')
 else blocks.push('Finish with 2 rounds of 5 dead bugs per side and 6 easy wall push-ups. Rest 90 s.')
 blocks.push('Log support, completed time and margin. Keep the same edge and load through this block.')
 return sessionData('hang',repeat?'Hangboard repeaters':'Short hangs + control','Hangboard'+(p.rope||p.boulder?' + wall':''),p.rope||p.boulder?55:40,2,blocks)
}
function boardSession(p,week,light){
 const rope=p.goal==='Rope climbing',n=light?2:dose(p,week)
 const easy=light||p.level==='New'||(eligible(p)&&!canHang(p))
 const cycle=Math.floor(week/4)%3
 const accessory=p.band?'8 light band presses':p.weights?'6 gentle goblet squats with a light dumbbell':'6 wall push-ups'
 const tasks=['Keep one benchmark and try a new line in a contrasting style.','Revisit a familiar sequence, then mirror its hardest move where possible.','Link the start and finish of a familiar line before trying a new one.']
 const blocks=[warm,'Use '+boardName(p)+' with large holds and feet on. '+(easy?'Keep all efforts easy.':'Choose moderate moves you can repeat without cutting loose.')+' If no easy line is available, switch to floor conditioning.',
 tasks[cycle]+' '+cues[movement(p)],
 rope?n+' circuits of '+(easy?6:week%4===2?12:9)+' linked moves. Include a planned shake-out. Rest 3 min between circuits.':
 n+' efforts of '+(easy?3:week%4===2?6:4)+' moves. Rest 3–4 min between attempts. Stop if contact accuracy drops.',
 'Off wall · '+(light?1:2)+' rounds of '+accessory+' and 5 slow dead bugs per side. Rest 90 s.',
 'Cool down off the wall. Log the problem, angle and clean moves. Keep angle fixed when comparing attempts.']
 return sessionData('board',rope?'Board circuits':'Board boulders',boardName(p),light?35:55,light?1:2,blocks)
}
export function workout(p,type,week,optional=false){
 const deload=week%4===3,light=optional||deload
 if(type==='hang'){
  if(canHang(p)&&!light)return fingerSession(p,week)
  type='strength'
 }
 if(type==='board'&&!p.board)type='climb'
 if(type==='board'||(['climb','technique'].includes(type)&&p.board&&!p.boulder&&!p.rope)){
  const s=boardSession(p,week,light||type==='technique')
  return {...s,optional}
 }
 if(!hasWall(p)&&type!=='mobility')type='strength'
 const f=movement(p),n=light?2:dose(p,week)
 if(type==='mobility')return sessionData(type,'Active recovery','Off wall',20,0,[
 'Walk easily for 10 minutes.','Move shoulders and hips gently through a comfortable range for 5 minutes.','Review the last session and write down one movement to try.'],optional)
 if(type==='strength'){
  const tools=[p.band&&'Light band rows · 8 easy reps',p.weights&&'Light dumbbell squats · 6 controlled reps',p.bar&&'Feet-supported bar pulls · 5 smooth reps'].filter(Boolean)
  const exercise=tools[week%tools.length]||'Wall push-ups · 8 easy reps'
  return sessionData(type,'Core + conditioning','Off wall',light?25:35,1,[
   'Warm up · 8 min of gentle marching and shoulder circles.',
   Math.min(n,3)+' rounds · '+(week%2?'Side plank from knees for 15 s per side and 6 split squats per side.':'5 dead bugs per side and 8 slow calf raises.'),
   exercise+' per round. Rest 90 s between rounds. Leave at least two reps in reserve.',
   'Finish with easy hip mobility and walking.'],optional)
 }
 const rope=p.goal==='Rope climbing',mixed=type==='technique',easy=light||mixed||p.level==='New'||(eligible(p)&&!canHang(p))
 const venue=p.rope&&(rope||!p.boulder)?'Rope wall':'Boulder wall'
 const line=venue==='Rope wall'?'a familiar top-rope route with a competent belayer':'a low traverse or boulder'
 const endurance=rope||mixed||focus(p)===3
 const phase=Math.floor(week/4)%3
 const main=endurance?
 n+' × '+(easy?8:[12,16,14][phase])+' moves at '+(easy?'easy':'comfortable')+' effort. '+(phase===1&&!easy?'Link two sections with a planned shake-out.':'Keep a steady rhythm and breathe through each reach.')+' Rest '+(easy?2:3)+' min between bouts.':
 n+' attempts on '+(easy?3:phase===0?4:6)+' '+(easy?'easy':'moderately challenging')+' moves. '+(phase===2?'Rehearse the crux, then link it from the start.':'Alternate a familiar line with a new one.')+' Rest 3 min between attempts.'
 return sessionData(type,mixed?'Movement + laps':rope?'Route endurance':endurance?'Boulder links':'Boulder sequences',venue,light?35:mixed?50:65,mixed||light?1:2,[
 warm,'Use '+line+' at or below your comfortable grade ('+p.grade+'). Practise on two easy sections. '+cues[f],
 main,'Finish with 2 × 5 dead bugs per side. Walk for 5 min and log completed moves.'],optional)
}
export function generate(p){
 const items=[]
 for(let w=0;add(p.start,w*7)<end(p);w++){
  const light=w%4===3,hang=canHang(p)&&!light,board=p.board&&!light
  const wall=p.boulder||p.rope
  // Two demanding sessions require a 3 + 4 day split. Keep other work light.
  const transfer=hang&&board&&wall&&w%4===2
  const first=transfer?'board':hang?'hang':board?'board':wall?'climb':'strength'
  const second=transfer?'climb':board&&hang&&(!wall||w%4!==1)?'board':wall?'climb':board?'board':'strength'
  const single=light?(wall?'technique':'strength'):w%4===1&&board?'board':w%4===2&&wall?'climb':first
  const double=hang&&(board||wall)||board&&wall
  const pattern=[
   [],[single],
   [first,double?second:wall&&w%2===0?'technique':'strength'],
   [first,double?second:wall?'technique':'strength','strength'],
   [first,'mobility',double?second:wall?'technique':'strength','strength'],
   [first,'mobility',double?second:wall?'technique':'strength','mobility','strength']
  ][p.days]
  const offsets=[[],[0],[0,3],[0,3,5],[0,1,3,5],[0,1,3,4,5]][p.days]
  pattern.forEach((type,i)=>{
   const day=add(p.start,w*7+offsets[i])
   if(day>=end(p))return
   let session=workout(p,type,w)
   if(offsets[i]===5&&items.some(t=>t.day===add(day,-2)&&t.rest===2))
    session=sessionData('mobility','Easy legs + mobility','Off wall',20,0,[
     'Take a complete rest day if tired. Otherwise keep this session conversational and finger-free.',
     'Walk for 10 min. Do two gentle rounds of 5 unloaded sit-to-stands and 5 ankle rocks per side.',
     'Finish with relaxed hip rotations. Skip pulling and loaded grip work.'])
   if(light&&i===0&&(hasWall(p)||eligible(p)))session.blocks.push('Lighter week · Keep effort easy. When fresh, repeat the benchmarks under identical conditions. Replace a training effort with the test and leave two full recovery days before loading again.')
   items.push({...session,day,id:w+'-'+i})
  })
 }
 return items
}
export function conflicts(items,s){
 if(!s.rest)return []
 return items.filter(t=>t.id!==s.id&&t.rest&& (t.day<s.day?gap(t.day,s.day)<=t.rest:gap(s.day,t.day)<=s.rest))
}

export const grades=['1','2','3','3+',...['4','5','6','7','8','9'].flatMap(n=>['a','a+','b','b+','c','c+'].map(letter=>n+letter))].slice(0,-1)
export function periods(p){
 let start=p.start
 return p.phases.map((b,i)=>{
  const finish=add(start,b.days-1),part={...b,start,finish,i}
  start=add(finish,1)
  return part
 })
}
export function phaseAt(p,day){
 return p.phases&&periods(p).find(b=>day>=b.start&&day<=b.finish)
}
export function repeatSeries(source,until,interval,change,selected,step=5,metric='intensity'){
 if(!['sets','reps','intensity'].includes(metric))throw Error('Choose a progression target.')
 if(!Number.isInteger(interval)||interval<1||!Number.isFinite(change)||change<=-100||step<=0||!Number.isFinite(step))throw Error('Check interval, percentage and grade step.')
 const count=Math.floor(gap(source.day,until)/interval)
 if(!Number.isFinite(count)||count<1||count>366)throw Error('Choose an end date that produces 1–366 repeats.')
 return Array.from({length:count},(_,i)=>{
  const n=i+1,copy=structuredClone(source)
  copy.day=add(source.day,n*interval)
  copy.sections.forEach((section,j)=>{
   if(!selected.includes(j))return
   for(const e of section.exercises){
    if(metric!=='intensity'){
     // Keep the other dimension fixed and round only after compounding.
     const value=Math.max(1,Math.round((e[metric]??1)*(1+change/100)**n))
     if(!Number.isFinite(value)||value>9999)throw Error('Volume exceeds 9,999. Reduce the change or duration.')
     e[metric]=value
    }else if(e.unit==='French grade'){
     const shift=Math.trunc(n*change/step)
     e.value=grades[Math.max(0,Math.min(grades.length-1,grades.indexOf(e.value)+shift))]
    }else if(e.unit){
     const result=Number(e.value)*(1+change/100)**n
     if(!Number.isFinite(result)||result>1000000)throw Error('Progression exceeds the supported range. Reduce the change or duration.')
     e.value=Math.round(result*100)/100
    }
   }
  })
  return copy
 })
}

// Rebuild incoming plans from a small allowlist. Never merge a file into local state.
export function readPlan(raw){
 const check=ok=>{if(!ok)throw Error('Invalid Crux plan. Check the file format, dates and exercise targets.')}
 const str=(s,max=150,empty=false)=>{check(typeof s==='string'&&s.length<=max&&(empty||s.trim()));return s}
 const num=(v,min,max,whole=true)=>{check(Number.isFinite(v)&&v>=min&&v<=max&&(!whole||Number.isInteger(v)));return v}
 const list=(a,max,empty=false)=>{check(Array.isArray(a)&&a.length<=max&&(empty||a.length));return a}
 check(raw?.format==='crux-plan'&&raw.version===1)
 const start=str(raw.start,10)
 check(/^20\d\d-\d\d-\d\d$/.test(start)&&iso(date(start))===start)
 const phases=list(raw.phases,1095).map(b=>({name:str(b.name,55),days:num(b.days,1,1095)}))
 const length=num(phases.reduce((n,b)=>n+b.days,0),1,1095)
 const exercise=e=>{
  const unit=e.unit
  check(['','Weight','Time','French grade'].includes(unit))
  if(unit==='French grade')check(grades.includes(e.value))
  const value=unit==='French grade'?e.value:unit?num(e.value,0,1000000,false):''
  return {name:str(e.name,100),description:str(e.description,16000,true),unit,value,sets:num(e.sets,1,9999),reps:num(e.reps,1,9999),repRest:num(e.repRest,0,86400),recovery:num(e.recovery,0,86400)}
 }
 const sessions=list(raw.sessions,2000,true).map(s=>{
  check(['Session','Test'].includes(s.kind))
  return {offset:num(s.offset,0,length-1),name:str(s.name,90),kind:s.kind,minutes:num(s.minutes,1,1440),rest:num(s.rest,0,30),venue:str(s.venue,300),optional:s.optional===true,
   sections:list(s.sections,100).map(b=>({name:str(b.name,75),exercises:list(b.exercises,300).map(exercise)}))}
 })
 return {format:'crux-plan',version:1,title:str(raw.title,70),start,phases,sessions}
}
export function sharePlan({p,items},sharing=true){
 const custom=!!p.phases
 const length=custom?p.length:gap(p.start,end(p))
 const sessions=items.filter(s=>!s.unplanned&&gap(p.start,s.day)>=0&&gap(p.start,s.day)<length).map(s=>{
  const sections=s.sections||[{name:'Main',exercises:s.blocks.map((description,i)=>({name:'Step '+(i+1),description,unit:'',value:'',recovery:0}))}]
  return {...s,offset:gap(p.start,s.day),kind:s.kind||'Session',sections:sections.map(b=>({name:b.name,exercises:b.exercises.map(e=>{
   let description=e.description
   if(sharing){
    if(description.startsWith('Hangboard ·')&&description.includes('Test reference only'))description='Use your own comfortable grip, edge and assistance. Stop before form fades.'
    if(description.startsWith('Use the repeater test setup or easier'))description='Use your own tested assistance or easier.'
    if(p.fingers?.repeatSetup)description=description.replaceAll(p.fingers.repeatSetup,'your own assistance')
    if(p.grade)description=description.replaceAll('comfortable grade ('+p.grade+')','comfortable grade')
   }
   return {...e,description,sets:e.sets??1,reps:e.reps??1,repRest:e.repRest??0,recovery:e.recovery??0}
  })}))}
 })
 return readPlan({format:'crux-plan',version:1,title:p.title||p.goal,start:p.start,phases:p.phases||[{name:p.goal,days:length}],sessions})
}
export function restorePlan(file,start,title){
 const clean=readPlan({...file,start,title})
 const length=clean.phases.reduce((n,b)=>n+b.days,0)
 const p={title:clean.title,start:clean.start,length,phases:clean.phases}
 const items=clean.sessions.map(({offset,...s})=>({...s,day:add(start,offset),id:crypto.randomUUID(),type:s.kind==='Test'?'test':'custom',done:false,notes:''}))
 return {p,items}
}

const fitEpoch=Date.UTC(1989,11,31)
function fitCRC(bytes){
 let crc=0
 for(const value of bytes){
  crc^=value
  for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xa001:0)
 }
 return crc
}
export function activitySummary(time,seconds,bpm,calories){
 const d=new Date(time)
 if(!Number.isFinite(d.getTime())||d.getFullYear()<1990||d.getFullYear()>2100||!(seconds>=1&&seconds<=604800))throw Error('Missing activity start or duration.')
 return {day:iso(d),start:d.toISOString(),seconds:Math.round(seconds),bpm:bpm>0&&bpm<255?Math.round(bpm):null,calories:calories>0&&calories<65535?Math.round(calories):null}
}
export function readActivityFit(bytes){
 const fail=()=>{throw Error('Choose a complete FIT activity recording, not a workout or route.')}
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 const header=bytes[0]
 if(bytes.length<14||![12,14].includes(header)||String.fromCharCode(...bytes.slice(8,12))!=='.FIT')fail()
 const end=header+view.getUint32(4,true)
 if(end+2!==bytes.length||fitCRC(bytes)!==0)fail()
 const defs=[]
 let pos=header,activity=false,result
 const byte=()=>{if(pos>=end)fail();return bytes[pos++]}
 while(pos<end){
  const tag=byte(),compressed=tag&128,id=compressed?(tag>>5)&3:tag&15
  if(!compressed&&(tag&64)){
   byte()
   const little=byte()===0
   const message=view.getUint16(pos,little);pos+=2
   const fields=[]
   for(let n=byte();n;n--)fields.push([byte(),byte(),byte()])
   if(tag&32)for(let n=byte();n;n--){byte();fields.push([-1,byte(),byte()])}
   defs[id]={little,message,fields}
   continue
  }
  const def=defs[id]
  if(!def)fail()
  const values={}
  for(const [field,size] of def.fields){
   if(compressed&&field===253)continue
   if(pos+size>end)fail()
   if(def.message===0||def.message===18){
    const value=size===1?bytes[pos]:size===2?view.getUint16(pos,def.little):size===4?view.getUint32(pos,def.little):null
    if(value!==null&&value!==2**(8*size)-1)values[field]=value
   }
   pos+=size
  }
  if(def.message===0)activity=values[0]===4
  if(def.message===18){
   if(result)throw Error('Select a recording with one sport session.')
   result=activitySummary(fitEpoch+values[2]*1000,(values[8]||values[7])/1000,values[16],values[11])
  }
 }
 if(!activity||!result)fail()
 return result
}
export function watchWorkout(s){
 const steps=[]
 const push=(name,notes,seconds=0,rest=false)=>{
  if(steps.length>=50)throw Error('More than 50 watch steps. Split this session into smaller workouts.')
  steps.push({name,notes,seconds,rest})
 }
 for(const b of s.sections)for(const e of b.exercises){
  const sets=e.sets||1,reps=e.reps||1
  const individual=e.unit==='Time'
  for(let i=1;i<=sets;i++){
   for(let j=1;j<=(individual?reps:1);j++){
    const goal=e.unit==='Weight'?e.value+' kg':e.unit==='French grade'?e.value:''
    const count=individual?j+'/'+reps:reps+' reps'+(e.repRest?' with '+e.repRest+'s rest per rep':'')
    push(e.name,b.name+' · Set '+i+'/'+sets+' · '+count+' '+goal+' '+e.description,e.unit==='Time'?e.value:0)
    if(individual&&j<reps&&e.repRest)push('Rest','Between reps',e.repRest,true)
   }
   if(e.recovery)push('Recover','Recovery',e.recovery,true)
  }
 }
 if(!steps.length)throw Error('Add exercises first.')
 const body=[],u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)]
 const textField=(v,n)=>{
  const buf=new Uint8Array(n)
  new TextEncoder().encodeInto(String(v),buf.subarray(0,n-1))
  return [...buf]
 }
 const define=(id,num,fields)=>body.push(64|id,0,0,...u16(num),fields.length,...fields.flat())
 define(0,0,[[0,1,0],[1,2,132],[2,2,132],[3,4,140],[4,4,134]])
 body.push(0,5,...u16(255),...u16(1),...u32(crypto.getRandomValues(new Uint32Array(1))[0]||1),...u32(Math.floor((Date.now()-fitEpoch)/1000)))
 define(1,26,[[4,1,0],[6,2,132],[8,32,7],[11,1,0]])
 body.push(1,0,...u16(steps.length),...textField(s.name,32),0)
 define(2,27,[[254,2,132],[0,32,7],[1,1,0],[2,4,134],[3,1,0],[4,4,134],[7,1,0],[8,128,7]])
 steps.forEach((t,i)=>body.push(2,...u16(i),...textField(t.name,32),t.seconds?0:5,...u32(Math.round(t.seconds*1000)),2,...u32(0),t.rest?1:0,...textField(t.notes,128)))
 const header=[14,16,...u16(2100),...u32(body.length),46,70,73,84]
 return new Uint8Array([...header,...u16(fitCRC(header)),...body,...u16(fitCRC(body))])
}
