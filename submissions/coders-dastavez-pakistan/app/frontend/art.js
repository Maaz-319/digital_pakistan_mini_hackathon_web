const mark='<svg class="dzMark" viewBox="0 0 100 106" aria-hidden="true"><path fill="#044844" d="M27 0H46C76 0 100 23 100 53S76 106 46 106H0V27Z"/><path class="fold" fill="#f2a900" d="M0 0h24L0 24Z"/><path fill="white" d="M47 23C29 29 22 50 33 65S70 81 82 59C79 78 59 94 38 87S10 60 20 41Q29 25 47 23M63 30l3 9h10l-8 6 3 10-8-6-9 6 4-10-8-6h10z"/></svg>'
function symbols(){
 const ink='#07483f',green='#118163',teal='#47ab90',mint='#99dbc1',sky='#ddf6e9',paper='#fffdf5',amber='#ffc35b',rust='#b86222',slate='#17455a',blue='#6899ae'
 const rect=(x,y,w,h,r,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
 const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
 const fill=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>'
 const line=(d,c=ink,w=3)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>'
 const at=(v,x=0,y=0,a=0,z=1)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+z+')">'+v+'</g>'
 const focus=v=>'<g class="motionPart">'+v+'</g>'
 const sun=dot(0,0,19,amber),circle=dot(0,0,19,ink)
 const check=line('M-9 0l6 6 13-14',paper,4.5),ok=circle+check,plus=circle+line('M0-8V8M-8 0H8',paper,4)
 const search=line('M10 10l16 16',ink,9)+dot(0,0,21,ink)+dot(0,0,16,sky)+line('M-10 0q1-7 8-9',teal,3)
 const refresh=dot(0,0,22,green)+line('M-13-1a13 13 0 0 1 22-8l3 3m-7 0h7v-7M13 1A13 13 0 0 1-9 9l-3-3m7 0h-7v7',paper,3.2)
 const down=circle+line('M0-10V5m-7-6 7 7 7-7M-9 11H9',paper,3)
 const warning=sun+line('M0-9V1',ink,4)+dot(0,8,2.4,ink)
 const seal=fill('M-10 3l-5 26 9-5 6 7 6-7 9 5-5-26z',green)+dot(0,0,17,rust)+dot(0,0,15,amber)+dot(0,0,10,'#ffe3a2')+at(line('M-6 0l4 4 8-9',rust,3))
 const pen=rect(-5,-23,10,41,2,amber)+rect(-5,-23,10,8,2,rust)+fill('M-5 17H5L0 29Z',ink)
 const clock=dot(0,0,21,ink)+dot(0,0,17,paper)+line('M0-10V0l8 5',green,3)
 const globe=dot(0,0,20,teal)+line('M-18 0H18M0-18C-11-10-11 10 0 18 11 10 11-10 0-18zM-15-10H15M-15 10H15',paper,2)
 const chip=rect(-12,-9,24,18,4,amber)+line('M-5-8V8M5-8V8M-11 0H-5M5 0H11',rust,1.4)
 const card=rect(-47,-26,94,58,8,ink)+rect(-47,-30,94,58,8,paper)+fill('M-47-16v-6q0-8 8-8h78q8 0 8 8v6z',green)+at(chip,-26,0,0,.76)+line('M-6-5H31M-6 3H19',teal,4)+line('M-35 17H-4M5 17H17',slate,3)+dot(34,17,5,mint)
 const dash='<g stroke-dasharray="5 6">'+line('M-38-30H38Q47-30 47-21V21Q47 30 38 30H-38Q-47 30-47 21V-21Q-47-30-38-30Z',green,3)+'</g>'
 const sheet=rect(-34,-40,68,88,5,green)+fill('M-34-40q0-5 5-5h42l21 21v63q0 5-5 5h-58q-5 0-5-5Z',paper)+fill('M13-45v16q0 5 5 5h16Z',teal)+line('M-21-26H2',green,5)+line('M-21-9H20M-21 2H20M-21 13H8',blue,3.5)
 const cert=rect(-47,-33,94,70,4,green)+rect(-47,-36,94,70,4,paper)+line('M-40-29H40V27H-40Z',teal,2)+line('M-16-17H16',green,5)+line('M-29-4H29M-29 6H20M-29 16H-9',blue,3)
 const cover=rect(-32,-42,64,88,6,ink)+rect(-31,-43,62,84,5,paper)+rect(-34,-46,63,86,5,green)+line('M-26-43V37',ink,2)+at(globe,0,-5,0,.73)+line('M-12 23H12M-8-30H8',amber,4)
 const plane=fill('M-27-2l7-3 8 1 10-2-10-18 7-1L11-7l11 1q12 1 8 6-2 3-9 3H11L-5 22l-7-1L-2 3l-12-1-8 5-5-1 5-6Z',slate)
 const monitor=rect(-48,-34,96,64,6,slate)+rect(-42,-28,84,52,2,paper)+fill('M-57 30H57l-4 7H-53z',ink)+rect(-12,30,24,3,1,mint)
 const mobile=rect(-25,-46,50,92,8,ink)+rect(-21,-41,42,75,5,paper)+rect(-8,-41,16,4,2,ink)+dot(0,40,2,mint)
 const mail=rect(-33,-21,66,45,5,green)+fill('M-32-18L0 6l32-24Z',amber)+line('M-32 20l24-20m40 20L8 0',ink,2)
 const house=rect(-33,-7,66,45,2,paper)+rect(-7,9,17,29,1,green)+rect(-24,7,11,13,1,teal)+rect(16,7,11,13,1,teal)+fill('M-45-3L0-39 45-3H30L0-26-30-3Z',ink)+fill('M-31-4L0-27 31-4Z',paper)+dot(0,-10,5,amber)+line('M-39 39H39',ink,4)
 const key=dot(-16,0,13,rust)+dot(-16,-2,13,amber)+dot(-16,-2,5,ink)+fill('M-5-6H28V7H21V2H14V8H8V2H-5Z',amber)
 const pin=fill('M0 27C-9 15-19 4-19-7a19 19 0 0 1 38 0C19 4 9 15 0 27Z','#df7042')+dot(0,-7,7,paper)
 const car=rect(-39,13,14,18,4,slate)+rect(25,13,14,18,4,slate)+fill('M-44 18V2q0-8 10-10l9-17q2-4 9-4H16q7 0 9 4l9 17q10 2 10 10v16q0 4-5 4H-39q-5 0-5-4Z',green)+fill('M-26-8l8-15h36l8 15z',sky)+line('M-15-20l-5 9',mint,4)+rect(-38,1,16,8,4,paper)+rect(22,1,16,8,4,paper)+rect(-14,9,28,8,2,amber)
 const badge=fill('M-26-23L0-31 26-23V0Q25 22 0 32-25 22-26 0Z',slate)+fill('M-19-18L0-24 19-18V0Q18 16 0 24-18 16-19 0Z',green)+fill('M0-16l4 10 12 1-9 8 3 12-10-7-10 7 3-12-9-8 12-1Z',amber)
 const cap=fill('M-32-4v23q31 17 64 0V-4z',green)+fill('M-51-8L0-30 51-8 0 15Z',slate)+line('M0-8l38 8v24',amber,3)+dot(38,24,4,amber)+dot(0,-8,4,amber)
 const stamp=rect(-25,6,50,12,4,ink)+rect(-20,0,40,9,4,teal)+fill('M-8 2V-8C-8-15-16-16-15-26Q-14-37 0-37Q14-37 15-26C16-16 8-15 8-8V2Z',rust)
 const coin=dot(0,2,18,rust)+dot(0,0,18,amber)+dot(0,0,13,'#ffdc95')+line('M-4 8V-8h5a5 5 0 0 1 0 10h-5M0 2l6 7',rust,2.6)
 const book=fill('M-43-24q24-6 43 4 19-10 43-4V29Q21 22 0 32-21 22-43 29Z',green)+fill('M-38-30Q-18-34 0-24 18-34 38-30V21Q21 17 0 26-21 17-38 21Z',paper)+line('M0-23V26M-30-17l20 3m-20 9 20 3m20-12 20-3M10-2l20-3',teal,3)
 const heart=fill('M0 25C-65-15-19-42 0-16 19-42 65-15 0 25Z',green)+line('M-21-3H-10l5-9 8 18 6-9h12',paper,3)
 const brief=rect(-37,-20,74,51,6,green)+line('M-13-19v-10h26v10',slate,6)+rect(-39,-21,78,23,5,ink)+rect(-6,-5,12,13,2,amber)
 const campus=fill('M-47-16L0-41l47 25z',slate)+dot(0,-26,5,amber)+rect(-42,-14,84,5,1,green)+[-32,-11,11,32].map(x=>rect(x-6,-9,12,39,1,paper)).join('')+rect(-42,30,84,5,1,green)+rect(-47,36,94,5,1,slate)
 const lightning=fill('M4-28L-20 4H-4L-10 29 20-7H4L11-28Z',amber)
 const map=fill('M-42-26l28-10 28 10 28-10v63l-28 10-28-10-28 10z',paper)+fill('M-14-36l28 10v63l-28-10z',mint)+line('M-37 10l20-17 26 16 24-25',teal,5)
 const calc=rect(-26,-36,52,72,6,slate)+rect(-20,-29,40,16,2,sky)+Array.from({length:9},(_,i)=>rect(-19+i%3*14,-6+Math.floor(i/3)*12,10,8,2,i===8?amber:paper)).join('')
 const slip=fill('M-32-46H32V44l-8-5-8 5-8-5-8 5-8-5-8 5-8-5-8 5Z',paper)+line('M-20-32H0M-20-4H19',teal,5)+line('M-20-19H19M-20 7H11',slate,3)+[0,4,7,13,17,20,27,32,36,40].map((x,i)=>rect(x-21,17,i%3===0?3:1.5,12,0,ink)).join('')
 const vote=rect(-39,-3,78,43,4,green)+rect(-43,-8,86,13,3,slate)+rect(-24,-4,48,4,2,ink)+at(check,0,22)
 const checkbox=rect(-18,-18,36,36,3,paper)+at(line('M-10 1l7 7 13-15',green,4))
 const lock=line('M-12-4v-8a12 12 0 0 1 24 0v8',ink,6)+rect(-19,-6,38,30,5,amber)+dot(0,6,4,ink)+line('M0 6v9',ink,3)
 const waves=line('M-21-1q21-21 42 0M-13 7q13-13 26 0M-6 14q6-6 12 0',green,4)+dot(0,21,3.5,ink)
 const rings=line('M2 0a15 15 0 1 1 0-.1',rust,5)+line('M28 0a15 15 0 1 1 0-.1',amber,5)
 const step=(base,detail,x=30,y=23,a=-9,z=1)=>at(base,-6,-3,a)+focus(at(detail,x,y,0,z))
 const verify=(base,x=26,y=15)=>step(base,search+at(line('M-8 0l5 5L8-7',green,3)),x,y)
 const letter=(s)=>rect(-23,-10,46,20,4,slate)+'<text x="0" y="5" font-family="Arial,sans-serif" font-weight="bold" font-size="13" text-anchor="middle" fill="#fff" direction="ltr">'+s+'</text>'
 const region=s=>at(car,-6,0,0,.98)+at(letter(s),-6,13,0,.8)+focus(at(search,30,-16,0,.83))
 const result={
 passport:step(cover,at(plane,0,0,-31),31,-22,-12,.88),
 cnic:at(rect(-51,-12,102,55,6,ink)+focus(at(card,2,-11,-10))+fill('M-51 1Q0 19 51 1V37Q51 43 45 43H-45Q-51 43-51 37Z',green)+line('M-12 26H12',mint,4),0,0,-3),
 renewid:step(card,refresh,32,22,-8),
 reprint:at(dash,-10,-14,-8,.95)+focus(at(card,10,14,6,.91)),
 crc:step(sheet,at(plus,-5,-10,0,.82)+at(card,10,18,5,.53),23,9,-6),
 juvenile:step(at(card,0,0,0,.88),cap,27,21,7,.6),
 nicop:step(card,at(globe,0,0,0,1.1)+at(plane,9,-14,-30,.6),28,-19,-8),
 frc:at(cert,-5,0,-5)+focus(at(line('M0-9V4m-21 10V4H21v10',ink,3)+dot(0,-12,8,amber)+dot(-21,17,7,green)+dot(0,17,7,green)+dot(21,17,7,green),-3,0,-5)),
 birth:at(sheet,-11,-1,-11,.91)+step(at(sheet,10,0,0,.88),fill('M0-16l5 10 11 1-8 8 2 12-10-6-10 6 2-12-8-8 11-1z',amber),27,22,7),
 marriage:step(cert,rings,11,22,-6,1.12),
 domicile:step(house,pin,25,-18,0),
 renewpass:step(monitor+at(cover,0,-2,0,.5),refresh,34,17,0,.9),
 lostpass:step(cover,search,25,13,10),
 sms:at(mobile,13,-2,8,.98)+focus(at(mail,-20,-8,-6,.9))+at(ok,28,28,0,.74),
 apostille:at(sheet,-6,-4,-6)+at(globe,-13,2,0,.77)+focus(at(seal,27,22,9)),
 police:step(sheet,badge,24,12,-8,.86),
 fir:at(sheet,-18,-5,-10,.86)+at(sheet,6,4,4,.88)+focus(at(down,34,24)),
 loss:step(dash+line('M-10-9l20 18m0-18L-10 9',slate,4),warning,33,18,7),
 tenants:step(house,at(key,0,0,-38),25,17,0,.98),
 jobpolice:step(brief,badge,28,12,0,.86),
 complaint:at(mobile,-10,0,-9)+focus(at(letter('1787'),13,-9,0,1.23)+at(warning,26,23,0,.76)),
 kpfir:at(monitor)+at(badge,0,-3,0,.64)+focus(at(pen,31,10,33)),
 vehicle:at(car,-11,6,0,.92)+focus(at(key,24,-22,-32)+line('M13 35H50l-8-8m8 8-8 8',ink,4)),
 regcar:step(car,plus,35,-21,0),
 mtmis:region('PB'),sindhcar:region('SD'),kpcar:region('KP'),
 plate:step(rect(-48,-22,96,44,6,ink)+rect(-44,-18,88,36,4,paper)+line('M-25 0H-8M2 0H24',slate,6)+dot(-37,0,2,teal)+dot(37,0,2,teal),clock,32,22,-7),
 token:step(car,coin,33,21,0),
 learner:at(dot(0,0,37,slate)+dot(0,0,29,sky)+line('M-28-7L0 2 28-7M0 2V29',slate,8)+dot(0,0,10,green),-12,-3)+focus(at(rect(-19,-21,38,42,5,paper)+line('M-6-12V11H8','#c95028',6),30,18,9)),
 challan:step(slip,at(car,0,0,0,.55)+at(warning,14,8,0,.64),22,16,-10),
 license:verify(card,27,14),
 atl:verify(sheet),
 ntn:step(sheet,plus,31,25,7),
 returntax:at(monitor)+at(line('M-17 10V-2M-3 10v-23M11 10v-33',green,8))+focus(at(down,38,10,180,.95)),
 psid:step(slip,calc,27,17,-9,.76),
 receipt:step(slip,ok,29,10,8),
 property:step(house,coin,32,24,0),
 fard:at(map,-2,2,-6)+focus(at(pin,8,-15,0,1.08)),
 verifyfard:verify(map),
 degree:step(cert,cap,11,-24,-7,.83)+at(seal,20,25,12,.63),
 board:step(sheet,stamp,26,14,-6,1.03),
 equiv:at(cert,-24,-13,-7,.66)+at(cert,21,13,7,.66)+focus(at(sun+line('M-8-4H8M-8 4H8',ink,4))),
 campus:step(campus,ok,34,23,0,.87),
 aid:step(cap,coin,10,17,0),
 jobs:step(brief,at(sheet,0,0,8,.67)+at(pen,14,5,36,.82),23,4,-6),
 electric:step(slip,dot(0,0,26,ink)+at(lightning,0,0,0,.77),25,6,-9),
 telecom:at(mobile,-7,0,-7)+at(waves,-7,-9,-7,.79)+focus(at(warning,29,16)),
 phone:step(mobile,lock,22,13,9),
 voter:at(vote,-7,1)+at(checkbox,-7,-26,-12,.9)+focus(at(search,28,-4,0,.88)),
 newvote:at(vote,-8,0)+focus(at(checkbox,-7,-24,9))+at(plus,32,12,0,.85),
 doctor:at(heart,-12,-6,0,1.24)+focus(at(search,22,11,0,.97)),
 student:at(book,-5,4,-5)+focus(at(heart,-6,-12,0,.72))+at(ok,35,24,0,.75),
 saved:at(rect(-43,-28,48,41,6,ink)+rect(-43,-17,86,55,5,ink)+at(sheet,0,-7,0,.82)+fill('M-43 38l9-47h85l-9 47Z',green))+focus(at(ok,32,20)),
 history:at(rect(-40,-32,80,71,7,paper)+rect(-40,-32,80,19,5,green)+line('M-23-39v15m46-15v15',slate,6)+line('M-27 0h36m-36 13h19',teal,5),-4,-4,-6)+focus(at(clock,28,18,0,1.16))
 }
 return result
}
const motifs=symbols()
const picture=s=>'<span class="sceneCrop" aria-hidden="true"><svg class="motif" viewBox="-70 -61 140 122" fill="none" stroke-linejoin="round" stroke-linecap="round" focusable="false" data-art="'+s.id+'">'+motifs[s.id]+'</svg></span>'
