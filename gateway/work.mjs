import {gatewayData} from '../data-paths.mjs'
import {relayEvents} from './work-responses.mjs'
import https from 'node:https'
import fs from 'node:fs'
import {createPrivateKey,randomBytes,generateKeyPairSync} from 'node:crypto'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(path.dirname(fileURLToPath(import.meta.url)))
const [mode,exe]=process.argv.slice(2)
import {windowsAgent,kind} from './network.mjs'

import {createInterface as lines} from 'node:readline'
import {randomUUID} from 'node:crypto'
import {Writable} from 'node:stream'
import {createInterface as prompt} from 'node:readline/promises'
async function ask(msg,masked=false){
 assert(process.stdin.isTTY,'Run from a local interactive console')
 const io=prompt({input:process.stdin,terminal:true,output:masked?new Writable({write(c,e,done){done()}}):process.stdout,historySize:0})
 try{console.log(msg);return (await io.question('')).trim()}finally{io.close();console.log()}
}
import {classify,collectCalls,inject} from './work-policy.mjs'
import {identity} from './work-identity.mjs'
const cfgFile=path.join(gatewayData,'settings.json')
const stopFile=path.join(gatewayData,'stop')
if(!fs.existsSync(cfgFile))throw Error('Run Install-Gateway.cmd first')
const settings=JSON.parse(fs.readFileSync(cfgFile,'utf8').replace(/^\uFEFF/,''))
if(settings.proxy)process.env.TDAM_DESKTOP_PROXY=settings.proxy
if(settings.openssl)process.env.TDAM_DESKTOP_OPENSSL=settings.openssl
process.chdir(path.resolve(import.meta.dirname,settings.installation))
const {instance,args,docker,checkOwnership}=await import((await import('node:url')).pathToFileURL(path.resolve('instance.mjs')).href)
const project=instance()
checkOwnership(project)
const compose=args(project)
const running=docker([...compose,'ps','--status','running','--services']).split(/\s+/).sort()
assert(running.join(',')==='bridge,memory-core,memory-hub,proxy,standard','Start matching TDAM stack first')
transaction(userHome()).check()
if(mode==='--check'){windowsAgent().destroy();console.log('Ready. No switch.');process.exit(0)}
const member=await identity(ask,settings,project)
const {user,scope}=member
let enabledAt=Infinity
const sessions=new Map(),seen=new Set()
import {compactAllowed,auxiliary,serialize} from './work-aux.mjs'
const serial=serialize()
let turns=0
async function memory(req,res,h,trace,reject){
 if(halt||res.destroyed||!ready)return reject(503,'inactive')
 let child,up,complete=false,closed,terminalFrame
 try{
  if(h['content-encoding']||!h['content-type']?.startsWith('application/json'))return reject(415,'json_only')
  const chunks=[];let size=0
  for await(const chunk of req){size+=chunk.length;if(size>8000000)return reject(413);chunks.push(chunk)}
  const b=JSON.parse(Buffer.concat(chunks))
  const id=h['session-id']||h.session_id||h['x-codex-session-id']
  const prev=sessions.get(id)
  if(auxiliary(b,h))return reject(409,'background_not_authorized')
  if(req.url===prefix+'/responses/compact'){
   if(!compactAllowed(b,prev)||halt||!ready||res.destroyed)return reject(409,'compact_unknown_thread')
   const body=Buffer.concat(chunks)
   const headers={'content-type':'application/json','content-length':body.length,accept:'application/json','accept-encoding':'identity'}
   for(const k of ['authorization','chatgpt-account-id','user-agent','originator','version','session_id','session-id','openai-beta','x-client-request-id','x-codex-turn-metadata'])if(h[k])headers[k]=h[k]
   turns++;trace('outbound_attempt')
   await new Promise((resolve,fail)=>{
    up=https.request({hostname:'chatgpt.com',port:443,path:prefix+'/responses/compact',method:'POST',headers,agent:officialAgent,rejectUnauthorized:true,signal:AbortSignal.timeout(480000)},r=>{
     trace('upstream_http',r.statusCode)
     if(r.statusCode!==200){halt=true;r.destroy();reject(r.statusCode>=400?r.statusCode:502,'official_rejected');resolve();return}
     res.writeHead(200,{'content-type':r.headers['content-type']||'application/json','cache-control':'no-store'})
     r.once('error',fail);r.once('end',()=>{trace('compact_stream_end');resolve()});r.pipe(res)
    })
    res.once('close',()=>{if(!res.writableEnded){up.destroy();fail(Error())}})
    up.once('error',fail);up.end(body)
   })
   return
  }
  const plan=classify(b,id,prev,enabledAt)
  if(plan.reason){console.log('Local skip:',plan.reason);return reject(409,plan.reason)}
  if(halt||!ready||res.destroyed)return reject(403)
  const {createHash}=await import('node:crypto')
  const stamp=createHash('sha256').update(JSON.stringify([id,b.input,b.previous_response_id])).digest('hex')
  if(seen.has(stamp))return reject(409,'duplicate')
  seen.add(stamp)
  const session=prev||{sid:randomUUID(),pending:new Set()}
  const nextCalls=new Set()
  if(plan.results){
   trace('native_tool_step')
   for(const call of plan.results)session.pending.delete(call)
  }else{
   child=spawn('docker.exe',[...compose,'exec','-T','bridge','node','/bridge.mjs','turn'],{windowsHide:true,stdio:['pipe','pipe','ignore'],timeout:610000})
   child.stdin.on('error',()=>{})
   closed=new Promise(resolve=>{child.once('error',()=>resolve(1));child.once('close',resolve)})
   const reader=lines({input:child.stdout})
   const first=Promise.race([once(reader,'line').then(([s])=>JSON.parse(s)),closed.then(()=>null),new Promise(resolve=>setTimeout(()=>resolve(null),35000).unref())])
   child.stdin.write(JSON.stringify({user,scope,session:session.sid,text:plan.text,model:b.model})+'\n')
   const event=await first
   if(!event?.context?.startsWith('<tdai_injections>')||halt||res.destroyed){
    trace('tdam_proxy_unbound_or_failed',event?.proxyStatus||null)
    child.stdin.destroy();child.kill();return reject(502,'memory_unavailable')
   }
   session.context=event.context
   session.pending.clear()
   trace('tdam_injection_block')
  }
  if(halt||!ready||res.destroyed)throw Error()
  res.once('close',()=>{if(!complete&&!res.writableEnded){up?.destroy();child?.stdin.destroy();child?.kill()}})
  inject(b,session.context)
  b.store=false

  b.stream=true
  const body=JSON.stringify(b)
  const headers={'content-type':'application/json','content-length':Buffer.byteLength(body)}
  for(const k of ['authorization','chatgpt-account-id','accept','user-agent','originator','version','session_id','session-id','openai-beta','x-client-request-id','x-codex-turn-metadata'])if(h[k])headers[k]=h[k]
  headers.accept='text/event-stream';headers['accept-encoding']='identity'
  turns++;trace('outbound_attempt')
  await new Promise((resolve,rejectPromise)=>{
   up=https.request({hostname:'chatgpt.com',port:443,path:prefix+'/responses',method:'POST',headers,agent:officialAgent,rejectUnauthorized:true,signal:AbortSignal.timeout(480000)},async r=>{
    try{
     trace('upstream_http',r.statusCode)
     if(r.statusCode!==200){
      r.destroy();halt=true;trace('official_rejected',r.statusCode)
      reject(r.statusCode>=400?r.statusCode:502,'upstream_stop');child?.stdin.destroy();child?.kill();resolve();return
     }
     await relayEvents(r,async(chunk,terminal,obj)=>{
      collectCalls(nextCalls,obj)
      if(res.destroyed||child?.stdin.destroyed)throw Error('delivery_cancelled')
      if(child&&!child.stdin.write(chunk.toString('base64')+'\n'))await once(child.stdin,'drain')
      if(terminal){complete=true;child?.stdin.end('END\n')}
      if(!res.headersSent)res.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-store'})
      if(terminal)terminalFrame=chunk
      else if(!res.write(chunk))await Promise.race([once(res,'drain'),once(res,'close').then(()=>{throw Error('delivery_cancelled')})])
     },trace)
     trace('stream_end');resolve()
    }catch(e){
     const cls=['unsupported_format','non_sse','invalid_frame','invalid_event','upstream_event_error','missing_completed','completion_invalid','delivery_cancelled','frame_limit'].includes(e.message)?e.message:'stream_error'
     trace(cls);console.log('STOP: stream not completed:',cls);rejectPromise(Error())
    }
   })
   up.once('error',rejectPromise);up.end(body)
  })
  const code=child?await closed:0
  if(!complete){trace('no_complete_response');console.log('STOP: no completed response. L0 unknown.');return}
  for(const c of nextCalls)session.pending.add(c)
  sessions.set(id,session)
  if(!res.destroyed)res.end(terminalFrame)
  if(!child){trace('native_tool_completed');return}
  trace(code===0?'proxy_stream_finished':'proxy_stream_unconfirmed')
  trace('storage_not_verified')
  console.log('Official attempts:',turns,code===0?'Proxy stream finished. Verify storage in TDAM Panel.':'STOP: Proxy delivery unconfirmed. Check TDAM panel.')
  if(code!==0)halt=true
 }catch{up?.destroy();child?.stdin.destroy();child?.kill();halt=true;trace('stop_error');if(!res.headersSent)reject(502);else res.destroy()}

}

