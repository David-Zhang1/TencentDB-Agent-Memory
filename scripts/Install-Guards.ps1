$ErrorActionPreference='Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
if((git branch --show-current) -ne 'feat/codex_desktop' -or !(Test-Path .git -PathType Container)){throw 'Run from the primary Codex Desktop repository'}
if((git config --get core.hooksPath) -or (Get-ChildItem .git/hooks -File -Force | Where-Object Name -notlike '*.sample')){throw 'Review existing hooks first'}
$location=Join-Path (Resolve-Path .git).Path 'codex-desktop-hooks-v1'
if(Test-Path $location){throw 'Review previous installation first'}
node ./scripts/check-staged.mjs --self-test
if($LASTEXITCODE){throw 'check failed'}
New-Item -ItemType Directory -Path $location |Out-Null
foreach($f in 'check-staged.mjs','check-message.mjs'){
 Copy-Item -LiteralPath (Join-Path $PSScriptRoot $f) -Destination $location
}
$utf=New-Object System.Text.UTF8Encoding($false)
foreach($hook in 'pre-commit','commit-msg'){
 $script=if($hook -eq 'pre-commit'){'check-staged.mjs'}else{'check-message.mjs'}
 $line='exec node "$(dirname "$0")/'+$script+'" "$@"'
 [IO.File]::WriteAllText((Join-Path $location $hook),"#!/bin/sh`n"+$line+"`n",$utf)
}
$test=Join-Path ([IO.Path]::GetTempPath()) ('tdam-guard-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $test |Out-Null
git init --quiet $test
if($LASTEXITCODE){throw 'fixture init failed'}
Push-Location $test
try{
 function Test-HookResult([string]$name,[int]$expected){
  $result=if($name -eq 'commit-msg'){git -c "core.hooksPath=$location" hook run commit-msg -- message.txt 2>&1}else{git -c "core.hooksPath=$location" hook run pre-commit 2>&1}
  if($LASTEXITCODE -ne $expected){throw "Unexpected hook result $name $LASTEXITCODE"}
  "$name expected exit $expected OK"
 }
 [IO.File]::WriteAllText("$test\message.txt","fix(deploy): exercise local guard`n`nSigned-off-by: Fixture <fixture@example.invalid>`n",$utf)
 Test-HookResult commit-msg 0
 [IO.File]::WriteAllText("$test\message.txt","unknown",$utf)
 Test-HookResult commit-msg 1
 [IO.File]::WriteAllText("$test\message.txt","fix(deploy): no trailer",$utf)
 Test-HookResult commit-msg 1
 [IO.File]::WriteAllText("$test\sample.md","sample",$utf)
 git add -- sample.md
 Test-HookResult pre-commit 0
 [IO.File]::WriteAllText("$test\sample.md",('sk-'+'x'*20),$utf)
 git add -- sample.md
 Test-HookResult pre-commit 1
 [IO.File]::WriteAllText("$test\sample.md","sample",$utf)
 [IO.File]::WriteAllText("$test\.env","synthetic",$utf)
 git add -- sample.md
git add -f -- .env
 Test-HookResult pre-commit 1
}finally{Pop-Location}
git config --local core.hooksPath ($location.Replace('\','/'))
if($LASTEXITCODE){throw 'configuration failed'}
git hook run pre-commit
if($LASTEXITCODE){throw 'verify staged files'}
"Local hooks active. Disable with git config --local --unset core.hooksPath"
