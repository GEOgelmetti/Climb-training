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
export const areas=['Footwork','Body tension','Sequence reading','Endurance']
export function tests(p){
 const rope=p.goal==='Rope climbing',wall=p.boulder||p.rope
 return [
 wall?'On easy terrain, count precise first placements across 10 steps. Score one point per two clean steps, rounding down.':'Step to a floor mark 10 times. Count two precise landings per point.',
 wall?(rope?'On five easy high steps, keep your hips close as you stand.':'Try five controlled reaches on large holds without cutting feet.'):'Try five slow bird dogs without twisting your trunk.',
 wall?(rope?'Preview five sections of an easy line, including rests. Count correct predictions.':'Predict five hand moves on a fresh easy problem or route. Check each as you climb.'):'Imagine five moves from a climbing video on pause. Compare with the next sequence.',
 wall?(rope?'On a comfortable route or low traverse, count up to five relaxed sections of six moves.':'Link up to five easy four-move sequences with a minute between. Count smooth repeats.'):'Try five 30-second bouts of easy marching with equal rest. Count comfortable bouts.'
 ].map((text,i)=>({name:areas[i],text,score:null}))
}
export function focus(p){
 const weights=p.goal==='Bouldering'?[1,1.35,1.15,.8]:[1,.9,1.1,1.4]
 let scores=p.tests.map((t,i)=>(6-t.score)*weights[i])
 return scores.indexOf(Math.max(...scores))
}
export function workout(p,type,week,optional=false){
 const f=focus(p),rope=p.goal==='Rope climbing',easy=week%4===3,home=type==='strength'||type==='mobility',light=optional||easy||type==='mobility'
 const n=light?2:Math.min(5,(p.level==='New'||p.tests[f].score<2?2:3)+week%4)
 const venue=home?'Off wall':p.rope&&(rope||!p.boulder)?'Rope wall':'Boulder wall'
 const line=venue==='Rope wall'?'a familiar top-rope route with a competent belayer':'an easy low traverse'
 const skill=[
 'Silent feet · Watch each toe until weighted. Repeat without readjusting.',
 'Hip turns · Turn one hip in before reaching. Compare with facing the wall.',
 'Read and repeat · Predict the next four holds, climb, then revise one choice.',
 'Rest positions · Find a balanced stance and loosen your grip for two breaths.'
 ][f]
 const floor=[
 'Slow calf raises · 8 reps, pause at the top.',
 'Dead bugs · 5 slow reps per side, keep the back steady.',
 'Visual rehearsal · Recall a climb and sketch alternate foot placements.',
 'Easy marching · 90 seconds at a conversational pace.'
 ][f]
 const tools=[p.band&&'Light band rows · 8 easy reps',p.weights&&'Light dumbbell squats · 6 controlled reps',p.bar&&'Feet-supported bar pulls · 5 smooth reps, keep weight on feet'].filter(Boolean)
 const exercise=tools[week%tools.length]||'Wall push-ups · 8 easy reps'
 const main=type==='climb',tech=type==='technique'
 const name=type==='mobility'?'Active recovery':home?['Balance & legs','Core strength','Core & rehearsal','Aerobic base'][f]:tech?['Precision feet','Body positioning','Route reading','Rest & rhythm'][f]:rope?'Route endurance':'Boulder sequences'
 const minutes=light?30:home?35:tech?50:65
 const blocks=type==='mobility'?['Walk easily for 10 minutes.','Move shoulders and hips gently through a comfortable range for 5 minutes.','Review the last session and write down one movement to try.']:
 home?['Warm up · 8 min of gentle marching and shoulder circles.',n+' rounds · '+floor,exercise+' per round. Rest 90 seconds between rounds.','Finish with easy hip mobility and walking.']:
 ['Warm up · 15 min of walking, shoulder circles, hip mobility and very easy climbing.','On '+line+' at or below your comfortable grade ('+p.grade+'). '+skill,
 n+' rounds · '+(tech?'Use six easy moves. Change one foot placement each round and compare balance.':rope?'Link '+(light?6:12)+' easy moves with steady breathing and a planned pause halfway.':'Pick four '+(light||p.level==='New'?'easy':'moderate')+' moves. Try two solutions, then repeat the smoother one.')+' Rest '+(main?3:2)+' min between efforts. Stop before form fades.',
 'Cool down · Walk for 5 min. Record what worked.']
 return {type,name,venue,minutes:type==='mobility'?20:minutes,rest:type==='mobility'?0:main&&!light?2:1,blocks,optional,done:false,notes:''}
}
export function generate(p){
 let items=[],wall=p.rope||p.boulder
 for(let w=0;add(p.start,w*7)<end(p);w++){
 const pattern=wall?([[],[w%4===3?'strength':w%2?'technique':'climb'],['climb',w%2?'strength':'technique'],['climb','technique','strength'],['climb','mobility','technique','strength'],['climb','mobility','technique','mobility','strength']][p.days]):Array.from({length:p.days},(_,i)=>i%2?'mobility':'strength')
 const offsets=[[],[0],[0,3],[0,3,5],[0,1,3,5],[0,1,3,4,5]][p.days]
 pattern.forEach((type,i)=>{
 const day=add(p.start,w*7+offsets[i])
 if(day<end(p))items.push({...workout(p,type,w),day,id:w+'-'+i})
 })
 }
 return items
}
export function conflicts(items,s){
 if(!s.rest)return []
 return items.filter(t=>t.id!==s.id&&t.rest&& (t.day<s.day?gap(t.day,s.day)<=t.rest:gap(s.day,t.day)<=s.rest))
}
