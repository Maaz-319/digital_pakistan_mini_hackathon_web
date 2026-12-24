# Set one head credential locally. Existing passwords require an explicit -Rotate.
[CmdletBinding()]
param([Parameter(Mandatory)][ValidatePattern('^D(0[1-9]|1[0-2])$')][string]$Code,[switch]$Rotate)
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
$Code=$Code.ToUpperInvariant()
$key="Bootstrap__Departments__$Code"
$old=[Environment]::GetEnvironmentVariable($key,'Process')
try {
    dotnet build FixMyArea.csproj -c Release -m:1
    if ($LASTEXITCODE -ne 0) { throw 'Build failed. Credential unchanged.' }
    $secret=Read-Host "New unique password for $Code" -AsSecureString
    if ($secret.Length -lt 10) { throw 'Use at least ten characters.' }
    [Environment]::SetEnvironmentVariable($key,[Net.NetworkCredential]::new('', $secret).Password,'Process')
    $options=@('bin\Release\net10.0-windows\FixMyArea.dll','--provision-head',$Code)
    if($Rotate){ $options+=@('--rotate-head','true') }
    & dotnet @options
    if($LASTEXITCODE -ne 0){throw 'Provisioning failed. Review the message above.'}
} finally {
    [Environment]::SetEnvironmentVariable($key,$old,'Process')
    Pop-Location
}
