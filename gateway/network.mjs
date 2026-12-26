import https from 'node:https'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
export function windowsAgent(){
 let setting=process.env.TDAM_DESKTOP_PROXY||'auto'
 if(setting==='auto'){
  const script="$s=Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings';if($s.ProxyEnable -eq 1){if($s.ProxyServer -match '^(127\\.0\\.0\\.1|localhost):[0-9]{1,5}$'){$s.ProxyServer}else{exit 2}}else{'direct'}"
  setting=execFileSync('powershell.exe',['-NoProfile','-Command',script],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()
 }
 const direct=setting==='direct'
 assert(direct||/^(127\.0\.0\.1|localhost):\d{1,5}$/.test(setting),'Set TDAM_DESKTOP_PROXY to an approved local proxy or direct')
 return new https.Agent({keepAlive:false,rejectUnauthorized:true,...direct?{}:{proxyEnv:{HTTPS_PROXY:'http://'+setting,NO_PROXY:'localhost,127.0.0.1'}}})
}
export function kind(e){return ['ECONNRESET','ETIMEDOUT','ENOTFOUND','ECONNREFUSED','ABORT_ERR'].includes(e?.code)?e.code:'OTHER'}