import {gatewayData,prepareData} from '../data-paths.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {verifyLocalProtection} from './work-identity.mjs'
import {windowsAgent} from './network.mjs'
import {randomUUID} from 'node:crypto'
process.chdir(import.meta.dirname)
const file=path.join(gatewayData,'settings.json')
const action=process.argv[2]
if(action==='stop'){
 if(fs.existsSync(file))fs.writeFileSync(path.join(gatewayData,'stop'),'stop')
 console.log('Stop requested. Exit Desktop, run Restore-Desktop.cmd and reopen normally.')
}else if(action==='configure'){
 if(!fs.existsSync(file))throw Error('Install gateway first')
 execFileSync('notepad.exe',[file])
}else{
 const cfg=JSON.parse(fs.readFileSync(fs.existsSync(file)?file:'settings.example.json','utf8').replace(/^\uFEFF/,''))
 if(process.platform!=='win32'||parseInt(process.versions.node)<26)throw Error('Windows and Node 26+ required')
 execFileSync(cfg.openssl||process.env.TDAM_DESKTOP_OPENSSL||'openssl.exe',['version'])
 if(cfg.proxy)process.env.TDAM_DESKTOP_PROXY=cfg.proxy
 windowsAgent().destroy();verifyLocalProtection()
 if(action==='install'&&!fs.existsSync(file)){
  prepareData()
  const p=gatewayData+'-new-'+randomUUID()
  fs.mkdirSync(p)
  const sid=execFileSync('powershell.exe',['-NoProfile','-Command','[Security.Principal.WindowsIdentity]::GetCurrent().User.Value'],{encoding:'utf8'}).trim()
  if(!/^S-[\d-]+$/.test(sid))throw Error('Windows permissions unavailable')
  execFileSync('icacls.exe',[p,'/inheritance:r','/grant:r','*'+sid+':(OI)(CI)F','*S-1-5-18:(OI)(CI)F'],{stdio:'ignore'})
  fs.writeFileSync(p+'/settings.json',JSON.stringify(cfg,null,2),{flag:'wx'})
  fs.renameSync(p,gatewayData)
 }
 console.log('Gateway prerequisites OK. Settings:',fs.existsSync(file)?'installed':'template only')
}