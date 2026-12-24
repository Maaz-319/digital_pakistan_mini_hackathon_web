// Cut, pass and solve on one device. Keep this activity separate from the solo assessment.
import {roti, total, strip, wedge, point} from './geometry.js'
import {t} from './lessons.js'

const dialog = document.createElement('dialog')
dialog.id = 'studio'
dialog.setAttribute('aria-labelledby','studioTitle')
document.body.append(dialog)
const $ = id => document.getElementById(id)
let lang, view, setLanguage, log, frame, proof
let index = 0
const text = (en,ur,pa=ur) => lang==='pa' ? pa : lang==='ur' ? ur : en
const label = key => t(lang,key)
const pair = () => text('Play together','مل کر کھیلیں','رل کے کھیڈو')
const historyTitle = () => text('My steps','میری کوششیں','میریاں کوششاں')
const replayKey = 'missed-step:pair:v1:' + new URL('.',location.href).pathname
const fresh = () => ({stage:'cut',a:60,b:80,round:1,tries:0,selected:[]})
function load(){
  try {
    const x = JSON.parse(localStorage.getItem(replayKey))
    if (x && ['cut','pass','solve','show'].includes(x.stage)
      && [x.a,x.b].every(n=>Number.isInteger(n)&&n>=40&&n<=140&&n%10===0)
      && [x.round,x.tries].every(n=>Number.isSafeInteger(n)&&n>=0)
      && Array.isArray(x.selected) && x.selected.every(i=>[0,1,2,3].includes(i))
      && new Set(x.selected).size===x.selected.length) return x
  } catch {}
  return fresh()
}
let game = load()
let canSave = true
function save(){
  try {localStorage.setItem(replayKey,JSON.stringify(game));canSave=true}
  catch {canSave=false}
}
export function clearPair(){
  game=fresh()
  try {localStorage.removeItem(replayKey)}catch{}
}
const angles = () => game.round%2 ? [game.a,game.b,180-game.a,180-game.b] : [game.a,game.b,180-game.b,180-game.a]
const icon = path => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>'
const friends = icon('<circle cx="8" cy="7" r="3.5"/><path d="M1.5 20v-1a6.5 6.5 0 0 1 13 0v1M15 4a3.5 3.5 0 0 1 0 7m2 2a6.5 6.5 0 0 1 5 6v1"/>')
const play = icon('<circle cx="12" cy="12" r="10"/><path d="M10 8l6 4-6 4z" fill="currentColor"/>')
const book = icon('<path d="M2 4q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1zM12 5v15"/>')
const closeIcon = icon('<path d="M6 6l12 12M6 18L18 6"/>')

