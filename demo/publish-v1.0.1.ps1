# Publishes forrel-demo v1.0.1 to ForrelRegistry on Diana with the CLI: sign offline, then publish.
# Run from anywhere:  powershell -ExecutionPolicy Bypass -File demo\publish-v1.0.1.ps1
#
# You need:
#   - your epoch 2 signing keyfile (the one downloaded during the key rotation)
#   - contracts\.env with PRIVATE_KEY (gas payer), whose account has an open EVM window
# Nothing secret is printed or written to disk. See demo\README.md.
param(
  [string]$KeyFile = "$HOME\Downloads\forrel-demo.signing.epoch2.forrel-key.json",
  [int]$Seq = 2
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$cli = "packages\cli\bin\forrel.mjs"
$dir = "demo\releases\v1.0.1"
$artifact = "$dir\forrel-cli-v1.0.1.txt"
$notes = "$dir\release-notes.md"
$bundle = "$dir\forrel-cli-v1.0.1.txt.forrel.json"

function Confirm-ExitCode($step) {
  if ($LASTEXITCODE -ne 0) { throw "$step failed (exit code $LASTEXITCODE)." }
}

if (-not (Test-Path $KeyFile)) { throw "Signing keyfile not found: $KeyFile (pass -KeyFile <path>)." }

Write-Host "`n[1/3] Sign offline (no network: --seq is given). Enter the keyfile passphrase."
node $cli sign $artifact --project forrel-demo --version 1.0.1 --notes $notes --key $KeyFile --seq $Seq --out $bundle --force
Confirm-ExitCode "Signing"

Write-Host "`nThe signed bundle is public data: $bundle"
$answer = Read-Host "[2/3] Publish it to Diana now? This sends one transaction. Type yes"
if ($answer -ne "yes") { Write-Host "Stopped. Nothing was sent."; exit 0 }

$line = Get-Content "contracts\.env" | Where-Object { $_ -match '^\s*PRIVATE_KEY\s*=' } | Select-Object -First 1
if (-not $line) { throw "PRIVATE_KEY not found in contracts\.env." }
try {
  $env:FORREL_SUBMITTER_KEY = ($line -split '=', 2)[1].Trim().Trim('"').Trim("'")
  node $cli publish $bundle
  Confirm-ExitCode "Publishing (is the EVM window open? npm --workspace=@forrel/contracts run window -- status)"
} finally {
  Remove-Item Env:FORREL_SUBMITTER_KEY -ErrorAction SilentlyContinue
}

Write-Host "`n[3/3] Verify against the chain (expect VERIFIED, exit 0)."
node $cli verify $artifact --project forrel-demo
Confirm-ExitCode "Verification"
Write-Host "`nDone. Add the transaction hash above to the proof table in README.md."
