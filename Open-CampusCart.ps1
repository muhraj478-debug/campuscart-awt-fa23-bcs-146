param([switch]$OnlyIfReady)
$ErrorActionPreference='SilentlyContinue'
function Ready { try { $r=Invoke-RestMethod -Uri 'http://localhost:3100/api/health' -TimeoutSec 3 -ErrorAction Stop; return ($r.data.status -eq 'ok' -and $r.data.service -eq 'campuscart-api') } catch { return $false } }
if($OnlyIfReady){if(Ready){Start-Process 'http://localhost:3100';exit 0};exit 1}
for($i=0;$i -lt 180;$i++){if(Ready){Start-Process 'http://localhost:3100';exit 0};Start-Sleep -Seconds 2}
exit 1