// No OpenAI credentials or model access here. Only the desktop Proxy can reach this private network.
import http from 'node:http'
import {once} from 'node:events'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createInterface} from 'node:readline'
const secret=fs.readFileSync('/run/desktop/service','utf8').trim()
const relay=fs.readFileSync('/run/desktop/relay','utf8').trim()
const deny=r=>{r.writeHead(403);r.end()}
if(process.argv[2]==='verify-service'){
 http.createServer((q,r)=>{
  if(q.method!=='POST'||q.url!=='/v3/meta/auth/verify'||q.headers['x-tdai-service-id']!=='default')return deny(r)
  const up=http.request('http://memory-core:8420/v3/meta/auth/verify',{method:'POST',headers:{authorization:'Bearer '+secret,'content-type':'application/json','x-tdai-service-id':'default'},signal:AbortSignal.timeout(5000)},v=>{r.writeHead(v.statusCode,{'content-type':'application/json'});v.pipe(r)})
  up.on('error',()=>r.destroy());q.pipe(up)
 }).listen(9100,'0.0.0.0')
}else{
 const lines=createInterface({input:process.stdin,crlfDelay:Infinity})[Symbol.asyncIterator]()
 const {user,scope,session,text,model}=JSON.parse((await lines.next()).value)
 const input=[{type:'message',role:'developer',content:[{type:'input_text',text:'TDAM Desktop'}]},{type:'message',role:'user',content:[{type:'input_text',text}]}]
 let taken=false,finished=false
 const s=http.createServer(async(q,r)=>{
  try{
   if(taken||q.method!=='POST'||!q.url.endsWith('/responses')||q.headers.authorization!=='Bearer '+relay)return deny(r)
   taken=true
   let b='';q.setEncoding('utf8')
   for await(const part of q){b+=part;assert(b.length<4000000)}
   const obj=JSON.parse(b)
   assert(obj.input.at(-1).content.some(c=>c.text===text))
   const item=obj.input[0].content.find(c=>c.text?.startsWith('<tdai_injections>'))
   assert(item && item.text.length<120000)
   process.stdout.write(JSON.stringify({context:item.text})+'\n')
   r.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-cache'})
   while(true){
    const {value,done}=await lines.next()
    if(done)throw Error()
    if(value==='END'){finished=true;r.end();break}
    if(!r.write(Buffer.from(value,'base64')))await once(r,'drain')
   }
  }catch{r.destroy();process.exit(2)}
 })
 s.listen(9000,'0.0.0.0');await once(s,'listening')
 const resp=await fetch('http://proxy:8096/codex/default/responses',{method:'POST',redirect:'error',signal:AbortSignal.timeout(600000),headers:{'content-type':'application/json','session-id':session,authorization:'Bearer '+user,...(scope.length===3?{'x-team-id':scope[0],'x-agent-id':scope[1],'x-task-id':scope[2]}:{})},body:JSON.stringify({input,model,stream:true,store:false,instructions:'TDAM Desktop'})})
 if(!resp.ok){console.log(JSON.stringify({proxyStatus:resp.status}));process.exit(3)}
 for await(const chunk of resp.body){}
 s.close();process.exit(finished?0:4)
}