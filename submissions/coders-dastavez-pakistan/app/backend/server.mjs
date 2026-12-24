import {createServer} from 'node:http'
import {gzipSync} from 'node:zlib'
import {routes,html,css,bundle,worker} from './build.mjs'
const port=Number(process.env.PORT||4173)
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid PORT')
const headers={
 'Content-Security-Policy':"default-src 'none'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'none'; connect-src 'self'; worker-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'",
 'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
 'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
 'Cross-Origin-Resource-Policy':'same-origin','Cache-Control':'no-cache','Vary':'Accept-Encoding'
}
const assets=new Map([['/app.js',['text/javascript',bundle]],['/app.css',['text/css',css]],['/sw.js',['text/javascript',worker]]])
for(const entry of assets.values())entry.push(gzipSync(entry[1]))
export function handle(req,res){
 const send=(code,type,body,extra={})=>{
  res.writeHead(code,{...headers,...extra,'Content-Type':type+'; charset=utf-8'})
  res.end(req.method==='HEAD'?undefined:body)
 }
 if(!['localhost:'+port,'127.0.0.1:'+port].includes(req.headers.host))return send(400,'text/plain','Unknown host')
 if(!['GET','HEAD'].includes(req.method))return send(405,'text/plain','Read only',{Allow:'GET, HEAD'})
 if(req.headers['transfer-encoding']||Number(req.headers['content-length']||0)!==0)return send(400,'text/plain','No request body')
 if(req.headers['sec-fetch-site']==='cross-site'&&req.headers['sec-fetch-mode']!=='navigate')return send(403,'text/plain','Local access only')
 if(assets.has(req.url)){
  const [type,body,gz]=assets.get(req.url)
  if((req.headers['accept-encoding']||'').split(',').some(v=>/^\s*gzip\s*(;\s*q\s*=\s*(?:1(?:\.0+)?|0?\.\d*[1-9]\d*))?\s*$/i.test(v)))return send(200,type,gz,{'Content-Encoding':'gzip'})
  return send(200,type,body)
 }
 if(!routes.has(req.url))return send(404,'text/plain','Not found')
 send(200,'text/html',html)
}
const server=createServer({maxHeaderSize:8192,requestTimeout:10000,headersTimeout:5000},handle)
server.maxConnections=60
server.keepAliveTimeout=4000
server.setTimeout(15000,socket=>socket.destroy())
server.maxRequestsPerSocket=100
import {pathToFileURL} from 'node:url'
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
 server.listen(port,'127.0.0.1',()=>console.log('Open http://127.0.0.1:'+port))
