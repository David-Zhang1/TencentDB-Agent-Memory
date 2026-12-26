import {desktopData,prepareData} from '../data-paths.mjs'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
export function instance(){
 assert(fs.lstatSync(desktopData).isDirectory(),'No local install. Run Install.cmd.')
 const id=fs.readFileSync(desktopData+'/instance','utf8').trim()
 assert(/^tdam_[a-f0-9]{16}$/.test(id),'Invalid local project')
 return id
}
export const args=id=>['compose','--env-file','empty.env','-p',id,'-f',desktopData+'/compose.yaml']
export function docker(a,input){
 try{return execFileSync('docker.exe',a,{encoding:'utf8',input,windowsHide:true,stdio:['pipe','pipe','pipe'],timeout:600000}).trim()}
 catch{throw Error('Docker command failed: '+a[0]+' (check engine, images, ports and permissions)')}
}
export function checkOwnership(id){
 for(const type of ['container','volume','network']){
 const ls=(...rest)=>docker([type,'ls',...(type==='container'?['-a']:[]),'-q','--filter','label=com.docker.compose.project='+id,...rest]).split(/\s+/).sort().join(',')
 assert(ls()===ls('--filter','label=tdam.desktop.owner='+id),'Foreign Docker resource. Stop.')
 }
}
export function bootstrap(){
 if(fs.existsSync(desktopData))return instance()
 prepareData()
 const p=desktopData+'-new-'+crypto.randomBytes(8).toString('hex')
 fs.mkdirSync(p)
 const sid=execFileSync('powershell.exe',['-NoProfile','-Command','[Security.Principal.WindowsIdentity]::GetCurrent().User.Value'],{encoding:'utf8'}).trim()
 if(!/^S-[\d-]+$/.test(sid))throw Error('Windows permissions unavailable')
 execFileSync('icacls.exe',[p,'/inheritance:r','/grant:r','*'+sid+':(OI)(CI)F','*S-1-5-18:(OI)(CI)F'],{stdio:'ignore'})
 for(const k of ['service','relay'])fs.writeFileSync(p+'/'+k,crypto.randomBytes(32).toString('hex'),{flag:'wx'})
 fs.writeFileSync(p+'/instance','tdam_'+crypto.randomBytes(8).toString('hex'),{flag:'wx'})
 fs.copyFileSync('models.example.json',p+'/models.json',fs.constants.COPYFILE_EXCL)
 fs.renameSync(p,desktopData)
 return instance()
}