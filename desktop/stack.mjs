import path from 'node:path'
import {desktopData,dataRoot} from '../data-paths.mjs'
import fs from 'node:fs'
import net from 'node:net'
import {execFileSync} from 'node:child_process'
import {createInterface} from 'node:readline/promises'
import {instance,args,docker,checkOwnership,bootstrap} from './instance.mjs'
process.chdir(import.meta.dirname)
const read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')
const cmd=process.argv[2]
const ask=async msg=>{const rl=createInterface({input:process.stdin,output:process.stdout});try{return await rl.question(msg)}finally{rl.close()}}
function render(f,c){
 return read(f+'.in').replace(/@@(\w+)@@/g,(_,k)=>{
 if(!Object.hasOwn(c,k))throw Error('Template missing '+k)
 return String(c[k]).replaceAll('$',()=> '$$')
 })
}
async function ports(){
 const busy=[]
 for(const port of [8420,8125,8424,8096,18443]){
 const s=net.createServer()
 await new Promise(resolve=>{s.once('error',()=>{busy.push(port);resolve()});s.listen(port,'127.0.0.1',()=>s.close(resolve))})
 }
 console.log('Busy loopback ports:',busy.join(', ')||'none')
 return busy
}
function config(id,offline){
 let models
 try{models=JSON.parse(read(offline?'models.example.json':desktopData+'/models.json'))}catch{throw Error('Fix Data/desktop/models.json syntax')}
 const c={id,bridge:path.join(import.meta.dirname,'bridge.mjs').replaceAll('\\','/')}
 for(const k of ['service','relay']){
 c[k]=offline?'offline-only':read(desktopData+'/'+k).trim()
 if(!offline&&!/^[0-9a-f]{64}$/.test(c[k]))throw Error('Invalid local service configuration')
 }
 for(const name of ['memory','hub','proxy']){
 const m=models[name]
 if(!m||typeof m.enabled!=='boolean')throw Error('Invalid '+name+' profile')
 if(m.enabled){
 const u=new URL(m.url)
 if(u.username||u.password||u.search||u.hash||!(u.protocol==='https:'||u.protocol==='http:'&&u.hostname==='host.docker.internal')||!m.key||!m.model||u.hostname==='chatgpt.com')throw Error('Configure own compatible model endpoint and separate credential for '+name)
 }
 c[name+'On']=m.enabled
 for(const [k,v] of Object.entries({Url:m.enabled?m.url:'http://127.0.0.1:1/v1',Model:m.enabled?m.model:'disabled',Key:m.enabled?m.key:'disabled'})){
 if(typeof v!=='string'||!/^[\x21-\x7e]+$/.test(v)||/["\\]/.test(v))throw Error('Invalid profile value')
 c[name+k]=v
 }
 }
 c.promptMode=models.promptMode==='chat'?'chat':'code'
 return c
}
async function main(){
 if(!['install','check','start','stop','configure'].includes(cmd))throw Error('Choose install/check/start/stop/configure')
 const check=cmd==='check'
 console.log('External data directory:',dataRoot)
 if(cmd==='stop'){
 const id=instance();checkOwnership(id);docker([...args(id),'stop']);console.log('Stopped this installation only. Data kept.');return
 }
 if(cmd==='configure'){
 instance();execFileSync('notepad.exe',[desktopData+'/models.json']);return
 }
 if(process.platform!=='win32'||+process.versions.node.split('.')[0]<26)throw Error('Use Windows with Node 26+')
 if(docker(['info','--format','{{.OSType}}'])!=='linux')throw Error('Use Docker Desktop Linux containers')
 console.log(docker(['compose','version']))

 const c0=config('tdam_offline',true)
 for(const f of ['core.yaml','proxy.yaml','standard.yaml'])render(f,c0)
 docker(['compose','--env-file','empty.env','-p','tdam_offline','-f','-','config','--quiet'],render('compose.yaml',c0))
 const missing=[]
 for(const image of new Set(read('compose.yaml.in').match(/agentmemory\/[\w-]+@sha256:[a-f0-9]{64}/g))){
 try{docker(['image','inspect',image,'--format','{{.Id}}'])}catch{missing.push(image)}
 }
 console.log('Offline template validation OK. Missing images:',missing.length)
 const busy=await ports()
 if(check){console.log('CHECK ONLY. No changes.');return}
 if(cmd==='install'){
 if(await ask('INSTALL = create private settings if absent and download missing pinned images. No start. ')!=='INSTALL')return
 for(const image of missing)docker(['pull',image])
 bootstrap();console.log('Installed. Optional: Configure-Models.cmd. Then Start.cmd and Initialize.cmd.');return
 }
 if(missing.length||busy.some(p=>p!==18443))throw Error('Free the required ports or install missing images first. No automatic switch.')
 const id=instance();checkOwnership(id)
 if(docker(['ps','-q','--filter','label=com.docker.compose.project='+id]))throw Error('Already running. Do not recreate.')
 const c=config(id,false)
 console.log('External profiles: memory',c.memoryOn,'Hub',c.hubOn,'standard Proxy',c.proxyOn)
 if((c.memoryOn||c.hubOn||c.proxyOn)&&await ask('Models may receive data and bill separately. Type START to authorize configured services: ')!=='START')return
 for(const f of ['compose.yaml','core.yaml','proxy.yaml','standard.yaml'])fs.writeFileSync(desktopData+'/'+f,render(f,c))
 docker([...args(id),'config','--quiet'])
 docker([...args(id),'up','--wait','--wait-timeout','180','--pull','never','--no-build'])
 console.log('Panel http://127.0.0.1:8125 | first use: Initialize.cmd | Desktop: Daily.cmd')
}
main().catch(e=>{console.error('STOP.',e.message?.startsWith('Command failed')?'Check Windows prerequisites.':e instanceof TypeError?'Check local settings and templates.':e.message);process.exitCode=1})