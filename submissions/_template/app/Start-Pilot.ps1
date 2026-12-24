# Launch only on your development machine. Credentials are passed to this process and its child.
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    $email = Read-Host 'First launch only - enter an unused admin email, or press Enter to skip'
    if ($email) {
        $password = Read-Host 'Admin password (10+ characters with uppercase, lowercase, digit and symbol)' -AsSecureString
        $env:Bootstrap__Email = $email
        $env:Bootstrap__Password = [Net.NetworkCredential]::new('', $password).Password
    }
    dotnet run --project FixMyArea.csproj --launch-profile https
} finally {
    Remove-Item Env:Bootstrap__Email,Env:Bootstrap__Password -ErrorAction SilentlyContinue
    Pop-Location
}
