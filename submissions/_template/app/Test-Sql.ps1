[CmdletBinding()]
param([string]$Instance,[switch]$NoRestore)
$ErrorActionPreference = 'Stop'
$previous = $env:FMA_TEST_SQL
Push-Location -LiteralPath $PSScriptRoot
try {
    if (-not $previous) {
        $configured = (Get-Content .\appsettings.json -Raw | ConvertFrom-Json).ConnectionStrings.DefaultConnection
        $local = [regex]::Match($configured,'(?i)(?:Data Source|Server)\s*=\s*(\(localdb\)\\[a-zA-Z0-9_.-]+)').Groups[1].Value
        $targets = if ($Instance) { @($Instance) } else { @($local,'(localdb)\MSSQLLocalDB','lpc:.\SQLEXPRESS') | Where-Object { $_ } | Select-Object -Unique }
        foreach ($target in $targets) {
            if ($target -notmatch '^(?:\(localdb\)\\|(?:lpc:)?\.\\)[A-Za-z0-9_.-]+$') { throw 'Specify a local SQL instance.' }
            Write-Host "Checking $target with integrated authentication."
            if ($target.StartsWith('(localdb)',[StringComparison]::OrdinalIgnoreCase) -and (Get-Command SqlLocalDB -ErrorAction SilentlyContinue)) {
                & SqlLocalDB start ($target.Split('\')[-1]) | Out-Host
            }
            $check = & sqlcmd -E -b -l 6 -S $target -d master -Q "SET NOCOUNT ON; SELECT @@SERVERNAME, SERVERPROPERTY('ProductVersion')"
            if ($LASTEXITCODE -eq 0) {
                $check | Out-Host
                $env:FMA_TEST_SQL = "Server=$target;Integrated Security=True;Encrypt=True;TrustServerCertificate=True"
                break
            }
            Write-Warning ($check -join ' ')
        }
    }
    if (-not $env:FMA_TEST_SQL) { throw 'No accessible SQL Server instance. No test ran. Check LocalDB or provide FMA_TEST_SQL in this session.' }
    $options = @('test','Tests\FixMyArea.Tests.csproj','-c','Release','-m:1','--logger','trx;LogFileName=pilot.trx','--results-directory','Tests\TestResults')
    if ($NoRestore) { $options += '--no-restore' }
    & dotnet @options
    if ($LASTEXITCODE -ne 0) { throw 'Tests failed. See Tests\TestResults\pilot.trx.' }
    [xml]$trx = Get-Content .\Tests\TestResults\pilot.trx -Raw
    foreach($case in 'ReportThroughRepairAndReopening','Governance'){
        if(-not ($trx.TestRun.Results.UnitTestResult | Where-Object { $_.testName.EndsWith($case) -and $_.outcome -eq 'Passed' })){
            throw "No passing SQL result recorded for $case"
        }
    }
} finally {
    $env:FMA_TEST_SQL = $previous
    Pop-Location
}

