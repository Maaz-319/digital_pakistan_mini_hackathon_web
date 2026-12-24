// One shared device, one local class. No student accounts or network calls.
const labels = {
  teacher:['Teacher','استاد','استاد'],
  pupil:['Pupil','طالب علم','شاگرد'],
  progress:['Progress','پیش رفت','پیش رفت'],
  local:['Pass this phone between teacher and pupil. Everyone using it can see the work. Use nicknames only.','استاد اور طالب علم باری باری یہ فون استعمال کریں۔ کام سب کو نظر آئے گا۔ صرف فرضی نام لکھیں۔','استاد تے شاگرد واری واری ایہ فون ورتن۔ کم ساریاں نوں نظر آوے گا۔ صرف فرضی ناں لکھو۔'],
  new:['Create an assignment','نیا کام دیں','نواں کم دیو'],
  alias:['Nickname','فرضی نام','فرضی ناں'],
  question:['Question','سوال','سوال'],
  sample:['Use example','مثال لیں','مثال ورتو'],
  example:['A roti has 6 equal pieces. How many pieces make half?','ایک روٹی کے ۶ برابر ٹکڑے ہیں۔ کتنے ٹکڑے آدھی روٹی بنائیں گے؟','اک روٹی دے ۶ برابر ٹکڑے نیں۔ کِنّے ٹکڑے مل کے ادھی روٹی بنن گے؟'],
  assign:['Assign','کام دیں','کم دیو'],
  saved:['Assigned. Pass the phone to the pupil.','کام دے دیا گیا۔ فون طالب علم کو دیں۔','کم دے دِتّا اے۔ فون شاگرد نوں دیو۔'],
  missing:['Fill in the required fields.','ضروری خانے پُر کریں۔','ضروری خانے بھرو۔'],
  answer:['Your answer','آپ کا جواب','تہاڈا جواب'],
  send:['Submit answer','جواب جمع کریں','جواب جمع کرو'],
  sent:['Answer saved. Pass the phone to the teacher.','جواب محفوظ ہے۔ فون استاد کو دیں۔','جواب محفوظ اے۔ فون استاد نوں دیو۔'],
  correction:['Feedback (optional)','رائے (اختیاری)','رائے (جے چاہو)'],
  comment:['Teacher’s feedback','استاد کی رائے','استاد دی رائے'],
  right:['Mark correct','درست قرار دیں','ٹھیک دا نشان لاؤ'],
  wrong:['Ask for another try','دوبارہ کوشش کا کہیں','فیر کوشش لئی آکھو'],
  marked:['Mark saved. Check Progress.','نتیجہ محفوظ ہے۔ پیش رفت دیکھیں۔','نتیجہ محفوظ اے۔ پیش رفت ویکھو۔'],
  tasks:['Assignments','کام','کم'],
  noTasks:['No assignments yet. Create one in Teacher.','ابھی کوئی کام نہیں۔ استاد والے حصے میں کام دیں۔','ہجے کوئی کم نئیں۔ استاد والے حصے وچ کم دیو۔'],
  open:['To do','کرنا ہے','کرنا اے'],
  pending:['Awaiting marking','جانچ باقی ہے','جانچ باقی اے'],
  again:['Try again','دوبارہ کوشش کریں','فیر کوشش کرو'],
  yes:['Correct','درست','ٹھیک'],
  attempts:['Attempts','کوششیں','کوششاں'],
  work:['Attempt','کوشش','کوشش'],
  history:['See attempts','جوابات دیکھیں','جواب ویکھو'],
  clear:['Clear class records','کلاس کا ریکارڈ مٹائیں','جماعت دا ریکارڈ مٹاؤ'],
  confirm:['Delete all assignments, answers and marks on this phone?','کیا اس فون سے تمام کام، جوابات اور نتائج مٹا دیں؟','ایس فون توں سارے کم، جواب تے نتیجے مٹا دیئے؟'],
  issue:['Phone storage unavailable. Keep this page open to retain new work.','فون پر محفوظ نہیں ہو سکا۔ نیا کام رکھنے کے لیے یہ صفحہ کھلا رکھیں۔','فون تے محفوظ نئیں ہو سکیا۔ نواں کم رکھن لئی ایہ صفحہ کھلا رکھو۔']
}
const storageKey = 'missed-step:class:1:' + new URL('.', location.href).pathname
let tasks = [], storageIssue = false
try {
  const records = JSON.parse(localStorage.getItem(storageKey) || '[]')
  if (Array.isArray(records)) tasks = records.filter(r => r && typeof r.alias === 'string' &&
    typeof r.q === 'string' && Array.isArray(r.answers) && r.answers.every(a => a &&
      typeof a.value === 'string' && typeof a.note === 'string' &&
      ['yes','again','pending'].includes(a.result)))
} catch { storageIssue = true }
let view = 'teacher', message = '', nickname = '', question = '', example = false
const drafts = new Map()
const last = task => task.answers[task.answers.length - 1]
const status = task => last(task)?.result || 'open'

