# run_security_audit.ps1 - PowerShell wrapper for Windows
Write-Host "Running Node security tests..."
node .\test_security.js
if ($LASTEXITCODE -ne 0) { Write-Host "Tests failed"; exit $LASTEXITCODE }

Write-Host "Running static scan for direct API key patterns..."
Select-String -Path * -Pattern 'sk_live_[A-Za-z0-9_-]{8,}' -SimpleMatch | ForEach-Object { Write-Host "Possible key in: $($_.Path):$($_.LineNumber)" }
Select-String -Path * -Pattern 'const API_KEY\s*=' -AllMatches | ForEach-Object { Write-Host "Hardcoded API_KEY in: $($_.Path):$($_.LineNumber)" }

Write-Host "Tests and scans complete. See security_report.json for full details."