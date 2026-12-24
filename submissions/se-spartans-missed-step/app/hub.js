// Each skill has a worked example and two checks. A missed skill remains
// available for revision until the learner answers that skill correctly.
const courses = [
  {
    name: ['Maths','ریاضی','حساب'],
    skills: [
      {
        name: ['Equal shares','برابر حصے','برابر حصے'],
        lesson: ['Share 6 mangoes between two friends. Give each friend one at a time. Each gets 3. Double 3 to check.','۶ آم دو دوستوں میں ایک ایک کر کے بانٹیں۔ دونوں کو ۳ آم ملیں گے۔ جانچیں کہ ۳ اور ۳ مل کر ۶ ہوتے ہیں۔','۶ امب دو دوستاں وچ اک اک کر کے ونڈو۔ دوواں نوں ۳، ۳ امب ملن گے۔ ویکھو ۳ تے ۳ رل کے ۶ بن دے نیں۔'],
        checks: [
          [['What is half of 10 mangoes?','۱۰ آموں میں سے آدھے کتنے ہیں؟','۱۰ امباں وچوں ادھے کِنّے نیں؟'],['4','5','6'],1],
          [['Share 8 dates equally between two people. How many each?','۸ کھجوریں دو لوگوں میں برابر بانٹیں۔ ہر ایک کو کتنی ملیں گی؟','۸ کھجوراں دو جیاں وچ برابر ونڈو۔ ہر اک نوں کِنّیاں ملن گئیاں؟'],['4','6','2'],0]
        ]
      },
      {
        name: ['Adding tens','دہائیاں جمع کرنا','دہائیاں جوڑنا'],
        lesson: ['Adding 10 adds one ten. The ones stay the same. For example, 23 + 10 = 33.','۱۰ جمع کرنے سے ایک دہائی بڑھتی ہے۔ اکائی وہی رہتی ہے۔ مثال کے طور پر ۲۳ جمع ۱۰ برابر ۳۳۔','۱۰ جوڑن نال اک دہائی ودھدی اے۔ اکائی اوہی رہندی اے۔ جیویں ۲۳ وچ ۱۰ جوڑو تے ۳۳ بن دے نیں۔'],
        checks: [[['42 + 10 = ?'],['43','52','62'],1],[['35 + 10 = ?'],['36','40','45'],2]]
      }
    ]
  },
  {
    name: ['English','انگریزی','انگریزی'],
    skills: [
      {
        name: ['One and many','واحد اور جمع','اک تے کئی'],
        lesson: ['For many naming words, add s to show more than one. One kite, two kites.','انگریزی میں کئی ناموں کی جمع بنانے کے لیے آخر میں s لگاتے ہیں۔ ایک پتنگ kite اور دو پتنگیں kites۔','انگریزی وچ کئی ناواں دی جمع بناؤن لئی آخر تے s لاؤ۔ اک پتنگ kite تے دو پتنگاں kites۔'],
        checks: [
          [['Choose the word for two books.','دو کتابوں کے لیے درست لفظ چنیں۔','دو کتاباں لئی ٹھیک لفظ چنو۔'],['book','booking','books'],2],
          [['Choose the word for three cats.','تین بلیوں کے لیے درست لفظ چنیں۔','تِن بلیاں لئی ٹھیک لفظ چنو۔'],['cats','cat','catting'],0]
        ]
      },
      {
        name: ['Action words','کام بتانے والے الفاظ','کم دسن والے لفظ'],
        lesson: ['An action word tells what someone does. In “I jump”, jump is the action.','کام بتانے والے لفظ کو فعل کہتے ہیں۔ جملے “I jump” میں jump کا مطلب ہے کودنا۔','کم دسن والے لفظ نوں فعل آکھدے نیں۔ “I jump” وچ jump دا مطلب اے چھال مارنا۔'],
        checks: [
          [['Find the action in “Birds fly high”.','“Birds fly high” میں کام بتانے والا لفظ چنیں۔','“Birds fly high” وچ کم دسن والا لفظ چنو۔'],['Birds','fly','high'],1],
          [['Find the action in “We read books”.','“We read books” میں فعل چنیں۔','“We read books” وچ فعل چنو۔'],['We','books','read'],2]
        ]
      }
    ]
  },
  {
    name: ['Science','سائنس','سائنس'],
    skills: [
      {
        name: ['Water and ice','پانی اور برف','پانی تے برف'],
        lesson: ['Ice melts into water when warmed. Water turns into ice when it gets cold enough.','گرمی سے برف پگھل کر پانی بنتی ہے۔ بہت ٹھنڈا ہونے پر پانی جم کر برف بن جاتا ہے۔','گرمی نال برف پگھل کے پانی بن دی اے۔ بہت ٹھنڈا ہووے تے پانی جم کے برف بن جاندا اے۔'],
        checks: [
          [['What happens to ice in a warm room?','گرم کمرے میں برف کا کیا ہوتا ہے؟','گرم کمرے وچ برف نوں کی ہوندا اے؟'],[['It melts','پگھلتی ہے','پگھل دی اے'],['It grows','بڑھتی ہے','ودھدی اے']],0],
          [['How can we make ice from water?','پانی سے برف کیسے بنائیں؟','پانی توں برف کِنج بنائیے؟'],[['Boil it','ابالیں','ابالو'],['Freeze it','جمائیں','جماؤ']],1]
        ]
      },
      {
        name: ['Plant parts','پودے کے حصے','بوٹے دے حصے'],
        lesson: ['Roots take up water from soil. Green leaves use sunlight to make food.','جڑیں مٹی سے پانی لیتی ہیں۔ سبز پتے سورج کی روشنی سے خوراک بناتے ہیں۔','جڑاں مٹی وچوں پانی لیندیاں نیں۔ ہرے پتے دھپ نال خوراک بناندے نیں۔'],
        checks: [
          [['Which part takes up water from soil?','کون سا حصہ مٹی سے پانی لیتا ہے؟','کیہڑا حصہ مٹی وچوں پانی لیندا اے؟'],[['Flowers','پھول','پھلّ'],['Roots','جڑیں','جڑاں']],1],
          [['Which part uses sunlight to make food?','کون سا حصہ دھوپ سے خوراک بناتا ہے؟','کیہڑا حصہ دھپ نال خوراک بناندا اے؟'],[['Green leaves','سبز پتے','ہرے پتے'],['Roots','جڑیں','جڑاں']],0]
        ]
      }
    ]
  }
]

