# Makes Sahi Daam start, minimised, when you sign in to Windows. Run with -Remove to undo it.
param([switch]$Remove)
$link = Join-Path ([Environment]::GetFolderPath('Startup')) 'Sahi Daam.lnk'
if ($Remove) {
  if (Test-Path -LiteralPath $link) { Remove-Item -LiteralPath $link -Confirm:$false }
  Write-Output 'Sahi Daam no longer starts with Windows.'
  exit 0
}
$root = Split-Path -Parent $PSScriptRoot
$s = (New-Object -ComObject WScript.Shell).CreateShortcut($link)
$s.TargetPath = Join-Path $root 'Start Sahi Daam.cmd'
$s.Arguments = '--no-browser'
$s.WorkingDirectory = $root
$s.WindowStyle = 7
$s.Description = 'Starts the Sahi Daam website on this computer'
$s.Save()
Write-Output "Created: $link"
