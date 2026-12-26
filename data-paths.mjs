import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'

const product=fs.realpathSync.native(import.meta.dirname)
const override=process.env.TDAM_DESKTOP_DATA_DIR
const raw=override??(product+'-Data')
const inside=(parent,child)=>{
 const rel=path.relative(parent,child)
 return rel===''||(!path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep))
}
function validate(p){
 if(!/^[a-z]:[\\/]/i.test(p)||/[\r\n"$]/.test(p)||p.slice(2).includes(':'))throw Error('Choose a local absolute Windows TDAM_DESKTOP_DATA_DIR')
 const target=path.resolve(p)
 if(inside(product,target)||inside(target,product))throw Error('Keep data outside the product tree')
 for(let d=target;;d=path.dirname(d)){
  if(/[. ]$/.test(d))throw Error('Invalid data path')
  const stat=fs.lstatSync(d,{throwIfNoEntry:false})
  if(stat){
   if(!stat.isDirectory()||fs.realpathSync.native(d).toLowerCase()!==d.toLowerCase())throw Error('No links or aliases in TDAM data path')
   if(fs.lstatSync(path.join(d,'.git'),{throwIfNoEntry:false}))throw Error('Choose a data directory outside Git')
  }
  if(d===path.dirname(d))break
 }
 return target
}
export const dataRoot=validate(raw)
const legacy=['desktop','gateway'].some(part=>fs.lstatSync(path.join(product,part,'private'),{throwIfNoEntry:false}))
function location(part){
 if(fs.existsSync(dataRoot)&&!fs.lstatSync(path.join(dataRoot,'.tdam-desktop-data'),{throwIfNoEntry:false})?.isFile())throw Error('Choose a new TDAM data directory or the existing marked data root')
 if(legacy){
  if(process.argv[2]==='stop'&&!fs.existsSync(dataRoot))return path.join(product,part,'private')
  throw Error('Legacy private directory detected. Restore Desktop and stop the old installation before planning migration. Nothing moved.')
 }
 return validate(path.join(dataRoot,part))
}
export const desktopData=location('desktop')
export const gatewayData=location('gateway')
export function prepareData(){
 validate(dataRoot)
 if(!fs.existsSync(dataRoot)){
  fs.mkdirSync(dataRoot,{recursive:true})
  validate(dataRoot)
  const sid=execFileSync('powershell.exe',['-NoProfile','-Command','[Security.Principal.WindowsIdentity]::GetCurrent().User.Value'],{encoding:'utf8'}).trim()
  if(!/^S-[\d-]+$/.test(sid))throw Error('Windows permissions unavailable')
  execFileSync('icacls.exe',[dataRoot,'/inheritance:r','/grant:r','*'+sid+':(OI)(CI)F','*S-1-5-18:(OI)(CI)F'],{stdio:'ignore'})
  fs.writeFileSync(path.join(dataRoot,'.tdam-desktop-data'),'1\n',{flag:'wx'})
 }
 if(!fs.lstatSync(path.join(dataRoot,'.tdam-desktop-data'),{throwIfNoEntry:false})?.isFile())throw Error('Data root already exists without installation marker. Choose a new directory.')
}
