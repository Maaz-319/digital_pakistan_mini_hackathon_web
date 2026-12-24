export function planner(root,lang){
 const tr=(e,u,p)=>lang==='pa'?p:lang==='ur'?u:e
 const subjects=[tr('Mathematics','ریاضی','حساب'),tr('English','انگریزی','انگریزی'),tr('Science','سائنس','سائنس')]
 const key='ms-plan-'+location.pathname
 let data={exam:'',tasks:[]}
 try{const saved=JSON.parse(localStorage.getItem(key));if(Array.isArray(saved?.tasks))data=saved}catch{}
 const today=new Date()
 const day=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10)
 function draw(){
 root.innerHTML='<div class="stack"><h2>'+tr('Study planner','پڑھائی کا منصوبہ','پڑھائی دا منصوبہ')+'</h2><div class="card stack"><label>'+tr('Exam date','امتحان کی تاریخ','امتحان دی تاریخ')+'<input type="date" id="exam"></label><strong id="days"></strong></div><form class="card stack"><h3>'+tr('Daily study goal','روزانہ کا ہدف','روز دا ٹِیچا')+'</h3><div class="row"><select aria-label="'+tr('Subject','مضمون','مضمون')+'">'+subjects.map(n=>'<option>'+n+'</option>').join('')+'</select><input required type="date" id="day"><input type="time" required value="16:00"></div><label>'+tr('Goal','ہدف','ٹِیچا')+'<input required maxlength="90" type="text"></label><button class="primary">'+tr('Add goal','ہدف شامل کریں','ٹِیچا شامل کرو')+'</button></form><div class="stack" id="goals"></div></div>'
 const q=s=>root.querySelector(s)
 q('#exam').value=data.exam
 q('#day').value=day
 q('#days').textContent=data.exam?tr('Days until exam','امتحان تک باقی دن','امتحان تک باقی دن')+' — '+Math.max(0,(Date.parse(data.exam)-Date.parse(day))/86400000):''
 q('#exam').onchange=e=>{data.exam=e.target.value;save()}
 q('form').onsubmit=e=>{
 e.preventDefault()
 const goal=q('[type=text]').value.trim()
 if(!goal)return
 data.tasks.push({goal,subject:q('select').selectedIndex,when:q('#day').value+' '+q('[type=time]').value,done:false})
 save()
 }
 data.tasks.sort((a,b)=>a.when.localeCompare(b.when)).forEach((x,i)=>{
 const row=document.createElement('div');row.className='card row'
 const check=document.createElement('input');check.type='checkbox';check.checked=x.done;check.setAttribute('aria-label',x.goal)
 check.onchange=()=>{x.done=check.checked;save()}
 const del=document.createElement('button');del.textContent=tr('Remove','ہٹائیں','ہٹاؤ');del.onclick=()=>{data.tasks.splice(i,1);save()}
 row.append(check,x.when+' · '+subjects[x.subject]+' — '+x.goal,del)
 q('#goals').append(row)
 })
 }
 function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{}draw()}
 draw()
}
