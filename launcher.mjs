import {desktopData,gatewayData} from './data-paths.mjs'
import {spawnSync} from 'node:child_process'
import {createInterface} from 'node:readline/promises'
import fs from 'node:fs'
import path from 'node:path'
import {instance,args,docker,checkOwnership} from './desktop/instance.mjs'
process.chdir(import.meta.dirname)
const ask=async q=>{const io=createInterface({input:process.stdin,output:process.stdout});try{return (await io.question(q)).trim()}finally{io.close()}}
function run(f,...a){
 const result=spawnSync(process.execPath,[path.resolve(import.meta.dirname,f),...a],{stdio:'inherit'})
 if(result.status!==0)throw Error('Step did not complete: '+f)
}
function installed(){return fs.existsSync(path.join(desktopData,'instance'))}
async function main(){
 const cmd=process.argv[2]
 if(cmd==='check'){run('desktop/stack.mjs','check');run('gateway/setup.mjs','check');return}
 if(cmd==='setup'){
 const choice=await ask('1. Codex subscription (local gateway) [default]\n2. Standard TDAM only\nQ. Cancel\nSelect: ')
 if(!['','1','2'].includes(choice))return
 run('desktop/stack.mjs','install')
 if(!installed())return
 if(choice!=='2')run('gateway/setup.mjs','install')
 console.log('Optional models: desktop/Configure-Models.cmd. No provider change during setup.')
 if(await ask('Type START to start TDAM and initialize an empty instance, or Enter to finish setup: ')!=='START')return
 }else if(!installed()){console.log('Run Setup.cmd first.');return}
 process.chdir(path.resolve(import.meta.dirname,'desktop'))
 const id=instance();checkOwnership(id)
 const running=fs.existsSync(path.join(desktopData,'compose.yaml'))?docker([...args(id),'ps','--status','running','--services']):''
 if(!running)run('desktop/stack.mjs','start')
 if(docker([...args(id),'ps','--status','running','--services']).split(/\s+/).length!==5)throw Error('Stack not fully running. Check Docker Desktop.')
 if(!fs.existsSync(path.join(desktopData,'.admin-key'))){
 run('desktop/initialize.mjs')
 console.log('Complete Panel sign-in and Session default at http://127.0.0.1:8125, then run Daily.cmd.')
 return
 }
 if(cmd==='daily'){
 if(!fs.existsSync(path.join(gatewayData,'settings.json')))throw Error('Install gateway first or use standard TDAM.')
 run('gateway/work.mjs')
 }else console.log('Open http://127.0.0.1:8125 and set your Session default. Daily.cmd starts the gateway.')
}
main().catch(e=>{console.error('STOP.',e.message);process.exitCode=1})
