import {handle} from '../backend/server.mjs'
import {routes} from '../backend/build.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
function request(url,method='GET',host='127.0.0.1:'+(process.env.PORT||4173)){
 const r={}
 handle({url,method,headers:{host}},{
  writeHead(code,headers){r.code=code;r.headers=headers},
  end(body){r.body=body}
 })
 return r
}
test('Public routes resolve with security headers',()=>{
 for(const path of routes){
  const r=request(path)
  assert.equal(r.code,200)
  assert.match(r.headers['Content-Security-Policy'],/frame-ancestors 'none'/)
 }
 for(const path of ['/app.js','/app.css','/sw.js'])assert.ok(request(path).body.length)
 assert.equal(request('/','HEAD').body,undefined)
})
test('Server rejects writes, unknown hosts and internal files',()=>{
 assert.equal(request('/','POST').code,405)
 assert.equal(request('/','GET','untrusted.invalid').code,400)
 for(const path of ['/backend/server.mjs','/data/guides.json','/.env','/unknown'])assert.equal(request(path).code,404)
})
