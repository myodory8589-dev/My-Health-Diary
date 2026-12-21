const TZ='Asia/Seoul', tables={
 일일:'01_일일건강기록 저녁컨디션 운동여부 메모',
 아침:'02_아침기록 수면시작 수면종료 수면분 수면의질 컨디션 증상 메모',
 복약:'03_복약기록 약물ID 예정시간 실제시간 용량 상태 메모',
 약물:'04_약물정보 약명 효능 부작용 주의사항 출처 확인일',
 증상:'05_증상기록 발생시간 증상명 강도 지속분 메모',
 운동:'08_운동기록 시작시간 유형 운동분 강도 운동전 운동후 통증 메모 층수 반복 거리km 걸음수 부위 내용 산이름 거리m 운동명 목표달성'
}
const extras={계단:'층수 반복',스트레칭:'',걷기:'거리km 걸음수',헬스:'부위 내용',등산:'산이름 거리km',수영:'거리m',기타:'운동명'}
const choices={운동여부:['운동 없음','운동함','미기록'],상태:['미기록','복용','미복용'],유형:Object.keys(extras),강도:['낮음','보통','높음']}
const scores='저녁컨디션 수면의질 컨디션 운동전 운동후'.split(' ')
const nums='지속분 운동분 층수 반복 거리km 걸음수 거리m'.split(' ')
function fields_(k){return tables[k].split(' ').slice(1)}
function header_(k){return ['ID','날짜',...fields_(k),'수정시각']}
function check_(ok,msg){if(!ok)throw Error(msg||'입력값을 확인하세요.')}
function date_(d){
 check_(typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&!isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d,'날짜 오류')
 return d
}
function today_(){return Utilities.formatDate(new Date(),TZ,'yyyy-MM-dd')}
function prop_(){return PropertiesService.getScriptProperties()}
function owner_(){
 const email=Session.getActiveUser().getEmail()
 check_(email&&email===Session.getEffectiveUser().getEmail()&&email===prop_().getProperty('OWNER'),'개인 소유자 계정과 설정을 확인하세요.')
}
function lock_(fn){
 owner_()
 const l=LockService.getScriptLock()
 l.waitLock(15000)
 try{return fn()}finally{try{SpreadsheetApp.flush()}finally{l.releaseLock()}}
}
function tab_(b,k,create){
 const name='MHD_'+tables[k].split(' ')[0],h=header_(k)
 let s=b.getSheetByName(name)
 if(!s&&create){
  s=b.insertSheet(name)
  s.getRange(1,1,1,h.length).setValues([h])
  s.setFrozenRows(1)
 }
 check_(s&&s.getLastColumn()===h.length&&JSON.stringify(s.getRange(1,1,1,h.length).getDisplayValues()[0])===JSON.stringify(h),'앱 전용 탭 또는 열 이름을 확인하세요.')
 return s
}
// Only available in the bound spreadsheet editor. A web app has no active book.
function setupDiary(){
 const b=SpreadsheetApp.getActiveSpreadsheet(),p=prop_()
 const email=Session.getActiveUser().getEmail()
 check_(b&&email&&email===Session.getEffectiveUser().getEmail()&&b.getOwner()?.getEmail()===email,'본인 소유 시트의 편집기에서 실행하세요.')
 check_(b.getId()!=='1LytCjRnlvEreZScckzx5nHudDSzXREqt_-XiHeWMZj0','공유 원본입니다. 파일 → 사본 만들기를 선택하세요.')
 check_(!p.getProperty('BOOK')||p.getProperty('BOOK')===b.getId(),'새 개인 시트에서 시작하세요.')
 if(!p.getProperty('OWNER'))p.setProperty('OWNER',email)
 setup_()
}
function enableCalendar(){
 owner_()
 const b=SpreadsheetApp.getActiveSpreadsheet(),p=prop_()
 check_(b&&b.getId()===p.getProperty('BOOK')&&b.getOwner()?.getEmail()===p.getProperty('OWNER'),'먼저 시트 편집기에서 setupDiary를 실행하세요.')
 check_(/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(p.getProperty('WEB_APP_URL')||''),'본인의 정식 웹 앱 URL을 WEB_APP_URL 속성에 저장하세요.')
 connectCalendar_()
}
function setup_(){
 lock_(()=>{
  const b=SpreadsheetApp.getActiveSpreadsheet(),p=prop_()
  check_(b.getOwner().getEmail()===p.getProperty('OWNER')&&(!p.getProperty('BOOK')||p.getProperty('BOOK')===b.getId()),'소유권 확인 필요')
  for(const k in tables)tab_(b,k,true)
  p.setProperty('BOOK',b.getId())
 })
}
function doGet(){
 owner_()
 return HtmlService.createHtmlOutputFromFile('Index').setTitle('My Health Diary').addMetaTag('viewport','width=device-width, initial-scale=1')
}
function read_(){
 const book=SpreadsheetApp.openById(prop_().getProperty('BOOK')),data={}
 for(const k in tables){
  const h=header_(k),s=tab_(book,k)
  data[k]=s.getDataRange().getDisplayValues().slice(1).map((v,i)=>{
   const r={_row:i+2}
   h.forEach((f,j)=>r[f]=v[j])
   return r
  })
 }
 return {book,data}
}
function snapshot_(data){
 const p=prop_()
 return {data,alarmTimes:alarmTimes_(),today:today_(),tables,extras,choices,scores,nums,enabled:!!p.getProperty('CAL'),pending:p.getKeys().filter(x=>x.startsWith('Q_')).length}
}
function loadDiary(){return lock_(()=>snapshot_(read_().data))}
function prepare_(data,k,a){
 check_(Object.prototype.hasOwnProperty.call(tables,k)&&a&&typeof a==='object')
 const d=date_(a.날짜),list=data[k]
 const old=list.find(x=>x.ID===a.ID)
 check_(/^[a-f0-9-]{36}$/.test(a.ID)&&(!old?!a.수정시각:old.날짜===d&&old.수정시각===a.수정시각),'이미 저장되었거나 변경되었습니다. 새로고침하세요.')
 const same=x=>x.날짜===d&&x.ID!==a.ID
 if(['일일','아침'].includes(k))check_(!list.some(same),'해당 날짜의 기존 기록을 수정하세요.')
 const r={ID:a.ID,날짜:d,수정시각:new Date(Math.max(Date.now(),old?Date.parse(old.수정시각)+1:0)).toISOString()}
 for(const f of fields_(k)){
  let v=String(a[f]??'').trim()
  if(['수면분','목표달성'].includes(f))continue
  if(k==='운동'&&fields_(k).indexOf(f)>=8&&!(extras[a.유형]||'').split(' ').includes(f))v=''
  const optional=['메모','통증','증상','실제시간','효능','부작용','주의사항','저녁컨디션','지속분'].includes(f)||(k==='운동'&&fields_(k).indexOf(f)>=8&&!String(extras[a.유형]||'').split(' ').includes(f))
  check_(v||optional,f+' 항목을 입력하세요.')
  check_(v.length<=1000&&!/^[=']/.test(v),f+' 길이 또는 첫 문자 오류')
  if(v){
   if(choices[f])check_(choices[f].includes(v))
   if(scores.includes(f))check_(/^[1-5]$/.test(v))
   if(nums.includes(f))check_((f==='거리km'?/^\d+(\.\d+)?$/:/^\d+$/).test(v)&&+v>0&&+v<=(f==='운동분'?1440:1000000))
   if(/시간$|^수면(시작|종료)$/.test(f))check_(/^([01]\d|2[0-3]):[0-5]\d$/.test(v))
   if(f==='확인일')check_(date_(v)<=today_())
   if(f==='출처')check_(/^https:\/\/([\w-]+\.)*mfds\.go\.kr(\/\S*)?$/i.test(v),'식약처 공식 주소를 입력하세요.')
  }
  r[f]=v
 }
 if(k==='아침'){
  const minutes=t=>60*Number(t.slice(0,2))+Number(t.slice(3))
  const m=(minutes(r.수면종료)-minutes(r.수면시작)+1440)%1440
  check_(m>0,'수면 시작과 종료를 다르게 입력하세요.')
  r.수면분=String(m)
 }
 if(k==='복약'){
  check_(data.약물.some(x=>x.ID===r.약물ID),'약물정보를 먼저 등록하세요.')
  check_((r.상태==='복용')===!!r.실제시간,'복용한 경우에만 실제시간을 입력하세요.')
  check_(!list.some(x=>same(x)&&x.약물ID===r.약물ID&&x.예정시간===r.예정시간),'기존 복약 건을 수정하세요.')
 }
 if(k==='일일'&&data.운동.some(x=>x.날짜===d))check_(r.운동여부==='운동함','운동 기록이 있습니다.')
 if(k==='운동'){
  check_(!data.일일.some(x=>x.날짜===d&&x.운동여부==='운동 없음'),'먼저 저녁 기록의 운동 여부를 운동함으로 변경하세요.')
  if(r.유형==='스트레칭')r.목표달성=+r.운동분>=30?'달성':'미달'
  check_(!list.some(x=>same(x)&&x.시작시간===r.시작시간&&x.유형===r.유형),'같은 운동이 있습니다.')
 }
 return {old,r}
}
function saveDiary(k,a){
 return lock_(()=>{
  const {book,data}=read_(),{old,r}=prepare_(data,k,a),s=tab_(book,k),h=header_(k)
  const p=prop_()
  if(p.getProperty('CAL')&&k!=='약물')p.setProperty('Q_'+r.날짜,'1')
  s.getRange(old?old._row:s.getLastRow()+1,1,1,h.length).setNumberFormat('@').setValues([h.map(f=>r[f]||'')])
  SpreadsheetApp.flush()
  if(old)Object.assign(old,r)
  else data[k].push(r)
  return snapshot_(data)
 })
}
function alarmTimes_(){return JSON.parse(prop_().getProperty('ALARM_TIMES')||'["07:00","22:30"]')}
function saveAlarmTimes(am,pm){
 lock_(()=>{
  check_([am,pm].every(t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t))&&am<pm,'아침을 저녁보다 이른 시각으로 설정하세요.')
  const p=prop_(),today=today_()
  if(p.getProperty('CAL')){
   const {data}=read_()
   const dates=new Set(Object.keys(data).filter(k=>k!=='약물').flatMap(k=>data[k].map(r=>r.날짜)))
   for(const d of dates)if(d>today)p.setProperty('Q_'+d,'1')
  }
  prop_().setProperty('ALARM_TIMES',JSON.stringify([am,pm]))
 })
 return refreshCalendar()
}
function sync_(cal,d,data,url){
 const at=t=>new Date(d+'T'+t+':00+09:00')
 const rows=k=>data[k].filter(x=>x.날짜===d)
 const meds=rows('복약')
 const done=meds.length&&meds.every(x=>x.상태!=='미기록')&&(rows('운동').length||rows('일일').some(x=>x.운동여부!=='미기록'))
 const times=alarmTimes_(),base=+at('00:00')+300000
 const events=cal.getEvents(new Date(base),new Date(base+86400000))
 for(const [i,flag] of [rows('아침').length,done].entries()){
  const time=times[i],slot=i?'저녁':'아침',legacy=i?'22:30':'07:00'
  const start=new Date(+at(time)+300000),end=new Date(+start+600000)
  const title='MHD '+slot+' '+time+' · '+(flag?'기록 완료':'기록 확인')
  const ev=events.find(e=>{
   const t=+e.getStartTime(),name=e.getTitle()
   return t>=base&&t<base+86400000&&(name.startsWith('MHD '+slot+' ')||name.startsWith('MHD '+legacy+' · '))
  })
  if(ev){
   if(+ev.getStartTime()!==+start)ev.setTime(start,end).removeAllReminders().addPopupReminder(5)
   if(ev.getTitle()!==title)ev.setTitle(title)
   if(ev.getDescription()!==url)ev.setDescription(url)
  }
  else cal.createEvent(title,start,end,{description:url}).setVisibility(CalendarApp.Visibility.PRIVATE).removeAllReminders().addPopupReminder(5)
 }
}
function retry_(){
 return lock_(()=>{
  const p=prop_(),id=p.getProperty('CAL')
  if(!id)return
  const cal=CalendarApp.getCalendarById(id),url=p.getProperty('WEB_APP_URL')||ScriptApp.getService().getUrl()
  check_(cal&&cal.isOwnedByMe()&&!cal.isMyPrimaryCalendar()&&cal.getTimeZone()===TZ&&url&&url.endsWith('/exec'),'전용 달력 및 배포를 확인하세요.')
  const {data}=read_()
  const next=[0,1,2].map(i=>'Q_'+Utilities.formatDate(new Date(Date.now()+i*86400000),TZ,'yyyy-MM-dd'))
  for(const key of next)p.setProperty(key,'1')
  for(const key of [...new Set([...next,...p.getKeys().filter(x=>x.startsWith('Q_'))])].slice(0,12)){
   try{sync_(cal,date_(key.slice(2)),data,url);p.deleteProperty(key)}catch(e){}
  }
  return snapshot_(data)
 })
}
function refreshCalendar(){return retry_()||loadDiary()}
function installClock_(){
 owner_()
 if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='retry_'))ScriptApp.newTrigger('retry_').timeBased().everyMinutes(30).create()
 retry_()
}

