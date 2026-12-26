import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {randomUUID,createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
export function idle(){
 const ps=process.env.SystemRoot+'\\System32\\WindowsPowerShell\\v1.0\\powershell.exe'
 execFileSync(ps,['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop';if(@(Get-Process|Where-Object {$_.ProcessName -in 'ChatGPT','Codex'}).Count){exit 1}"],{windowsHide:true,stdio:'ignore'})
}
const hash=data=>createHash('sha256').update(data).digest('hex')
export function transaction(base){
 const loc=name=>path.join(base,name)
 const cfg=loc('config.toml'),dot=loc('.env'),record=loc('tdam-desktop-active.json'),backup=loc('config.toml.tdam-original')
 const normal=p=>fs.lstatSync(p).isFile()
 const check=()=>{assert(!fs.existsSync(loc('8c-catalog-active.json'))&&!fs.existsSync(loc('config.toml.8c-original')),'Restore previous client first.');assert((!fs.existsSync(cfg)||normal(cfg))&&(!fs.existsSync(base)||fs.lstatSync(base).isDirectory()));for(const p of [dot,record,backup])assert(!fs.existsSync(p),'Existing .env or prior test. Stop.')}
 function restore(){
  if(!fs.existsSync(record)){assert(!fs.existsSync(backup));return 'No active switch'}
  assert(normal(record))
  const m=JSON.parse(fs.readFileSync(record,'utf8'))
  assert(m.version===1&&/^[a-f0-9-]{36}$/.test(m.id))
  if(fs.existsSync(dot)){
   assert(normal(dot)&&hash(fs.readFileSync(dot))===m.env,'Temporary environment changed. Stop.')
   fs.unlinkSync(dot)
  }
  if(fs.existsSync(backup)){
   assert(normal(backup))
   if(fs.existsSync(cfg)){
    assert(normal(cfg))
    const held=loc('tdam-desktop-'+m.id+'.toml.saved')
    assert(!fs.existsSync(held));fs.renameSync(cfg,held)
   }
   fs.renameSync(backup,cfg)
  }
  if(!m.original&&fs.existsSync(cfg)){assert(normal(cfg));fs.renameSync(cfg,loc('tdam-desktop-'+m.id+'.toml.saved'))}
  if(m.original)assert(normal(cfg));fs.unlinkSync(record)
  return 'RESTORED. Start ChatGPT normally.'
 }
 function apply(config,env){
  check()
  if(!fs.existsSync(base))fs.mkdirSync(base)
  const original=fs.existsSync(cfg)
  fs.writeFileSync(record,JSON.stringify({version:1,original,id:randomUUID(),env:hash(env)}),{flag:'wx'})
  try{
   if(original)fs.renameSync(cfg,backup)
   fs.writeFileSync(cfg,config,{flag:'wx'})
   fs.writeFileSync(dot,env,{flag:'wx'})
  }catch(e){restore();throw e}
 }
 return {check,restore,apply}
}
export function userHome(){
 const root=path.join(process.env.USERPROFILE,'.codex')
 if(process.env.CODEX_HOME)assert(path.resolve(process.env.CODEX_HOME).toLowerCase()===root.toLowerCase())
 return root
}
