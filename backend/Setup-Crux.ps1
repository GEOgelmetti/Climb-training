$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$env:WRANGLER_SEND_METRICS = 'false'
$env:WRANGLER_HIDE_BANNER = 'true'
$node = Get-Command node.exe -ErrorAction SilentlyContinue
$wrangler = Join-Path $env:TEMP 'crux-worker-tools\node_modules\wrangler\bin\wrangler.js'
if (!$node) {
    $runtime=Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
    if (Test-Path -LiteralPath $runtime) { $node=Get-Command $runtime }
}
function Invoke-CruxDeployTool {
    if ($node -and (Test-Path -LiteralPath $wrangler)) { & $node.Source $wrangler @args }
    elseif (Get-Command npx.cmd -ErrorAction SilentlyContinue) { & npx.cmd --yes wrangler@4.174.0 @args }
    else { throw 'Install Node.js LTS from https://nodejs.org and run setup again.' }
    if ($LASTEXITCODE -ne 0) { throw 'Cloudflare could not complete this step. Read its message above.' }
}
Write-Host 'Sign in to your own Cloudflare account. No watch passwords are needed here.'
Invoke-CruxDeployTool login --scopes account:read user:read workers_scripts:write
Invoke-CruxDeployTool deploy --config wrangler.jsonc
Write-Host 'Copy the HTTPS workers.dev address printed above.'
$bytes=New-Object byte[] 32
$rng=[Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$rng.Dispose()
$code=([BitConverter]::ToString($bytes)).Replace('-','')
if ($node -and (Test-Path -LiteralPath $wrangler)) {
    $code | & $node.Source $wrangler secret put CRUX_KEY --config wrangler.jsonc
} else {
    $code | & npx.cmd --yes wrangler@4.174.0 secret put CRUX_KEY --config wrangler.jsonc
}
if ($LASTEXITCODE -ne 0) { throw 'The pairing key was not saved. Retry setup.' }
Write-Host 'Your private pairing key is shown once. Save it in your password manager.'
Write-Host $code
Write-Host 'Open Crux > Logbook > Automatic sync and enter the Worker URL and key.'
Write-Host 'Running this setup again changes the key and requires re-pairing.'