const officialAgent=windowsAgent()
const dir=fs.mkdtempSync(path.join(gatewayData,'desktop-')),home=path.join(dir,'home'),work=path.join(dir,'empty')
for(const d of [home,work])fs.mkdirSync(d)
const ca=path.join(dir,'ca.pem'),gate=randomBytes(32).toString('hex')
const keygen=()=>generateKeyPairSync('ec',{namedCurve:'prime256v1'}).privateKey.export({type:'pkcs8',format:'pem'})
const root=keygen(),key=keygen()
const ssl=(args,input)=>{
 const file=path.join(dir,'temp.enc'),passphrase=randomBytes(32).toString('hex')
 fs.writeFileSync(file,createPrivateKey(input).export({format:'pem',type:'pkcs8',cipher:'aes-256-cbc',passphrase}),{flag:'wx'})
 args[args.indexOf('-')]=file
 args.push('-passin','stdin')
 input=passphrase+'\n'
 try{return execFileSync(process.env.TDAM_DESKTOP_OPENSSL||'openssl.exe',args,{input,env:{...process.env,OPENSSL_CONF:path.join(import.meta.dirname,'local.cnf')},stdio:['pipe','pipe','inherit'],windowsHide:true})}finally{fs.unlinkSync(file)}}
ssl(['req','-new','-x509','-days','1','-key','-','-subj','/CN=8C ephem','-addext','basicConstraints=critical,CA:TRUE,pathlen:0','-addext','keyUsage=critical,keyCertSign','-out',ca],root)
const csr=path.join(dir,'server.csr')
ssl(['req','-new','-key','-','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1','-addext','extendedKeyUsage=serverAuth','-addext','basicConstraints=critical,CA:FALSE','-out',csr],key)
const cert=ssl(['x509','-req','-in',csr,'-CA',ca,'-CAkey','-','-set_serial','2','-days','1','-copy_extensions','copy'],root)
const prefix='/backend-api/codex',port=18443