export function tools(stage,language,change,history,current){
  const actions=$('actions')
  const add=(name,title,svg)=>{
    const b=document.createElement('button')
    b.id='open-'+name
    b.className='studio-link '+name
    b.innerHTML=svg+'<span>'+title+'</span>'
    b.onclick=()=>{
      lang=language
      setLanguage=change
      view=name
      log=history
      index=0
      proof=current
      draw()
      dialog.showModal()
      $('studioTitle').focus({preventScroll:true})
    }
    actions.append(b)
  }
  if(['welcome','done'].includes(stage))add('pair',language==='pa'?'رل کے کھیڈو':language==='ur'?'مل کر کھیلیں':'Play together',friends)
  if(stage==='result')add('explain',language==='pa'?'ٹکڑے جوڑ کے ویکھو':language==='ur'?'ٹکڑے جوڑ کر دیکھیں':'See how the pieces fit',play)
  if(stage==='done'&&history.length)add('history',language==='pa'?'میریاں کوششاں':language==='ur'?'میری کوششیں':'My steps',book)
}
function action(id,caption,fn,cls='primary'){
  const b=document.createElement('button')
  b.id=id
  b.className=cls
  b.textContent=caption
  b.onclick=fn
  $('studioActions').append(b)
  return b
}
function heading(title,description){
  $('studioTitle').textContent=title
  $('studioDesc').textContent=description
}
function draw(focus=false){
  cancelAnimationFrame(frame)
  dialog.innerHTML=`
    <div class="studio-head">
      <strong>${view==='pair'?friends+pair():view==='history'?book+historyTitle():play+text('Piece by piece','ایک ایک ٹکڑا','اک اک ٹکڑا')}</strong>
      <select id="studioLang" aria-label="${text('Language','زبان','بولی')}"><option value="en">English</option><option value="ur">اردو</option><option value="pa">پنجابی</option></select>
      <button id="closeStudio" aria-label="${text('Close','بند کریں','بند کرو')}">${closeIcon}</button>
    </div>
    <div class="studio-main">
      <div id="studioTag"></div>
      <h2 tabindex="-1" id="studioTitle"></h2>
      <p id="studioDesc"></p>
      <div id="board"></div>
      <div id="studioExtra"></div>
      <div id="studioActions"></div>
    </div>`
  $('closeStudio').onclick=()=>dialog.close()
  $('studioLang').value=lang
  $('studioLang').onchange=e=>{
    lang=e.target.value
    setLanguage(lang)
    draw(true)
  }
  if(view==='pair')round()
  else if(view==='history')review()
  else {
    heading(text('Will the pieces fill half?','کیا ٹکڑے مل کر آدھا بنائیں گے؟','کی ٹکڑے رل کے ادھا بنان گے؟'),
      text('Slide to bring your pieces together. The dotted line marks half.','اپنے ٹکڑے جوڑنے کے لیے سلائیڈر چلائیں۔ نقطوں والی لکیر آدھا دکھاتی ہے۔','ٹکڑے جوڑن لئی سلائیڈر چلاؤ۔ نقطیاں والی لکیر ادھا وکھاندی اے۔'))
    assemble(proof.angles,proof.selected)
    action('backLesson',text('Back to lesson','سبق پر واپس جائیں','سبق تے واپس جاؤ'),()=>dialog.close())
  }
  if(focus){
    dialog.scrollTop=0
    $('studioTitle').focus({preventScroll:true})
  }
}
dialog.onclose=()=>{
  cancelAnimationFrame(frame)
  dialog.replaceChildren()
  $('open-'+view)?.focus({preventScroll:true})
}
function change(stage){
  game.stage=stage
  save()
  draw(true)
}
function newRound(){
  const n=game.round
  game=fresh()
  game.round=n+1
  game.a=50+10*(n%4)
  game.b=130-10*(n%3)
  change('cut')
}
function round(){
  const {stage,selected,tries}=game
  const board=$('board'),extra=$('studioExtra')
  const maker=game.round%2?1:2
  const solver=3-maker
  const player=stage==='cut'?maker:solver
  $('studioTag').textContent=text('Round '+game.round+'   /   Player '+player,'دور '+game.round+'   /   کھلاڑی '+player)
  if(stage==='cut'){
    heading(text('Make a puzzle for a friend','دوست کے لیے پہیلی بنائیں','دوست لئی پہیلی بناؤ'),
      text('Slide to change the slices. Your friend will find half on this phone.','ٹکڑوں کا سائز بدلیں۔ آپ کا دوست اسی فون پر آدھی روٹی تلاش کرے گا۔','ٹکڑیاں دا ناپ بدلو۔ تہاڈا دوست ایس فون تے ادھی روٹی لبھے گا۔'))
    extra.className='cutters'
    const paint=()=>{
      board.innerHTML=roti(angles(),[],lang)
      board.querySelectorAll('[data-piece]').forEach((g,i)=>{
        g.removeAttribute('tabindex')
        g.removeAttribute('role')
        g.removeAttribute('aria-pressed')
        const [x,y]=point(106,angles().slice(0,i).reduce((n,v)=>n+v,0)+angles()[i]/2)
        g.insertAdjacentHTML('beforeend',`<g transform="translate(${x} ${y})"><circle r="22" fill="${i<2?'#075f4d':'#fff9ee'}"/><text y="8" text-anchor="middle" font-weight="bold" font-size="24" fill="${i<2?'white':'#123e34'}">${i+1}</text></g>`)
      })
    }
    paint()
    for (const [i,k] of ['a','b'].entries()){
      const line=document.createElement('label')
      line.innerHTML=`<span>${text('Slice ','ٹکڑا ','ٹکڑا ')}${i+1}</span><input type="range" min="40" max="140" step="10" value="${game[k]}" id="cut-${k}"><output dir="ltr">${game[k]}°</output>`
      line.querySelector('input').oninput=e=>{
        game[k]=Number(e.target.value)
        line.querySelector('output').value=game[k]+'°'
        save()
        paint()
      }
      extra.append(line)
    }
    action('passPhone',text('Pass the phone','فون آگے دیں','فون اگے دیو'),()=>change('pass'))
  }else if(stage==='pass'){
    heading(text('Your turn, Player '+solver+'!','کھلاڑی '+solver+'، اب آپ کی باری ہے!','کھلاڑی '+solver+'، ہُن تہاڈی واری اے!'),
      text('Your friend made a roti puzzle. Can you find a fair share?','آپ کے دوست نے روٹی کی پہیلی بنائی ہے۔ کیا آپ برابر حصہ تلاش کر سکتے ہیں؟','تہاڈے دوست نے روٹی دی پہیلی بنائی اے۔ کی تُسی برابر حصہ لبھ سکدے او؟'))
    board.innerHTML=handoff(maker,solver)
    action('reveal',text('Show my puzzle','پہیلی دکھائیں','میری پہیلی وکھاؤ'),()=>change('solve'))
    action('editPuzzle',text('Edit slices','ٹکڑے بدلیں','ٹکڑے بدلو'),()=>change('cut'),'secondary')
  }else if(stage==='solve'){
    heading(text('Find half of this roti','اس روٹی کا آدھا حصہ تلاش کریں','ایس روٹی دا ادھا لبھو'),
      text('Tap the pieces you want to share.','جن ٹکڑوں کو بانٹنا چاہتے ہیں انہیں چھوئیں۔','جیہڑے ٹکڑے ونڈنے نیں اوہناں نوں چھوہو۔'))
    const check=action('checkPair',label('check'),()=>{game.tries++;change('show')})
    function paint(){
      board.innerHTML=roti(angles(),selected,lang)
      check.disabled=selected.length===0
    }
    function select(e){
      const piece=e.target.closest('[data-piece]')
      if(!piece)return
      const i=Number(piece.dataset.piece)
      const pos=selected.indexOf(i)
      if(pos===-1)selected.push(i)
      else selected.splice(pos,1)
      save()
      paint()
      if(e.type==='keydown')board.querySelector('[data-piece="'+i+'"]').focus({preventScroll:true})
    }
    paint()
    board.onclick=select
    board.onkeydown=e=>{
      if(['Enter',' '].includes(e.key)){e.preventDefault();if(!e.repeat)select(e)}
    }
    action('pairClear',label('clear'),()=>{selected.length=0;save();paint()},'secondary')
  }else{
    const amount=total(angles(),selected)
    const won=amount===180
    heading(won?text('You shared it fairly!','آپ نے برابر بانٹا!','تُسی برابر ونڈیا!'):label(amount<180?'less':'more'),
      label('attempts')+' — '+tries+' · '+(won?text('Now swap roles.','اب باریاں بدلیں۔','ہُن واریاں بدلو۔'):text('Look at the gap or overlap. Try a different pair.','خالی یا اضافی حصہ دیکھیں۔ دوسرے ٹکڑے آزمائیں۔','خالی یا وادھو حصہ ویکھو۔ ہور دو ٹکڑے آزماؤ۔')))
    assemble(angles(),selected)
    if(!won)action('tryPair',label('retry'),()=>{game.selected=[];change('solve')})
    action('swap',text('Swap roles','باریاں بدلیں','واریاں بدلو'),newRound,won?'primary':'secondary')
  }
  if(!canSave)$('studioDesc').textContent+=' '+label('unsaved')
  const restart=action('restartPair',text('Reset this game','کھیل دوبارہ شروع کریں','کھیڈ فیر شروع کرو'),()=>{
    if(confirm(text('Clear this game? Your lesson will stay saved.','یہ کھیل ختم کریں؟ آپ کا سبق محفوظ رہے گا۔','کھیڈ مٹا دیے؟ تہاڈا سبق سنبھالیا رہے گا۔'))){clearPair();draw(true)}
  },'plain')
  restart.hidden=stage==='cut'&&game.round===1
}
function handoff(from,to){
  return `<svg viewBox="0 0 400 220" aria-hidden="true">
    <ellipse cx="200" cy="112" rx="190" ry="98" fill="#e5f2e4"/>
    <path d="M95 110h210m-25-25 25 25-25 25" fill="none" stroke="#08765b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="5 9"/>
    ${[from,to].map((p,i)=>`<g transform="translate(${i?338:62} 110)"><circle r="40" fill="${i?'#08765b':'#ffc058'}"/><text y="14" font-size="40" font-weight="bold" fill="${i?'white':'#123e34'}" text-anchor="middle">${p}</text></g>`).join('')}
    <g class="passing"><rect x="154" y="26" width="92" height="168" rx="18" fill="#143e34"/><rect x="161" y="34" width="78" height="152" rx="12" fill="#fff9ee"/>
    <path d="M186 43h28m-23 135h18" stroke="#143e34" stroke-width="5" stroke-linecap="round"/>
    <circle cx="200" cy="110" r="32" fill="#f5ad35"/><path d="M200 78v64a32 32 0 0 0 0-64" fill="#08765b"/></g></svg>`
}

