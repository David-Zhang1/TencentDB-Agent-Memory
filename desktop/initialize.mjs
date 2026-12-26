import {desktopData} from '../data-paths.mjs'
import fs from 'node:fs'
import {randomBytes} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {createInterface} from 'node:readline/promises'
import assert from 'node:assert/strict'
process.chdir(import.meta.dirname)
const keyPath=desktopData+'/.admin-key'
const pending=desktopData+'/.admin-key.pending'
async function main(){
 if(fs.existsSync(keyPath)){console.log('Already saved: '+keyPath+'. No changes.');return}
 assert(!fs.existsSync(pending),'Previous result uncertain. Stop.')
 assert(fs.lstatSync(desktopData).isDirectory())
 const docker=(args,input)=>execFileSync('docker.exe',args,{input,encoding:'utf8',stdio:['pipe','pipe','ignore'],timeout:20000}).trim()
 const {instance,args:make,checkOwnership}=await import('./instance.mjs');const project=instance();checkOwnership(project);const args=make(project)
 const id=docker([...args,'ps','-q','memory-core'])
 assert(/^[a-f0-9]{12,64}$/.test(id))
 const label=docker(['inspect','--format','{{index .Config.Labels "tdam.desktop.owner"}}|{{index .Config.Labels "com.docker.compose.project"}}|{{index .Config.Labels "com.docker.compose.service"}}|{{.State.Health.Status}}|{{range .Mounts}}{{if eq .Destination "/data/tdai-memory"}}{{.Name}}{{end}}{{end}}',id])
 assert.equal(label,project+'|'+project+'|memory-core|healthy|'+project+'_core')
 if(process.argv[2]==='--check'){console.log('TDAM target OK. No initialization.');return}
 const rl=createInterface({input:process.stdin,output:process.stdout})
 let username
 try{username=(await rl.question("First administrator login (letters, digits, underscore): ")).trim();if(!/^[A-Za-z0-9_]{1,32}$/.test(username))return; if(await rl.question('Create first administrator in EMPTY TDAM only? Type INIT: ')!=='INIT')return}finally{rl.close()}
 const key='sk-mem-'+randomBytes(24).toString('base64url')
 fs.writeFileSync(pending,key,{flag:'wx',mode:0o600})
 const init=async function(){
  const token=process.env.TDAI_GATEWAY_API_KEY
  if(!token)process.exit(2)
  const {username,user_key}=JSON.parse(require('node:fs').readFileSync(0,'utf8'))
  const r=await fetch('http://127.0.0.1:8420/v3/internal/meta/user/init-admin',{method:'POST',redirect:'error',headers:{authorization:'Bearer '+token,'x-tdai-service-id':'default','content-type':'application/json'},body:JSON.stringify({username,user_key}),signal:AbortSignal.timeout(12000)})
  if(r.status===200&&(await r.json()).code===0)console.log('created')
  else console.log('status-'+r.status)
 }
 const result=docker(['exec','-i',id,'node','-e','('+init.toString()+')().catch(()=>process.exit(2))'],JSON.stringify({user_key:key,username}))
 if(result==='created'){fs.renameSync(pending,keyPath);console.log('READY. Open '+keyPath+' locally. Log in at http://127.0.0.1:8125 using User Key. Do not share it.')}
 else if(result==='status-409'){fs.unlinkSync(pending);console.log('STOP. Already initialized. No reset.')}
 else throw Error()
}
main().catch(()=>{console.error('STOP. Check TDAM stack health. If a pending file exists, preserve it and do not retry.');process.exitCode=1})