let ready=false,halt=false,calls=0
let sequence=0
const diagPath=path.join(dir,'gateway-status.jsonl')
function traceFor(req){
 const id=++sequence
 const operation=req.method==='GET'&&req.url.split('?')[0]===prefix+'/models'?'catalog':req.method==='POST'&&req.url===prefix+'/responses'?'responses':req.url===prefix+'/responses/compact'?'compact':'other'
 return (stage,status=null)=>{
  try{fs.appendFileSync(diagPath,JSON.stringify({id,operation,stage,status})+'\n')}catch{console.error('Gateway diagnostics unavailable')}
 }
}
const server=https.createServer({key,cert,minVersion:'TLSv1.2'},(req,res)=>{
 const trace=traceFor(req)
 const reject=(n,stage='local_reject')=>{trace(stage,n);res.writeHead(n,{'cache-control':'no-store'});res.end()}
 async function route(){
 const h=req.headers
 if(halt||!ready||h.host!=='127.0.0.1:18443'||h['x-gateway-key']!==gate||!h.authorization?.startsWith('Bearer ')||h['x-api-key']||h['x-inference-authorization'])return reject(403,halt?'local_halted':!ready?'local_not_ready':'local_access')
 const catalog=req.method==='GET'&&req.url.split('?')[0]===prefix+'/models'

 if(req.method==='POST'&&[prefix+'/responses',prefix+'/responses/compact'].includes(req.url))return serial(()=>memory(req,res,h,trace,reject))
 if(!catalog||h['transfer-encoding']||(h['content-length']&&h['content-length']!=='0'))return reject(404,'unsupported_route')
 const headers={}
 for(const k of ['authorization','chatgpt-account-id','accept','content-type','user-agent','originator','version','session_id','session-id','openai-beta','x-client-request-id','x-codex-turn-metadata'])if(h[k])headers[k]=h[k]

 calls++;trace('outbound_attempt')
 const up=https.request({hostname:'chatgpt.com',port:443,path:req.url,method:'GET',headers,agent:officialAgent,rejectUnauthorized:true,signal:AbortSignal.timeout(85000)},r=>{
 const n=r.statusCode;trace('upstream_http',n)
 console.log(catalog?'catalog':'responses',n)
 if(n<200||n>=300){halt=true;console.log('STOP. Quit Desktop.');r.destroy();return reject(n>=400?n:502,'upstream_relay')}
 res.writeHead(n,{'content-type':r.headers['content-type']||'application/json','cache-control':'no-store'})
 r.on('error',()=>res.destroy());r.pipe(res)
 })
 up.on('error',e=>{trace('upstream_transport_error');trace('transport_'+kind(e));halt=true;if(!res.headersSent)reject(502,'transport_failure');else res.destroy()})
 res.once('close',()=>up.destroy());up.end()
 }
 route().catch(()=>{halt=true;if(!res.headersSent)reject(400);else res.destroy()})
})

