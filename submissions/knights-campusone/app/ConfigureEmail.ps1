$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if (Test-Path -LiteralPath '.env.smtp') { Write-Host 'Reusing existing .env.smtp.'; exit 0 }
Write-Host 'Use an authorized Gmail or Google Workspace sender. The sender can deliver codes to other providers.'
Write-Host 'Use an app password, never your regular Google password. Do not share it.'
$sender = (Read-Host 'Sender email').Trim()
if ($sender -notmatch '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+[.][A-Za-z]{2,}$') {throw 'Check sender email.'}
$secret = Read-Host 'Google app password (hidden)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
  $token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) -replace ' ',''
  if ($token -notmatch '^[a-zA-Z0-9]{16}$') {throw 'Expected a 16-character app password.'}
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  function NewCampusOneSecret {
    $bytes = New-Object byte[] 32
    $rng.GetBytes($bytes)
    return [BitConverter]::ToString($bytes).Replace('-','')
  }
  $lines = @('APP_ORIGIN=http://127.0.0.1:8010','UNIVERSITY_DOMAINS=','MAIL_MODE=smtp','SMTP_HOST=smtp.gmail.com','SMTP_PORT=587','SMTP_SECURITY=starttls',"SMTP_FROM=$sender","SMTP_USER=$sender","SMTP_PASSWORD=$token",('DB_PASSWORD='+(NewCampusOneSecret)),('APP_SECRET='+(NewCampusOneSecret)))
  $file = [IO.File]::Open((Join-Path $PSScriptRoot '.env.smtp'),[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
  try {
    $data = [Text.Encoding]::ASCII.GetBytes(($lines -join [Environment]::NewLine)+[Environment]::NewLine)
    $file.Write($data,0,$data.Length)
  } finally { $file.Dispose() }
  Write-Host 'Private .env.smtp created. It contains credentials. Keep it outside Git and shared folders.'
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
  $secret.Dispose()
  Remove-Variable token,lines,data -ErrorAction SilentlyContinue
}
