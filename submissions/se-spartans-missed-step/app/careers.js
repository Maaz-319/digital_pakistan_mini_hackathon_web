export function careers(root,lang){
 const i={en:0,ur:1,pa:2}[lang]
 const options=[
 [['Building things','چیزیں بنانا','چیزاں بنانا'],['Engineering','انجینئرنگ','انجینئرنگ'],['Study maths and physics. Explore FSc pre-engineering and an engineering degree. Try drawing a bridge plan.','ریاضی اور طبیعیات پڑھیں۔ ایف ایس سی پری انجینئرنگ اور پھر انجینئرنگ کی ڈگری دیکھیں۔ پل کا نقشہ بنائیں۔','حساب تے فزکس پڑھو۔ ایف ایس سی پری انجینئرنگ تے فیر انجینئرنگ دی ڈگری ویکھو۔ پُل دا نقشہ بناؤ۔']],
 [['Helping people','لوگوں کی مدد','لوکاں دی مدد'],['Health sciences','صحت کے علوم','صحت دے علم'],['Explore biology and chemistry, FSc pre-medical and nursing programmes. Interview a local nurse.','حیاتیات اور کیمیا، ایف ایس سی پری میڈیکل اور نرسنگ پروگرام دیکھیں۔ نرس سے بات کریں۔','حیاتیات تے کیمیا، ایف ایس سی پری میڈیکل تے نرسنگ دے کورس ویکھو۔ نرس نال گل کرو۔']],
 [['Computers','کمپیوٹر','کمپیوٹر'],['Software development','سافٹ ویئر سازی','سافٹ ویئر بنانا'],['Explore maths, ICS and computing degrees. Sketch a school app on paper.','ریاضی، آئی سی ایس اور کمپیوٹر کی ڈگریاں دیکھیں۔ کاغذ پر سکول کی ایپ بنائیں۔','حساب، آئی سی ایس تے کمپیوٹر دیاں ڈگریاں ویکھو۔ کاغذ تے سکول دی ایپ بناؤ۔']]
 ]
 root.innerHTML='<div class="stack"><h2>'+['What interests you?','آپ کی دلچسپی کس میں ہے؟','تہانوں کیہڑا کم چنگا لگدا اے؟'][i]+'</h2><div class="row"></div><div class="card stack" aria-live="polite"></div><p>'+['Possible routes only. Check entry requirements with your college.','داخلے کی شرائط کالج سے معلوم کریں۔','داخلے دیاں شرطاں کالج توں پُچھو۔'][i]+'</p></div>'
 options.forEach(([interest,title,path],n)=>{
 const b=document.createElement('button');b.textContent=interest[i]
 b.onclick=()=>{root.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));root.querySelector('.card').innerHTML='<h3>'+title[i]+'</h3><p>'+path[i]+'</p>';try{localStorage.setItem('ms-career',n)}catch{}}
 root.querySelector('.row').append(b)
 })
 let choice=0;try{choice=Number(localStorage.getItem('ms-career'))}catch{}
 ;(root.querySelectorAll('button')[choice]||root.querySelector('button')).click()
}
