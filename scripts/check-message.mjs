import fs from 'node:fs'
const message=fs.readFileSync(process.argv[2],'utf8').replace(/\r/g,'')
const subject=message.split('\n')[0]
const valid=/^(feat|fix|perf|refactor|docs|test|chore|style|revert)\([a-z0-9][a-z0-9._-]*\)!?: \S.*$/.test(subject)
const signed=/^Signed-off-by: [^\n<>]+ <[^<>\s]+@[^<>\s]+>\s*$/mi.test(message)
if(!valid||!signed){
 console.error('BLOCK: use type(scope): subject and a personal DCO Signed-off-by trailer. Review DCO before git commit -s. This does not create a cryptographic signature.')
 process.exitCode=1
}