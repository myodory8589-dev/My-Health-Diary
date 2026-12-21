const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const src=f=>fs.readFileSync(__dirname+'/../src/'+f,'utf8')
const code=src('Code.gs'),html=src('Index.html')
new vm.Script(html.split('<script>')[1].split('</script>')[0])
const sheets={},props={},user={getEmail:()=>'test'}
let fail=false
const book={
 getId:()=>1,getOwner:()=>user,getSheetByName:n=>sheets[n],
 insertSheet(n){
  const rows=[]
  return sheets[n]={
   getRange(i){return {setNumberFormat(){return this},setValues([v]){if(fail)throw Error('offline');rows[i-1]=v},getDisplayValues:()=>[rows[i-1]]}},
   getDataRange:()=>({getDisplayValues:()=>rows}),setFrozenRows(){},getLastColumn:()=>rows[0].length,getLastRow:()=>rows.length
  }
 }
}
const events=[]
let broken=true
const cal={isOwnedByMe:()=>true,isMyPrimaryCalendar:()=>false,getTimeZone:()=> 'Asia/Seoul',
 getEvents:(start,end)=>events.filter(e=>+e.start>=+start&&+e.start<+end),
 createEvent(title,start,end,{description}){
  if(broken)throw Error('calendar offline')
  const e={start,getStartTime(){return this.start},setTime(t){this.start=t;return this},getTitle:()=>title,getDescription:()=>description,setTitle:t=>title=t,setVisibility(){return this},removeAllReminders(){return this},addPopupReminder(m){assert.equal(m,5)}}
  events.push(e);return e
 }}
const ctx=vm.createContext({
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k],setProperty:(k,v)=>props[k]=v,deleteProperty:k=>delete props[k],getKeys:()=>Object.keys(props)})},
 Session:{getActiveUser:()=>user,getEffectiveUser:()=>user},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
 SpreadsheetApp:{openById:()=>book,getActiveSpreadsheet:()=>book,flush(){}},
 Utilities:{formatDate:d=>d.toISOString().slice(0,10)},ScriptApp:{getService:()=>({getUrl:()=> 'demo/dev'})},
 CalendarApp:{getCalendarById:()=>cal,Visibility:{PRIVATE:1}}
})
vm.runInContext(code,ctx)
ctx.Session.getActiveUser=()=>({getEmail:()=> 'different'})
assert.throws(()=>ctx.setupDiary())
assert.equal(props.OWNER,undefined)
ctx.Session.getActiveUser=()=>user
ctx.setupDiary();ctx.setupDiary()
assert.equal(props.OWNER,'test')
assert.equal(props.BOOK,book.getId())
assert.equal(Object.keys(sheets).length,6)
ctx.Session.getActiveUser=()=>({getEmail:()=>''})
assert.throws(()=>ctx.loadDiary())
ctx.Session.getActiveUser=()=>user
const entry=x=>({ID:crypto.randomUUID(),날짜:ctx.today_(),...x})
const save=ctx.saveDiary
const m=entry({수면시작:'23:30',수면종료:'07:10',수면의질:4,컨디션:3})
assert.throws(()=>save('아침',{...m,날짜:'2026-02-29'}))
assert.throws(()=>save('아침',{...m,메모:'=1'}))
fail=true;assert.throws(()=>save('아침',m));fail=false
assert.equal(ctx.loadDiary().data.아침.length,0)
props.CAL='test'
assert.throws(()=>ctx.retry_())
props.WEB_APP_URL='demo/exec'
const first=save('아침',m).data.아침[0]
assert.equal(first.수면분,'460')
assert.throws(()=>save('아침',m))
assert.throws(()=>save('아침',entry({...m,ID:crypto.randomUUID()})))
const edited=save('아침',{...first,컨디션:5})
assert.equal(edited.data.아침[0].컨디션,'5')
assert.throws(()=>save('아침',{...first,수정시각:'stale'}))
const drug=entry({약명:'가상 항목',출처:'https://nedrug.mfds.go.kr/',확인일:ctx.today_()})
save('약물',drug)
const dose=entry({약물ID:drug.ID,예정시간:'12:00',상태:'복용',용량:'가상'})
assert.throws(()=>save('복약',dose))
save('복약',{...dose,실제시간:'12:01'})
assert.throws(()=>save('복약',{...dose,ID:crypto.randomUUID(),상태:'미기록'}))
const w={시작시간:'08:00',운동분:29,강도:'보통',운동전:3,운동후:4,층수:1,반복:1,거리km:1,거리m:10,산이름:'가상',걸음수:100,부위:'가상',내용:'가상',운동명:'가상'}
for(const 유형 of Object.keys(edited.extras))save('운동',entry({...w,유형}))
assert.equal(ctx.loadDiary().data.운동[1].목표달성,'미달')
assert.equal(save('운동',entry({...w,유형:'스트레칭',운동분:30,시작시간:'10:00'})).data.운동.at(-1).목표달성,'달성')
assert.throws(()=>save('일일',entry({운동여부:'운동 없음'})))
save('증상',entry({발생시간:'12:30',증상명:'테스트',강도:'낮음'}))
assert.equal(ctx.retry_().pending,3)
broken=false
assert.equal(ctx.retry_().pending,0)
ctx.retry_()
assert.equal(events.length,6)
assert.ok(events.every(e=>e.getDescription()==='demo/exec'))
assert.equal(events.filter(e=>e.getTitle().endsWith('완료')).length,2)
assert.ok(events.every(e=>!e.getTitle().includes('가상')))
console.log('PASS: syntax, setup, ownership, save/reload, validation, concurrency guards, exercise, medication, calendar retry')
if(process.argv[2]){
 const demo=html.replace('<script>',`<script>
 const demoServer=(()=>{
 ${code}
 function today_(){return new Date(Date.now()+32400000).toISOString().slice(0,10)}
 const data=Object.fromEntries(Object.keys(tables).map(k=>[k,[]]))
 let alarmTimes=['07:00','22:30']
 return (name,k,a)=>{
 if(name==='saveAlarmTimes')alarmTimes=[k,a]
 if(name==='saveDiary'){
 const {old,r}=prepare_(data,k,a)
 if(old)Object.assign(old,r);else data[k].push(r)
 }
 return {data,alarmTimes,today:today_(),tables,extras,choices,scores,nums,enabled:false,pending:0}
 }
 })()
 </script><script>`).replace(/return new Promise.*google.script.run.*/, 'return Promise.resolve(demoServer(name,...args))').replace('서울 · 개인 일지','체험판 · 새로고침 시 삭제 · 가상 자료만 입력').replace('저장했습니다.','체험판 메모리에만 저장했습니다.')
 fs.writeFileSync(process.argv[2],demo)
}

