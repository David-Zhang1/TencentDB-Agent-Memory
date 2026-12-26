$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$version=(Get-Content VERSION.txt -First 1).Trim()
if($version -notmatch '^\d+\.\d+\.\d+(-rc\.\d+)?$'){throw 'version'}
$name='TencentDB-Agent-Memory-Codex-Desktop'
$out=Join-Path $PSScriptRoot ('dist\'+$version+'-'+(Get-Date -Format yyyyMMdd-HHmmss))
if(Test-Path $out){throw 'output exists'}
$release=Join-Path $out $name
$files=@{
 '.'='Check.cmd Daily.cmd Setup.cmd Restore-Desktop.cmd Stop.cmd VERSION.txt LICENSE README-WINDOWS.md launcher.mjs data-paths.mjs'
 'desktop'='bridge.mjs Check.cmd compose.yaml.in Configure-Models.cmd core.yaml.in empty.env Initialize.cmd initialize.mjs Install.cmd instance.mjs models.example.json proxy.yaml.in stack.mjs standard.yaml.in Start.cmd Stop.cmd'
 'gateway'='catalog-switch.mjs Check-Gateway.cmd Configure-Gateway.cmd Install-Gateway.cmd local.cnf network.mjs provider.toml.example README.md remote-settings.toml Restore-Desktop.cmd restore-desktop.mjs settings.example.json setup.mjs Start-Gateway.cmd Stop-Gateway.cmd work-aux.mjs work-identity.mjs work-policy.mjs work-responses.mjs work.mjs'
}
Add-Type -AssemblyName System.IO.Compression.FileSystem
function Write-ProductArchive([string]$kind){
 $zip=Join-Path $out "$name-$version-$kind.zip"
 [IO.Compression.ZipFile]::CreateFromDirectory($release,$zip,[IO.Compression.CompressionLevel]::Optimal,$true)
 $archive=[IO.Compression.ZipFile]::OpenRead($zip)
 try{
  if($archive.Entries.Count -ne @(Get-ChildItem $release -Recurse -File -Force).Count){throw 'count'}
  "$kind files $($archive.Entries.Count)"
 }finally{$archive.Dispose()}
 $h=(Get-FileHash -Algorithm SHA256 $zip).Hash
 Set-Content -LiteralPath "$zip.sha256" -Value "$h  $(Split-Path -Leaf $zip)" -Encoding ascii
 "$kind $h"
}
function Copy-ProductInput([string]$rel){
 if($rel -match '(^[\\/]|:|(^|[\\/])\.\.([\\/]|$))'){throw 'invalid path'}
 $file=Get-Item -LiteralPath (Join-Path $PSScriptRoot $rel) -Force
 if($file.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'link'}
 $dest=Join-Path $release $rel
 [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($dest))
 [IO.File]::Copy($file.FullName,$dest,$false)
}
foreach($k in $files.Keys){
 foreach($f in $files[$k].Split(' ')){
  $rel=Join-Path $k $f
  if($f.EndsWith('.mjs')){node --check $rel;if($LASTEXITCODE){throw 'syntax'}}
  Copy-ProductInput $rel
 }
}
Write-ProductArchive 'runtime'
foreach($rel in @('Build-Release.ps1','README-CODEX-DESKTOP.md','.gitattributes','desktop/.gitignore','gateway/.gitignore','gateway/test-work.mjs','test-data-paths.mjs','AGENTS.md','scripts/check-staged.mjs','scripts/check-message.mjs','scripts/Install-Guards.ps1','upstream.sha256')){Copy-ProductInput $rel}
foreach($line in Get-Content upstream.sha256 -Encoding utf8){
 if($line -notmatch '^([A-F0-9]{64})  (.+)$'){throw 'manifest'}
 $rel=$Matches[2]
 $hash=$Matches[1]
 if($rel -eq '.gitignore'){
  $bytes=[IO.File]::ReadAllBytes((Join-Path $PSScriptRoot $rel))
  $split=[Text.Encoding]::UTF8.GetString($bytes).Split([string[]]@("`n# Codex Desktop local files`n"),[StringSplitOptions]::None)
  $sha=[Security.Cryptography.SHA256]::Create()
  try{$prefix=[BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($split[0]))).Replace('-','')}finally{$sha.Dispose()}
  if($split.Length -ne 2 -or $prefix -ne $hash){throw 'Review upstream ignore rules'}
  Copy-ProductInput $rel
  continue
 }
 if($rel -eq 'LICENSE'){
  if((Get-FileHash (Join-Path $release $rel)).Hash -ne $hash){throw 'License mismatch'}
  continue
 }
 Copy-ProductInput $rel
 if((Get-FileHash -LiteralPath (Join-Path $release $rel)).Hash -ne $hash){throw "Source changed. Review baseline before release: $rel"}
}
Write-ProductArchive 'full'
$out