const key = 'missed-step:hub:v1:' + new URL('.',location.href).pathname
const fresh = () => ({view:'home', id:0, question:0, answer:null, 
  scores:Array.from({length:6},()=>({attempts:0,correct:0,review:false}))})
function read() {
  try {
    const v = JSON.parse(localStorage.getItem(key))
    if (v && ['home','lesson','quiz','feedback'].includes(v.view) &&
      Number.isInteger(v.id) && v.id >= 0 && v.id < 6 && [0,1].includes(v.question) &&
      (v.view !== 'feedback' || Number.isInteger(v.answer) && v.answer >= 0 &&
        v.answer < courses[v.id>>1].skills[v.id%2].checks[v.question][1].length) &&
      Array.isArray(v.scores) && v.scores.length === 6 && v.scores.every(s =>
        Number.isSafeInteger(s.attempts) && Number.isSafeInteger(s.correct) &&
        s.attempts >= s.correct && s.correct >= 0 && typeof s.review === 'boolean')) return v
  } catch {}
  return fresh()
}
let state = read()
let saved = true
export function stats() {
  return courses.map((_, i) => {
    const [a,b] = state.scores.slice(2*i,2*i+2)
    return {attempts:a.attempts+b.attempts, correct:a.correct+b.correct}
  })
}
export function hub(root,lang,openLab) {
  const tr = a => typeof a === 'string' ? a : a[{ur:1,pa:2}[lang] || 0] ?? a[0]
  const ui = (...args) => tr(args)
  const add = (parent, tag, label, cls='') => {
    const el = document.createElement(tag)
    el.className = cls
    if (label) el.textContent = label
    parent.append(el)
    return el
  }
  const button = (parent,label,fn,cls='secondary') => {
    const el = add(parent,'button',label,cls)
    el.type = 'button'
    el.onclick = fn
    return el
  }
  function go(view) {
    state.view = view
    try { localStorage.setItem(key,JSON.stringify(state)); saved = true } catch { saved = false }
    hub(root,lang,openLab)
    const h = root.querySelector('h2')
    h.tabIndex = -1
    h.focus()
  }
  function start(id) {
    state.id = id
    state.question = state.scores[id].attempts % 2
    state.answer = null
    go('lesson')
  }
  root.replaceChildren()
  const page = add(root,'div','','stack')
  const home = ui('Learning hub','سبق گھر','سبق گھر')
  const revision = ui('Revise','دہرائیں','دہراؤ')
  const progress = s => ui('Correct','درست','ٹھیک') + ' ' + s.correct + '  /  ' + ui('Attempts','کوششیں','کوششاں') + ' ' + s.attempts
  if (!saved) add(page,'p',ui('Progress is only available until you close or reload this page.','صفحہ بند کرنے یا دوبارہ کھولنے سے پیش رفت ختم ہو جائے گی۔','صفحہ بند کرن یا دوبارہ کھولن نال پیش رفت مک جائے گی۔'),'muted')
  if (state.view === 'home') {
    add(page,'h2',home)
    const review = state.scores.findIndex(s=>s.review)
    if (review >= 0) {
      const target = courses[review>>1].skills[review%2]
      button(page,revision+' — '+tr(target.name),()=>start(review),'primary')
    }
    const grid = add(page,'div','','grid')
    const totals = stats()
    courses.forEach((course,i)=>{
      const card = add(grid,'section','','card stack')
      add(card,'h3',tr(course.name))
      add(card,'p',progress(totals[i]),'muted')
      course.skills.forEach((skill,j)=>{
        const id = i*2+j
        const score = state.scores[id]
        const prefix = score.review ? revision+' — ' : score.correct ? '✓ ' : ''
        button(card,prefix+tr(skill.name),()=>start(id))
      })
      if (!i) button(card,ui('Open roti lab','روٹی کی مشق کھولیں','روٹی دی مشق کھولو'),()=>openLab(),'primary')
    })
    boardPractice(page,{en:0,ur:1,pa:2}[lang])
    if (totals.some(s=>s.attempts)) button(page,ui('Reset hub quizzes','سوالوں کا ریکارڈ مٹائیں','سوالاں دا ریکارڈ مٹاؤ'),()=>{
      if (confirm(ui('Clear all hub quiz results?','تمام سوالوں کے نتائج مٹا دیں؟','سارے سوالاں دے نتیجے مٹا دیئے؟'))) {
        state = fresh()
        go('home')
      }
    })
    return
  }
  const course = courses[state.id>>1]
  const skill = course.skills[state.id%2]
  const score = state.scores[state.id]
  const [question,choices,right] = skill.checks[state.question]
  const card = add(page,'section','','card stack')
  add(card,'p',tr(course.name),'pill')
  add(card,'h2',tr(skill.name))
  if (state.view === 'lesson') {
    add(card,'p',tr(skill.lesson))
    button(card,ui('Try a question','سوال حل کریں','سوال حل کرو'),()=>go('quiz'),'primary')
  } else {
    add(card,'h3',tr(question)).dir = 'auto'
    if (state.view === 'quiz') {
      const row = add(card,'div','','row')
      choices.forEach((choice,i)=>{
        button(row,tr(choice),()=>{
          if (state.view !== 'quiz') return
          state.answer = i
          score.attempts++
          score.review = i !== right
          if (!score.review) score.correct++
          go('feedback')
        }).dir = 'auto'
      })
    } else {
      const correct = state.answer === right
      add(card,'p',ui('Your answer','آپ کا جواب','تہاڈا جواب')+' — '+tr(choices[state.answer]))
      add(card,'h3',correct ? ui('Well done!','شاباش!','شاباش!') :
        ui('Try this step again','یہ قدم دوبارہ آزمائیں','ایہ قدم فیر آزماؤ'))
      if (!correct) add(card,'p',ui('Correct answer','درست جواب','ٹھیک جواب')+' — '+tr(choices[right]))
      add(card,'p',tr(skill.lesson))
      button(card,correct ? ui('Next topic','اگلا موضوع','اگلا موضوع') : ui('Try another','ایک اور سوال آزمائیں','ہور سوال آزماؤ'),
        ()=>start(correct ? (state.id+1)%6 : state.id),'primary')
    }
  }
  add(card,'p',progress(score),'muted')
  button(page,home,()=>go('home'))
}

