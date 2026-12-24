@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
set "COMPOSE_PROJECT_NAME="
set "CAMPUS_RECORDS_VOLUME="
set "CAMPUS_EXISTING_VOLUME="
set "DB_PASSWORD="
set "APP_SECRET="
title CampusOne Step 10.2 upgrade - verified Docker volume
echo Keep your Step 9, 10 or 10.1 Docker services running. Pause data entry during the upgrade.
echo Use this launcher only for your local Mailpit installation.
powershell.exe -NoLogo -NoProfile -Command ^
  "$ErrorActionPreference='Stop';" ^
  "function Need($ok,$message){ if(!$ok){throw $message} };" ^
  "function DbId {" ^
  "$ids=@(docker compose ps --status running -q db);" ^
  "Need ($LASTEXITCODE -eq 0 -and $ids.Count -eq 1 -and $ids[0] -match '^[a-f0-9]{12,64}$') 'Expected one running db service. Start Step 9, 10 or 10.1 in Docker Desktop.';" ^
  "return $ids[0];" ^
  "};" ^
  "try {" ^
  "$dest=(Get-Location).Path;" ^
  "Need ((Test-Path -LiteralPath 'api/humraah.py') -and (Test-Path -LiteralPath 'app/Workspaces.tsx') -and (Select-String -LiteralPath 'compose.yaml' -SimpleMatch 'CAMPUS_EXISTING_VOLUME' -Quiet)) 'Extract the entire Step 10.2 ZIP first.';" ^
  "$source=(Read-Host 'Working Step 9, 10 or 10.1 folder with compose.yaml, api/community.py and .env').Trim().Trim([char]34);" ^
  "Need ($source.Length -gt 0) 'No folder selected.';" ^
  "Set-Location -LiteralPath $source;" ^
  "$source=(Get-Location).Path;" ^
  "Need ((Test-Path -LiteralPath 'compose.yaml') -and (Test-Path -LiteralPath 'api/community.py') -and (Test-Path -LiteralPath 'api/feed.py') -and !(Test-Path -LiteralPath 'api/humraah.py') -and (Test-Path -LiteralPath '.env')) 'Select your working Step 9, 10 or 10.1 folder.';" ^
  "$old=[IO.File]::ReadAllText((Join-Path $source '.env'));" ^
  "Need ($old -match '(?m)^MAIL_MODE=mailpit\s*$' -and $old -match '(?m)^DB_PASSWORD=.+' -and $old -match '(?m)^APP_SECRET=.+') 'Expected a local Step 9, 10 or 10.1 Mailpit installation with saved credentials.';" ^
  "$id=DbId;" ^
  "$raw=docker inspect --type container $id;" ^
  "Need ($LASTEXITCODE -eq 0) 'Cannot inspect the running database.';" ^
  "$db=@(($raw -join [Environment]::NewLine | ConvertFrom-Json))[0];" ^
  "$project=$db.Config.Labels.'com.docker.compose.project';" ^
  "Need ($db.State.Running -and $db.Config.Labels.'com.docker.compose.service' -eq 'db' -and $project -cmatch '^[a-z0-9][a-z0-9_-]*$') 'Cannot confirm the running Compose database project.';" ^
  "$mounts=@($db.Mounts | Where-Object {$_.Destination -eq '/var/lib/postgresql/data'});" ^
  "Need ($mounts.Count -eq 1 -and $mounts[0].Type -eq 'volume') 'Expected a named volume at /var/lib/postgresql/data. No changes made.';" ^
  "$volume=$mounts[0].Name;" ^
  "Need ($volume -cmatch '^[A-Za-z0-9][A-Za-z0-9_.-]*$') 'Invalid Docker volume name.';" ^
  "Write-Host ('Detected project = '+$project+'   Volume = '+$volume);" ^
  "docker volume inspect $volume | Out-Null;" ^
  "Need ($LASTEXITCODE -eq 0) 'Docker could not verify the mounted volume.';" ^
  "docker exec $id pg_isready -U campus -d campus;" ^
  "Need ($LASTEXITCODE -eq 0) 'PostgreSQL is not ready.';" ^
  "$n=docker exec $id psql -X -U campus -d campus -At -v ON_ERROR_STOP=1 -c 'SELECT count(*) FROM members LEFT JOIN student_profiles ON student_profiles.member_id=members.id';" ^
  "Need ($LASTEXITCODE -eq 0 -and $n -match '^[0-9]+$') 'The Step 9, 10 or 10.1 schema could not be verified.';" ^
  "Write-Host ('Step 9, 10 or 10.1 account count = '+$n);" ^
  "$nl=[Environment]::NewLine;" ^
  "$new=($old -replace '(?m)^(COMPOSE_PROJECT_NAME|CAMPUS_RECORDS_VOLUME|CAMPUS_EXISTING_VOLUME)=.*\r?\n?','').TrimEnd()+$nl+'COMPOSE_PROJECT_NAME='+$project+$nl+'CAMPUS_RECORDS_VOLUME='+$volume+$nl+'CAMPUS_EXISTING_VOLUME=true'+$nl;" ^
  "$target=Join-Path $dest '.env';" ^
  "if(Test-Path -LiteralPath $target){" ^
  "$current=[IO.File]::ReadAllText($target);" ^
  "Need ($current -ceq $old -or $current -ceq $new) 'Step 10.2 has a different .env. Keep both files. Extract Step 10.2 into a fresh folder.';" ^
  "};" ^
  "$temp='/tmp/before_step10_2_'+[guid]::NewGuid().ToString('N')+'.dump';" ^
  "$backup=Join-Path $source ([IO.Path]::GetFileName($temp));" ^
  "Write-Host 'Backing up the existing database...';" ^
  "docker exec $id pg_dump -U campus -d campus -Fc -f $temp;" ^
  "Need ($LASTEXITCODE -eq 0) 'Database backup failed. No app replacement attempted.';" ^
  "docker exec $id pg_restore -l $temp | Out-Null;" ^
  "Need ($LASTEXITCODE -eq 0) 'Backup catalog check failed.';" ^
  "$sum=docker exec $id sha256sum $temp;" ^
  "Need ($LASTEXITCODE -eq 0) 'Cannot check the backup in the db container.';" ^
  "docker cp ($id+':'+$temp) $backup;" ^
  "Need ($LASTEXITCODE -eq 0 -and (Test-Path -LiteralPath $backup)) 'Could not copy the backup into the Step 9, 10 or 10.1 folder.';" ^
  "Need ((Get-FileHash -Algorithm SHA256 -LiteralPath $backup).Hash -eq ($sum -split '\s+')[0]) 'Backup copy failed verification.';" ^
  "Write-Host ('Backup verified = '+$backup);" ^
  "docker exec $id rm -f $temp | Out-Null;" ^
  "Set-Location -LiteralPath $dest;" ^
  "$env:COMPOSE_PROJECT_NAME=$project;" ^
  "$env:CAMPUS_RECORDS_VOLUME=$volume;" ^
  "$env:CAMPUS_EXISTING_VOLUME='true';" ^
  "[IO.File]::WriteAllText($target,$new,(New-Object System.Text.UTF8Encoding($false)));" ^
  "Need ((DbId) -eq $id) 'Step 10.2 selected a different database container. Stopping.';" ^
  "$cfg=docker compose config --format json;" ^
  "Need ($LASTEXITCODE -eq 0) 'Could not read Step 10.2 Compose settings.';" ^
  "$model=$cfg -join [Environment]::NewLine | ConvertFrom-Json;" ^
  "Need ($model.name -ceq $project -and $model.volumes.records.name -ceq $volume -and $model.volumes.records.external -eq $true) 'Step 10.2 volume mapping differs. Stopping.';" ^
  "Write-Host 'Same database confirmed. Building Step 10.2...';" ^
  "docker compose build app;" ^
  "Need ($LASTEXITCODE -eq 0) 'Build failed. The running app has not been replaced.';" ^
  "Need ((DbId) -eq $id) 'The database changed during the build. Stopping.';" ^
  "docker compose run --rm --no-deps -T app python -c 'from api.main import init; init()';" ^
  "Need ($LASTEXITCODE -eq 0) 'Database login or migration failed. The previous app was not replaced.';" ^
  "docker compose -f compose.yaml -f compose.dev.yaml stop web;" ^
  "Need ($LASTEXITCODE -eq 0) 'Cannot stop the previous development UI. Check Docker Desktop.';" ^
  "docker compose up -d --no-deps --wait app;" ^
  "Need ($LASTEXITCODE -eq 0) 'The app did not become healthy. Check docker compose logs --tail 60 app.';" ^
  "Write-Host 'Ready. Sign in at http://127.0.0.1:8000';" ^
  "exit 0;" ^
  "} catch { Write-Host ('STOPPED - '+$_.Exception.Message); exit 1 }"
if errorlevel 1 goto failed
start "" http://127.0.0.1:8000
pause
exit /b 0
:failed
echo Keep both folders, the database volume and your private .env.
pause
exit /b 1
