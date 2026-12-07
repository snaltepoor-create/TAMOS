param([Parameter(Mandatory=$true)][string]$Archive,[Parameter(Mandatory=$true)][string]$Target,[Parameter(Mandatory=$true)][string]$ExpectedHash,[int]$ProcessId=0,[switch]$TestOnly)
$ErrorActionPreference='Stop'
$installTarget=[IO.Path]::GetFullPath($Target).TrimEnd('\')
$installArchive=[IO.Path]::GetFullPath($Archive)
function Get-TamosExecutable([string]$Directory){
  foreach($taskName in @('TAMOS.exe','Sfera.exe')){if(Test-Path -LiteralPath (Join-Path $Directory $taskName) -PathType Leaf){return $taskName}}
  throw 'TAMOS installation not found'
}
$installOriginalExe=Get-TamosExecutable $installTarget
if($installTarget -eq [IO.Path]::GetPathRoot($installTarget).TrimEnd('\')){throw 'Drive root cannot be an installation'}
if((Get-FileHash -LiteralPath $installArchive -Algorithm SHA256).Hash -ne $ExpectedHash){throw 'Update checksum mismatch'}
$installParent=Split-Path -Parent $installTarget
$installStage=Join-Path $installParent ('.sfera-stage-'+[guid]::NewGuid().ToString('N'))
$installBackup=$installTarget+'.previous-'+[guid]::NewGuid().ToString('N')
foreach($installPath in @($installTarget,$installStage,$installBackup)){if(-not [IO.Path]::GetFullPath($installPath).StartsWith($installParent+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Update path escapes installation parent'}}
$installLog=Join-Path (Split-Path -Parent $installArchive) 'install.log'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$installZip=[IO.Compression.ZipFile]::OpenRead($installArchive)
try {
  $installSize=0
  foreach($installEntry in $installZip.Entries){
    $installEntryPath=[IO.Path]::GetFullPath((Join-Path $installStage $installEntry.FullName))
    if(-not $installEntryPath.StartsWith($installStage+'\',[StringComparison]::OrdinalIgnoreCase) -or $installEntry.FullName.Contains(':')){throw 'Unsafe archive path'}
    $installSize+=$installEntry.Length
    if($installSize -gt 2GB){throw 'Update too large'}
  }
} finally {$installZip.Dispose()}
[IO.Compression.ZipFile]::ExtractToDirectory($installArchive,$installStage)
$installNextExe=Get-TamosExecutable $installStage
if(-not(Test-Path -LiteralPath (Join-Path $installStage 'resources\app\package.json'))){throw 'Incomplete update'}
if($TestOnly){Write-Output ('UPDATE_VALIDATED '+$installStage);exit 0}
if($ProcessId -gt 0){$installProcess=Get-Process -Id $ProcessId -ErrorAction SilentlyContinue;if($installProcess -and -not $installProcess.WaitForExit(60000)){throw 'TAMOS did not close; update not installed'}}
$installMoved=$false
try {
  Move-Item -LiteralPath $installTarget -Destination $installBackup
  $installMoved=$true
  Move-Item -LiteralPath $installStage -Destination $installTarget
  $installStarted=Start-Process -FilePath (Join-Path $installTarget $installNextExe) -WorkingDirectory $installTarget -WindowStyle Hidden -PassThru
  if($installStarted.WaitForExit(5000) -and $installStarted.ExitCode -ne 0){throw 'Updated app failed to start'}
  ('Installed. Previous application: '+$installBackup) | Set-Content -LiteralPath $installLog
} catch {
  $installError=$_.Exception.Message
  if($installMoved -and (Test-Path -LiteralPath $installBackup)){
    if(Test-Path -LiteralPath $installTarget){Move-Item -LiteralPath $installTarget -Destination ($installTarget+'.failed-'+[guid]::NewGuid().ToString('N'))}
    Move-Item -LiteralPath $installBackup -Destination $installTarget
    Start-Process -FilePath (Join-Path $installTarget $installOriginalExe) -WorkingDirectory $installTarget -WindowStyle Hidden
  }
  ('Update failed; restored previous version: '+$installError) | Set-Content -LiteralPath $installLog
  throw $installError
}