import {transaction,userHome,idle} from './catalog-switch.mjs'
import {createInterface} from 'node:readline/promises'
const tx=transaction(userHome())
tx.check()
for(const k of ['SSL_CERT_FILE','CODEX_CA_CERTIFICATE','TDAM_GATE'])assert(!process.env[k],'Conflicting environment. Stop.')
server.listen(port,'127.0.0.1')
await once(server,'listening')
if(fs.existsSync(stopFile))fs.unlinkSync(stopFile)
import tls from 'node:tls'
import {X509Certificate} from 'node:crypto'
const bundle=path.join(dir,'windows-plus-local.pem')
const trusted=new Set()
for(const pem of tls.getCACertificates('system')){
 const x=new X509Certificate(pem)
 if(x.ca && x.validFromDate<=new Date() && x.validToDate>new Date() && x.checkIssued(x) && x.verify(x.publicKey))trusted.add(x.toString())
}
assert(trusted.size>0,'Windows trust unavailable')
fs.writeFileSync(bundle,[...trusted,fs.readFileSync(ca,'utf8')].join('\n'),{flag:'wx'})
console.log('V2 Windows trusted roots:',trusted.size,'+ 1 temporary CA')
console.log('GATEWAY READY. New chats opened AFTER APPLY. Native approvals. Official usage applies. Certificates last up to one day.')
console.log('ALL accepted new chats: TDAM stores user text and initial model stream (may include tool arguments); retrieved notes go to official inference. No old chats. Client default sandbox and on-request approval. Quit Desktop and CLI before APPLY.')
console.log('Temporary .env: Codex CA path and disposable local-only gateway code. No ChatGPT login data.')
console.log('Diagnostics:',diagPath)
const rl=createInterface({input:process.stdin,output:process.stdout})
try{
 const answer=await rl.question(member.cached?'APPLY = authorize TDAM using saved Windows profile. Enter cancels: ':'SAVE = authorize TDAM + protect TDAM key for this Windows user. APPLY = this run only. Enter cancels: ')
 if(answer==='APPLY'||(!member.cached&&answer==='SAVE')){
  idle()
  if(answer==='SAVE')member.save()
  const conf='model_provider = "tdam_desktop"\napproval_policy = "on-request"\ncheck_for_update_on_startup = false\n'+fs.readFileSync(path.join(import.meta.dirname,'provider.toml.example'),'utf8').replace(/^\uFEFF/,'')
  tx.apply(conf+'\n'+fs.readFileSync(path.join(import.meta.dirname,'remote-settings.toml'),'utf8'),'SSL_CERT_FILE="'+bundle.replaceAll('\\','/')+'"\nTDAM_GATE='+gate+'\n')
  enabledAt=Date.now();ready=true
  console.log('APPLIED. Start ChatGPT, create a NEW chat, type normally. No prefix. Do not open old tasks.')
  console.log('After quitting Desktop run Restore-Desktop.cmd EVEN IF the server exits.')
  const deadline=new X509Certificate(cert).validToDate.getTime()-60000
  while(!halt&&!fs.existsSync(stopFile)&&Date.now()<deadline&&fs.existsSync(path.join(userHome(),'tdam-desktop-active.json')))await new Promise(r=>setTimeout(r,800))
 }
}catch{console.error('HOLD. Close active tasks normally. Check Restore-Desktop.cmd before retrying.');process.exitCode=1}
finally{rl.close();halt=true;officialAgent.destroy();server.close();server.closeAllConnections();console.log('Server closed. If switched, quit Desktop and run Restore-Desktop.cmd.')}

