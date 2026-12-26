import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tdam-data-'))
const app=path.join(tmp,'App with space')
fs.mkdirSync(app)
fs.mkdirSync(path.join(app,'.git'))
fs.copyFileSync(path.join(import.meta.dirname,'data-paths.mjs'),path.join(app,'data-paths.mjs'))
function run(dir,ok,install=false){
 const env={...process.env}
 delete env.TDAM_DESKTOP_DATA_DIR
 if(dir)env.TDAM_DESKTOP_DATA_DIR=dir
 const probe="import {prepareData,dataRoot,desktopData,gatewayData} from './data-paths.mjs';"+(install?'prepareData();':'')+"console.log(JSON.stringify([dataRoot,desktopData,gatewayData]))"
 const r=spawnSync(process.execPath,['--input-type=module','-e',probe],{env,encoding:'utf8',cwd:app})
 if(!ok){assert.equal(r.status,1);assert.match(r.stderr,/data directory|data root|outside|absolute|Legacy/);return}
 assert.equal(r.status,0,r.stderr)
 const root=dir||app+'-Data'
 assert.deepEqual(JSON.parse(r.stdout),[root,path.join(root,'desktop'),path.join(root,'gateway')])
}
run(null,true)
assert(!fs.existsSync(app+'-Data'))
run(path.join(app,'dist','private'),false)
run('relative',false)
const other=path.join(tmp,'repo')
fs.mkdirSync(other);fs.mkdirSync(path.join(other,'.git'))
run(path.join(other,'Data'),false)
const existing=path.join(tmp,'existing')
fs.mkdirSync(existing);run(existing,false)
run(null,true,true)
run(null,true)
run(path.join(tmp,'custom data'),true,true)
assert.deepEqual(fs.readdirSync(app).sort(),['.git','data-paths.mjs'])
fs.mkdirSync(path.join(app,'desktop','private'),{recursive:true})
run(null,false)
console.log('PASS default, custom, ACL creation, reopen, no config in app, Git/legacy/occupied/relative guards. Only temporary marker files created.')
