# PowerShell equivalent for Windows users
$ErrorActionPreference = 'Stop'
Write-Host "Running security tests..."
node ./tests/test_security.js
if ($LASTEXITCODE -ne 0) {
  Write-Host "One or more security tests failed. See security/test_results.json for details." -ForegroundColor Red
  exit $LASTEXITCODE
}
Write-Host "Security tests passed. Summary written to security/test_results.json" -ForegroundColor Green