function connectCalendar_(){
 lock_(()=>{
  const p=prop_()
  check_(p.getProperty('BOOK')&&ScriptApp.getService().getUrl(),'먼저 설치와 비공개 배포를 완료하세요.')
  if(!p.getProperty('CAL')){
   const cal=CalendarApp.createCalendar('개인 기록',{timeZone:TZ,selected:true})
   p.setProperty('CAL',cal.getId())
  }
 })
 installClock_()
}

function onOpen(){
 SpreadsheetApp.getUi().createMenu('건강 일지')
  .addItem('일지 열기','openMyDiary')
  .addItem('내 캘린더 연결','linkMyCalendar').addToUi()
}
function openMyDiary(){
 setupDiary()
 SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutputFromFile('Index').setWidth(960).setHeight(720),'My Health Diary')
}
function linkMyCalendar(){
 setupDiary()
 const ui=SpreadsheetApp.getUi(),url=ScriptApp.getService().getUrl()
 check_(url&&url.endsWith('/exec'),'먼저 이 사본을 나만 액세스할 수 있는 웹 앱으로 배포하세요.')
 if(ui.alert('내 캘린더 연결','본인 전용 배포 주소와 일치하는지 확인하세요. 개인 기록 캘린더에 일정과 5분 전 알림을 설정합니다.\n'+url,ui.ButtonSet.OK_CANCEL)!==ui.Button.OK)return
 prop_().setProperty('WEB_APP_URL',url)
 enableCalendar()
 ui.alert('개인 기록 캘린더를 연결했습니다. 휴대폰에서 동기화와 알림을 확인하세요.')
}