// Original practice using topics from BISE Lahore model papers. The questions run offline.
function boardPractice(page,i){
  const wrap=document.createElement('section')
  wrap.className='stack'
  const title=document.createElement('h3')
  title.textContent=['Lahore Board · Physics practice','لاہور بورڈ · طبیعیات کی مشق','لاہور بورڈ · فزکس دی مشق'][i]
  wrap.append(title)
  const grid=document.createElement('div')
  grid.className='grid'
  wrap.append(grid)
  const units=[
    ['ssc',['Matric · Class 9','میٹرک · جماعت نہم','میٹرک · نویں جماعت'],['A 3 kg cart slows from 8 m/s to rest in 4 seconds. Find the magnitude of the average net force.','۳ کلو کی گاڑی ۸ میٹر فی سیکنڈ سے ۴ سیکنڈ میں رکتی ہے۔ اوسط خالص قوت کی مقدار کتنی ہے؟','۳ کلو دی گڈی ۸ میٹر فی سیکنڈ توں ۴ سیکنڈ وچ رکدی اے۔ اوسط خالص زور کِنّا اے؟'],['2 N','6 N','24 N'],1,'|F| = m × |Δv| / t = 3 × 8 / 4 = 6 N'],
    ['hssc',['FSc · Class 11','ایف ایس سی · گیارہویں','ایف ایس سی · گیارھویں'],['A motor does 900 J of work in 3 seconds. What is its average power?','ایک موٹر ۳ سیکنڈ میں ۹۰۰ جول کام کرتی ہے۔ اوسط طاقت کتنی ہے؟','اک موٹر ۳ سیکنڈ وچ ۹۰۰ جول کم کردی اے۔ اوسط طاقت کِنّی اے؟'],['300 W','900 W','2700 W'],0,'P = W / t = 900 / 3 = 300 W']
  ]
  for(const [exam,name,q,answers,right,why] of units){
    const card=document.createElement('article')
    card.className='stack card'
    card.innerHTML='<strong>'+name[i]+'</strong><p>'+q[i]+'</p><div class="row" dir="ltr"></div><div role="status"></div><a target="_blank" rel="noopener noreferrer" href="https://biselahore.com/model-papers/'+exam+'">'+['BISE Lahore model papers (online)','لاہور بورڈ کے ماڈل پیپر (آن لائن)','لاہور بورڈ دے ماڈل پیپر (آن لائن)'][i]+' ↗</a>'
    const key='ms-physics-v1:'+exam
    function show(n){
      const ok=n===right
      card.querySelector('[role=status]').innerHTML=(ok?['Correct','درست','ٹھیک']:['Revise and retry','دہرائیں اور دوبارہ کوشش کریں','دہراؤ تے فیر کوشش کرو'])[i]+'<br><bdi dir="ltr">'+why+'</bdi>'
      card.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',j===n))
    }
    answers.forEach((choice,n)=>{
      const b=document.createElement('button')
      b.textContent=choice
      b.onclick=()=>{show(n);try{localStorage.setItem(key,n)}catch{}}
      card.querySelector('.row').append(b)
    })
    try{const old=localStorage.getItem(key);if(['0','1','2'].includes(old))show(Number(old))}catch{}
    grid.append(card)
  }
  page.append(wrap)
}