// Move each sector as a rigid shape. Its angle never changes during playback.
function assemble(parts,selection){
  const amount=total(parts,selection)
  const board=$('board')
  const diff=amount-180
  let start=0, packed=0
  const moves=[]
  let outlines='',pieces=''
  parts.forEach((width,i)=>{
    const end=start+width
    const d=wedge(135,start,end)
    outlines+='<path d="'+d+'" fill="#ffe1a6" stroke="#fff9ee" stroke-width="3"/>'
    if(selection.includes(i)){
      const [x,y]=point(19,start+width/2)
      moves.push({angle:packed-start,x,y,width})
      pieces+='<path class="moving" d="'+d+'" fill="'+(moves.length%2?'#075f4d':'#189275')+'" stroke="#fff9ee" stroke-width="3"/>'
      packed+=width
    }
    start=end
  })
  const difference=diff===0?'':`<path d="${wedge(135,Math.min(180,amount),Math.max(180,amount))}" fill="url(#hatch)" stroke="#a44021" stroke-width="2"/>`
  const equation=moves.map(m=>m.width+'°').join(' + ')+(moves.length>1?' = '+amount+'°':'')
  const verdict=diff===0?text('Exactly half','بالکل آدھا','بالکل ادھا'):
    diff<0?text(-diff+'° short',-diff+' درجے کم',-diff+' درجے گھٹ'):text(diff+'° over',diff+' درجے زیادہ',diff+' درجے ودھ')
  board.innerHTML=`<svg class="assembly" viewBox="0 0 400 340" role="img" aria-label="${label(diff===0?'exact':diff<0?'less':'more')}">
    <defs><pattern id="hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
      <rect width="12" height="12" fill="#ffe0c7"/><path d="M0 0V12" stroke="#c14a21" stroke-width="7"/></pattern></defs>
    <g transform="translate(200 171)">
      <circle r="146" fill="#fffefa" stroke="#e5d4ae" stroke-width="2"/>
      <circle r="142" fill="none" stroke="#72ac98" stroke-width="3" stroke-dasharray="2 7"/>
      <g class="outlines">${outlines}</g>
      ${pieces}
      <g class="guide">${difference}
        <path d="M0 -151V151" stroke="#fff" stroke-width="6"/>
        <path d="M0 -151V151" stroke="#123e34" stroke-width="3.5" stroke-dasharray="6 5"/>
        <path d="M0 -154A154 154 0 0 1 0 154" fill="none" stroke="#08765b" stroke-width="5" stroke-linecap="round"/>
        <circle r="5" fill="#123e34"/>
      </g>
    </g>
  </svg>`
  const extra=$('studioExtra')
  extra.innerHTML=`<div class="proof-line"><bdi dir="ltr">${equation}</bdi><strong class="${diff?'difference':'match'}">${verdict}</strong></div>
    <div class="scrub">
    <button id="replay" aria-label="${text('Replay the movement','دوبارہ دیکھیں','فیر ویکھو')}">${play}</button>
    <input id="motion" type="range" min="0" max="100" value="100" aria-label="${text('Move pieces together','ٹکڑے جوڑیں','ٹکڑے جوڑو')}">
    <span>${text('Half','آدھا','ادھا')} <bdi dir="ltr">180°</bdi></span></div>`
  const paths=[...board.querySelectorAll('.moving')]
  const slider=$('motion')
  const guide=board.querySelector('.guide'), outlineLayer=board.querySelector('.outlines')
  function show(p){
    paths.forEach((path,i)=>{
      const {x,y,angle}=moves[i]
      const lift=Math.sin(Math.PI*p)
      path.setAttribute('transform',`rotate(${angle*p}) translate(${x*lift} ${y*lift})`)
    })
    guide.setAttribute('opacity',Math.max(0,p*5-4))
    outlineLayer.setAttribute('opacity',1-p*.7)
    slider.value=Math.round(100*p)
  }
  function animate(){
    cancelAnimationFrame(frame)
    const startTime=performance.now()
    function tick(now){
      const p=Math.max(0,Math.min(1,(now-startTime-300)/1400))
      show(p*p*(3-2*p))
      if(p<1)frame=requestAnimationFrame(tick)
    }
    show(0)
    frame=requestAnimationFrame(tick)
  }
  slider.oninput=()=>{cancelAnimationFrame(frame);show(Number(slider.value)/100)}
  $('replay').onclick=animate
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)show(1)
  else animate()
}