assert.throws(()=>ctx.saveAlarmTimes('24:00','22:30'))
assert.throws(()=>ctx.saveAlarmTimes('09:30','09:30'))
for(const e of events)e.setTitle(e.getTitle().replace(/아침 |저녁 /,''))
assert.equal(ctx.saveAlarmTimes('08:15','23:59').pending,0)
assert.equal(ctx.loadDiary().alarmTimes.join(','),'08:15,23:59')
ctx.retry_()
assert.equal(events.length,6)
assert.equal(events.filter(e=>e.start.toISOString().slice(11,16)==='23:20').length,3)
assert.equal(events.filter(e=>e.start.toISOString().slice(11,16)==='15:04').length,3)
assert.equal(ctx.saveAlarmTimes('07:00','22:30').pending,0)
assert.equal(events.length,6)
console.log('PASS: alarm changes, legacy migration, midnight rollover and repeat sync')
delete props.CAL
let created=0
ctx.CalendarApp.createCalendar=(name,options)=>{
 assert.equal(options.timeZone,'Asia/Seoul')
 created++
 return {getId:()=> 'personal'}
}
ctx.ScriptApp.getProjectTriggers=()=>[{getHandlerFunction:()=> 'retry_'}]
ctx.Session.getActiveUser=()=>({getEmail:()=> 'different'})
assert.throws(()=>ctx.connectCalendar_())
assert.equal(created,0)
ctx.Session.getActiveUser=()=>user
assert.throws(()=>ctx.enableCalendar())
props.WEB_APP_URL='https://script.google.com/macros/s/EXAMPLE/exec'
for(const event of events)event.setDescription=url=>{event.getDescription=()=>url}
ctx.enableCalendar()
ctx.enableCalendar()
assert.ok(events.every(e=>e.getDescription()===props.WEB_APP_URL))
assert.equal(props.CAL,'personal')
assert.equal(created,1)
for (const override of [{isOwnedByMe:()=>false},{isMyPrimaryCalendar:()=>true}]) {
 ctx.CalendarApp.getCalendarById=()=>({...cal,...override})
 assert.throws(()=>ctx.retry_())
}
console.log('PASS: personal calendar ownership, isolation and reuse')
