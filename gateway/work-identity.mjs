import {gatewayData} from '../data-paths.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
function dpapi(op,data){
 const script='Add-Type -AssemblyName System.Security;$ErrorActionPreference="Stop";$b=[Convert]::FromBase64String([Console]::In.ReadToEnd());$out=[Security.Cryptography.ProtectedData]::'+op+'($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser);[Console]::Out.Write([Convert]::ToBase64String($out))'
 try{return Buffer.from(execFileSync(path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-Command',script],{input:data.toString('base64'),encoding:'ascii',windowsHide:true,stdio:['pipe','pipe','ignore']}),'base64')}
 catch{throw Error('Windows user protection unavailable. Stop.')}
}
export function verifyLocalProtection(){
 const probe=Buffer.from('offline-roundtrip')
 assert(dpapi('Unprotect',dpapi('Protect',probe)).equals(probe))
}
export async function identity(ask,settings,project){
 const profile=settings.profile
 assert(typeof profile==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(profile),'Choose a local profile label')
 const file=path.join(gatewayData,project+'-'+profile+'.dpapi')
 const scope=settings.scope
 assert(Array.isArray(scope)&&(scope.length===0||scope.length===3&&scope.every(x=>typeof x==='string'&&/^[\w-]{1,120}$/.test(x))),'scope must be [] or three IDs')
 console.log('Local profile:',profile,'| Scope:',scope.length?'Panel default, then '+scope.join(','):'TDAM Panel session default')
 const cached=fs.existsSync(file)
 const user=cached?dpapi('Unprotect',fs.readFileSync(file)).toString():await ask('TDAM User Key (hidden). Do not enter model or ChatGPT credentials.',true)
 if(!/^sk-mem-[A-Za-z0-9_-]{8,200}$/.test(user))throw Error('Invalid TDAM member key format')
 return {scope,user,cached,save(){if(!cached)fs.writeFileSync(file,dpapi('Protect',Buffer.from(user)),{flag:'wx'})}}
}