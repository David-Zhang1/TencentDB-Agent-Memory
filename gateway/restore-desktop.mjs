import {transaction,idle,userHome} from './catalog-switch.mjs'
try{idle();console.log(transaction(userHome()).restore())}catch{console.error('HOLD. Quit Desktop/CLI normally first. If still blocked do not overwrite any files.');process.exitCode=1}
