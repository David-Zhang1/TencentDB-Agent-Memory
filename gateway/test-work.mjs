import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {classify,collectCalls,inject} from './work-policy.mjs'
import {relayEvents} from './work-responses.mjs'
import {transaction} from './catalog-switch.mjs'
import fs from 'node:fs'
const now=Date.now(),ts=now.toString(16).padStart(12,'0')
const id=ts.slice(0,8)+'-'+ts.slice(8)+'-7001-8000-111111111111'
const b={stream:true,model:'gpt-6',tools:[{type:'function',name:'demo'}],input:[{role:'developer',content:'Plan'},{role:'user',content:[{type:'input_text',text:'plain text'}]}]}
const check=(body,existing,start=now-100)=>classify(body,id,existing,start,now)
assert.equal(check(b).text,'plain text')
assert.equal(check(b,null,now+1).reason,'outside_window')
assert.equal(check({...b,previous_response_id:'old'}).reason,'history_blocked')
assert.equal(check({...b,input:[{role:'assistant'},...b.input]}).reason,'history_blocked')
assert.equal(check({...b,tools:[],input:b.input.slice(1)}).reason,'unrecognized_probe')
const context={pending:new Set()}
const copy=structuredClone(b);inject(copy,'notes')
assert.deepEqual(copy.tools,b.tools);assert.deepEqual(copy.input[0],b.input[0])
assert.equal(copy.input[1].content.at(-1).text,'plain text')
const next={...b,input:[...b.input,{type:'function_call_output',call_id:'abc',output:'ok'}]}
assert.equal(check(next,context).reason,'unmatched_tool')
const stream=Readable.from([Buffer.from('data: {"type":"response.completed","response":{"status":"completed","output":[{"type":"function_call","call_id":"abc"}]}}\n\n')])
stream.headers={}
await relayEvents(stream,(_,done,e)=>{assert(done);collectCalls(context.pending,e)},()=>{})
assert.deepEqual(check(next,context).results,['abc'])
assert.equal(check({...b,input:[...next.input,{role:'assistant'},b.input.at(-1)]},context).text,'plain text')
const dir=fs.mkdtempSync('desktop-offline-')
const tx=transaction(dir)
fs.writeFileSync(dir+'/config.toml','# test\n')
tx.apply('# test temporary\n','TEST=1\n')
tx.restore()
assert.equal(fs.readFileSync(dir+'/config.toml','utf8'),'# test\n')
assert(!fs.existsSync(dir+'/.env'))
console.log('OK: prefix-free, closed on old/unknown, Plan fields, tool correlation, multi-turn, temporary rollback')
import {compactAllowed,serialize,auxiliary} from './work-aux.mjs'
assert(!compactAllowed({...b,stream:false},null))
assert(compactAllowed({...b,stream:false},context))
assert(auxiliary({client_metadata:{thread_source:'system'}},{}))
const run=serialize(),order=[]
await Promise.all([run(async()=>{await Promise.resolve();order.push(1)}),run(async()=>order.push(2))])
assert.deepEqual(order,[1,2])
console.log('OK: compact scope, background exclusion, serialization')


const blank=transaction(dir+'/blank');blank.apply('# first\n','TEST=1\n');blank.restore();assert(!fs.existsSync(dir+'/blank/config.toml'));assert(!fs.existsSync(dir+'/blank/.env'));console.log('First-use rollback OK')