export function teacher(root, lang) {
  const t = key => labels[key][lang === 'pa' ? 2 : lang === 'ur' ? 1 : 0]
  const node = (parent,tag,text='',cls='') => {
    const e = document.createElement(tag)
    e.className = cls
    e.textContent = text
    parent.append(e)
    return e
  }
  const box = (parent, cls) => node(parent,'div','',cls)
  const button = (parent,key,fn,primary=false) => {
    const b = node(parent,'button',t(key),primary?'primary':'secondary')
    b.type = 'button'
    b.onclick = fn
    return b
  }
  const input = (parent,key,value,max,update) => {
    const label = node(parent,'label',t(key),'stack')
    const field = node(label,'input')
    field.type = 'text'
    field.dir = 'auto'
    field.autocomplete = 'off'
    field.required = key !== 'correction'
    field.maxLength = max
    field.value = value
    field.oninput = () => update(field.value)
    field.style.cssText = 'width:100%;box-sizing:border-box;min-width:0'
    return field
  }
  function refresh(note='',write=false) {
    if(write) {
      try {
        localStorage.setItem(storageKey,JSON.stringify(tasks))
        storageIssue = false
      } catch { storageIssue = true }
    }
    message = note
    teacher(root,lang)
    root.querySelector('[aria-pressed="true"]')?.focus()
  }
  root.replaceChildren()
  const page = box(root,'stack')
  page.style.cssText = 'min-width:0;overflow-wrap:anywhere'
  const nav = box(page,'row')
  for(const key of ['teacher','pupil','progress']){
    const b = button(nav,key,()=>{view=key;refresh()},view===key)
    b.setAttribute('aria-pressed',String(view===key))
  }
  node(page,'p',t('local'),'muted')
  if(storageIssue)node(page,'p',t('issue')).setAttribute('role','alert')
  const alert = node(page,'p',message?t(message):'')
  alert.setAttribute('role','status')
  alert.hidden = !message
  const required = field => {
    if(field.value.trim())return true
    alert.hidden = false
    alert.textContent = t('missing')
    field.focus()
    return false
  }
  if(view==='teacher'){
    const panel = box(page,'card stack')
    node(panel,'h3',t('new'))
    const who = input(panel,'alias',nickname,24,v=>nickname=v)
    const ask = input(panel,'question',example?t('example'):question,200,v=>{question=v;example=false})
    const row = box(panel,'row')
    button(row,'sample',()=>{ask.value=t('example');example=true;question='';ask.focus()})
    button(row,'assign',()=>{
      if(!required(who)||!required(ask))return
      tasks.push({alias:who.value.trim(),q:example?'':ask.value.trim(),answers:[]})
      nickname=question=''
      example=false
      refresh('saved',true)
    },true)
  }
  if(!tasks.length){
    node(page,'p',t('noTasks'),'muted')
    return
  }
  if(view==='progress'){
    const grid = box(page,'grid')
    for(const alias of new Set(tasks.map(r=>r.alias))){
      const group = tasks.filter(r=>r.alias===alias)
      const card = box(grid,'card stack')
      node(card,'h3',alias).dir='auto'
      const row = box(card,'row')
      for(const state of ['tasks','yes','again','pending','open','attempts']){
        const n = state==='tasks'?group.length:state==='attempts'?group.reduce((s,r)=>s+r.answers.length,0):group.filter(r=>status(r)===state).length
        node(row,'span',t(state)+' '+n,'pill')
      }
    }
  }
  node(page,'h3',t('tasks'))
  const list = box(page,'grid')
  const priority = r => view==='teacher'?Number(status(r)!=='pending'):Number(!['open','again'].includes(status(r)))
  for(const r of [...tasks].reverse().sort((a,b)=>priority(a)-priority(b))){
    const card = box(list,'card stack')
    const row = box(card,'row')
    node(row,'h3',r.alias).dir='auto'
    node(row,'span',t(status(r)),'pill')
    node(card,'p',r.q||t('example')).dir='auto'
    if(r.answers.length){
      const drawAnswer = (parent,a,i) => {
        node(parent,'strong',t('work')+' '+i+' — '+t(a.result))
        node(parent,'p',a.value).dir='auto'
        if(a.note){
          node(parent,'strong',t('comment'))
          node(parent,'p',a.note).dir='auto'
        }
      }
      drawAnswer(card,last(r),r.answers.length)
      if(r.answers.length>1){
        const details = node(card,'details')
        node(details,'summary',t('history'))
        r.answers.slice(0,-1).forEach((a,i)=>drawAnswer(details,a,i+1))
      }
    }
    if(view==='pupil'&&['open','again'].includes(status(r))){
      const answer = input(card,'answer',drafts.get(r)||'',200,v=>drafts.set(r,v))
      button(card,'send',()=>{
        if(!required(answer))return
        r.answers.push({value:answer.value.trim(),note:'',result:'pending'})
        drafts.delete(r)
        refresh('sent',true)
      },true)
    }
    if(view==='teacher'&&status(r)==='pending'){
      const note = input(card,'correction',drafts.get(r)||'',200,v=>drafts.set(r,v))
      const mark = result=>{
        Object.assign(last(r),{result,note:note.value.trim()})
        drafts.delete(r)
        refresh('marked',true)
      }
      const buttons = box(card,'row')
      button(buttons,'right',()=>mark('yes'),true)
      button(buttons,'wrong',()=>mark('again'))
    }
  }
  if(view==='teacher'){
    button(page,'clear',()=>{
      if(!window.confirm(t('confirm')))return
      tasks=[]
      drafts.clear()
      nickname=question=''
      example=false
      refresh('',true)
    })
  }
}

