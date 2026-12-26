import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import process from 'node:process'

// Inspect index blobs only. Never open working files or print their contents.
const git=(...args)=>execFileSync('git',args,{maxBuffer:16*1024*1024,stdio:['ignore','pipe','ignore']})
const deny=/(^|\/)(?:\.git|\.codex|\.ssh|\.aws|\.gnupg|private(?:-.*)?|dist|node_modules|logs?|backups?|runtime|[^/]*-Data|desktop-offline-[^/]*)(\/|$)|(^|\/)(?:\.env(?!\.example$)(?:\..*)?|\.admin-key.*|\.tdam-desktop-data|id_(?:rsa|ed25519).*|auth\.json|credentials(?:\..*)?|\.npmrc|\.netrc|\.git-credentials|config\.toml|models\.json|settings\.json|service|relay|instance)$|\.(?:pem|key|pfx|p12|crt|cer|dpapi|sqlite\d*|db|log|jsonl|bak|dump|zip|7z|tar|gz)(?:[-.].*)?$|\.local\./i
const source=/\.(?:[cm]?[jt]sx?|json|toml|example|in|ya?ml|py|sh|cmd|ps1|txt|md|cnf|css|html|vue|go|rs|sql|xml|lock|sha256|env\.example)$|(^|\/)(?:\.gitignore|\.gitattributes|\.dockerignore|Dockerfile|LICENSE|empty\.env)$/i
function pathIssue(p){
 if(deny.test(p)||/[\x00-\x1f\\:]/.test(p))return 'private or generated path'
 if(!source.test(p))return 'unreviewed file type'
}
function issue(text){
 if(text.includes('\0'))return 'binary'
 if(/-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:sk-|gh[pousr]_|github_pat_|xox[baprs]-)[\w-]{12,}|\bAKIA[A-Z0-9]{16}|\beyJ[\w-]{10,}\.[\w-]+\.[\w-]+|Bearer\s+[a-z0-9._-]{15,}|https?:\/\/[^/\s]+:[^/@\s]+@/i.test(text))return 'credential pattern'
 if(/["']?(?:api[_-]?key|token|password|secret|access[_-]?key|user[_-]?key|key)["']?\s*[:=]\s*["'][a-z0-9+/_.=-]{10,}["']/i.test(text))return 'literal secret candidate'
 if(/(?:\b[a-z]:[\\/]+Users[\\/]+|\/(?:home|Users)\/)[\w.-]+/i.test(text))return 'personal path'
}
function main(){
 if(process.argv[2]==='--self-test'){
  for(const p of ['gateway/private/settings.json','desktop/private-new-tmp/instance','dist/release.zip','notes.db-wal','x/.env','sample.pem','report.jsonl','App-Data/foo.md'])assert(pathIssue(p))
  for(const p of ['desktop/models.example.json','gateway/settings.example.json','gateway/work.mjs','AGENTS.md'])assert(!pathIssue(p))
  assert(issue('sk-'+'x'.repeat(20)))
  assert(issue('token = "'+'a'.repeat(21)+'"'))
  assert(issue('C:'+'/Users/'+'test'))
  assert(!issue('{"key":""}'))
  console.log('PASS synthetic staged-data guard')
  return
 }
 if(process.argv.length!==2)throw Error()
 const files=git('diff','--cached','--no-ext-diff','--no-textconv','--no-renames','--name-only','--diff-filter=ACMRTUXB','-z','--').toString().split('\0').filter(Boolean)
 let denied=0
 for(const [i,p] of files.entries()){
  let why=pathIssue(p)
  if(!why){
   const row=git('ls-files','--stage','--full-name','-z','--',':(top,literal)'+p).toString()
   const m=/^100(?:644|755) ([0-9a-f]{40,64}) 0\t/.exec(row)
   if(!m||row.split('\0').length!==2)why='nonregular or unresolved index entry'
   else if(Number(git('cat-file','-s',m[1]))>2*1024*1024)why='oversize'
   else why=issue(git('cat-file','blob',m[1]).toString())
  }
  if(why){denied++;console.error('BLOCK staged item #'+(i+1)+': '+why)}
 }
 console.log('Staged paths checked: '+files.length+'; blocked: '+denied)
 if(denied)process.exitCode=1
}
try{main()}catch{console.error('STOP: index check incomplete. Run from repository root.');process.exitCode=2}