function review(){
  const entry=log[index]
  const {kind,selected,parts,attempt}=entry
  const board=$('board')
  $('studioTag').textContent=text('Attempt ','کوشش ','کوشش ')+attempt
  if(kind==='strip'){
    const half=parts.length/2
    const n=selected.length
    heading(label(n===half?'exact':n<half?'less':'more'),
      text('You shaded '+n+' of '+parts.length+' equal sections. Half needs '+half+'.',
      'آپ نے '+parts.length+' برابر حصوں میں سے '+n+' پر رنگ بھرا۔ آدھے کے لیے '+half+' حصے چاہئیں۔','تُسی '+parts.length+' برابر حصیاں وچوں '+n+' تے رنگ بھریا۔ ادھے لئی '+half+' حصے چاہیدے نیں۔'))
    board.innerHTML=strip(parts.length,selected,lang)
    board.querySelectorAll('[data-piece]').forEach(e=>{
      e.removeAttribute('tabindex')
      e.removeAttribute('role')
      e.removeAttribute('aria-pressed')
    })
  }else{
    const amount=total(parts,selected)
    const name=kind==='size'?label('sizeLabel'):kind==='count'?label('countLabel'):text('Roti','روٹی','روٹی')
    heading(name+' — '+label(amount===180?'exact':amount<180?'less':'more'),
      amount===180 ? text('Your share fits the half-circle.','آپ کا حصہ آدھے دائرے کے برابر ہے۔','تہاڈا حصہ ادھے دائرے دے برابر اے۔') :
      text('The stripes show what was missing or extra.','دھاریوں والا حصہ بتاتا ہے کہ کتنا کم یا زیادہ تھا۔','دھاریاں والا حصہ دسدا اے کِنّا گھٹ یا ودھ سی۔'))
    assemble(parts,selected)
  }
  action('previousStep',text('Previous','پچھلی','پچھلی'),()=>{index--;draw(true)},'secondary').disabled=index===0
  const counter=document.createElement('bdi')
  counter.dir='ltr'
  counter.textContent=(index+1)+' / '+log.length
  $('studioActions').append(counter)
  action('nextStep',index===log.length-1?text('Finish','ختم کریں','مکاؤ'):label('next'),()=>{
    if(index===log.length-1)dialog.close()
    else {index++;draw(true)}
  })
}


