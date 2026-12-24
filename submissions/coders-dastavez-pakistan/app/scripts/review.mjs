import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
const read=p=>readFileSync(p,'utf8').replace(/^\uFEFF/,'')
const data=k=>JSON.parse(read('data/'+k+'.json'))
const proof=data('evidence'),check=data('crosschecks'),schemes=data('scheme-review'),elig=data('eligibility')
const rows=['group,id,needs_confirmation']
function add(group,i,fields){if(fields.length)rows.push([group,i,fields.join('|')].join(','))}
data('guides').forEach((g,i)=>{
 const e=proof.guides[i],known=new Set([...(e?.fields||[]),...(e?.procedure?.fields||[]),...(schemes[i]?.fields||[])])
 const missing=['host','docs','steps','who'].filter(k=>!known.has(k))
 if(g.fee&&!known.has('fee'))missing.push('fee')
 if(elig[i].time&&!check.timings[i])missing.push('time')
 add('guide',i,missing)
})
for(const [k,f] of [['offices','address'],['helplines','phone'],['Hospital','name']]){
 const list=k==='Hospital'?data('places')[k]:data(k)
 list.forEach((_,i)=>{if(!proof[k][i]?.fields.includes(f))add(k,i,[f])})
}
data('directory').forEach(([,d],i)=>{if(!check.directory[i]||check.inactiveDomains.includes(i)||/^(www\.)?kp\.gov\.pk$/i.test(d))add('directory',i,['host'])})
writeFileSync('docs/verification-queue.csv',rows.join('\n')+'\n')
const files={}
const signatures=[/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,/AKIA[A-Z0-9]{16}/,/(?:ghp_|github_pat_|sk-proj-)[a-zA-Z0-9_-]{24,}/,/(?:postgres|mysql|mongodb):\/\/[^/\s]+:[^/\s]+@/i,/(?:password|api_key|secret)\s*[:=]\s*["'][^'"\n]{8,}["']/i]
for(const p of ['package.json','Open-Dastavez.html',...['backend','frontend','data','scripts','tests'].flatMap(dir=>readdirSync(dir,{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(x=>join(x.parentPath,x.name).replaceAll('\\','/')))].sort()){
 const bytes=readFileSync(p)
 if(signatures.some(r=>r.test(bytes.toString())))throw Error('Review possible secret in '+p)
 files[p]=createHash('sha256').update(bytes).digest('hex')
}
const pkg=JSON.parse(read('package.json'))
for(const k of ['dependencies','devDependencies','optionalDependencies','peerDependencies'])if(Object.keys(pkg[k]||{}).length)throw Error('Reassess dependencies')
writeFileSync('docs/review-manifest.json',JSON.stringify({algorithm:'SHA-256',signatureMatches:0,declaredDependencies:0,files},null,2)+'\n')
console.log(Object.keys(files).length,'files checked,',rows.length-1,'follow-up rows')
