$server=Start-Process -WindowStyle Hidden -PassThru -FilePath node -ArgumentList 'node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4178 --strictPort'
try { Start-Sleep 2; if($server.HasExited){throw 'Port unavailable'}; node browser.mjs http://127.0.0.1:4178/ } finally {if(!$server.HasExited){Stop-Process -Id $server.Id}}
