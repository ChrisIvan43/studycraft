# Simple PowerShell endpoint tester for StudyCraft
# Usage: Start PHP server (php -S localhost:8000 -t .) then run this script from project root.

$base = 'http://localhost:8000'
$cookieFile = "$PSScriptRoot/cookiejar.txt"

function Save-Cookies($response) {
    # curl-style cookie jar not created here; rely on Invoke-RestMethod session
}

Write-Host "Testing AI process (summary)..."
try {
    $body = @{ feature = 'summary'; text = 'Sample test content for StudyCraft AI.'; length = 'short'; save = $false } | ConvertTo-Json
    $res = Invoke-RestMethod -Uri "$base/backend/php/ai_process.php" -Method Post -Body $body -ContentType 'application/json' -UseBasicParsing -ErrorAction Stop
    if ($res.success -eq $true) { Write-Host "AI process: OK" } else { Write-Host "AI process: FAIL" }
} catch {
    Write-Host "AI process error:" $_.Exception.Message
}

Write-Host "Testing save_summary..."
try {
    $body = @{ feature='summary'; content='Auto test summary'; keywords=@('test'); bullets=@('one','two') } | ConvertTo-Json
    $res = Invoke-RestMethod -Uri "$base/backend/php/save_summary.php" -Method Post -Body $body -ContentType 'application/json' -UseBasicParsing -ErrorAction Stop
    if ($res.success -eq $true) { Write-Host "Save summary: OK" } else { Write-Host "Save summary: FAIL" }
} catch {
    Write-Host "Save summary error:" $_.Exception.Message
}

Write-Host "Testing upload (requires README.md present)..."
$readme = "$PSScriptRoot\README.md"
if (Test-Path $readme) {
    try {
        $form = @{ file = Get-Item $readme }
        $res = Invoke-RestMethod -Uri "$base/backend/php/upload.php" -Method Post -Form $form -UseBasicParsing -ErrorAction Stop
        if ($res.success -eq $true) { Write-Host "Upload: OK (id=$($res.upload_id))" } else { Write-Host "Upload: FAIL" }
    } catch {
        Write-Host "Upload error:" $_.Exception.Message
    }
} else {
    Write-Host "Skipping upload test — README.md not found in project root."
}

Write-Host "Done. If tests failed, ensure PHP server is running and MySQL is configured."