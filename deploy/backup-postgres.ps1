param([string]$BackupDirectory = ".\backups")
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)
New-Item -ItemType Directory -Force -Path $BackupDirectory | Out-Null

$user = (& docker compose --env-file .env.docker exec -T postgres printenv POSTGRES_USER).Trim()
$db = (& docker compose --env-file .env.docker exec -T postgres printenv POSTGRES_DB).Trim()
if ($LASTEXITCODE -ne 0 -or !$user -or !$db) { throw "Could not resolve database configuration." }

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$file = Join-Path $BackupDirectory "streamsphere-$stamp.sql"
$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = "docker"
$psi.Arguments = "compose --env-file .env.docker exec -T postgres pg_dump -U $user -d $db --no-owner --no-acl"
$psi.UseShellExecute = $false
$psi.RedirectStandardOutput = $true
$psi.RedirectStandardError = $true
$p = New-Object System.Diagnostics.Process
$p.StartInfo = $psi
[void]$p.Start()
$stream = [System.IO.File]::Create([System.IO.Path]::GetFullPath($file))
try { $p.StandardOutput.BaseStream.CopyTo($stream) } finally { $stream.Dispose() }
$errorText = $p.StandardError.ReadToEnd()
$p.WaitForExit()
if ($p.ExitCode -ne 0 -or !(Test-Path $file) -or (Get-Item $file).Length -eq 0) {
    Remove-Item $file -Force -ErrorAction SilentlyContinue
    throw "Backup failed: $errorText"
}
Write-Output "PostgreSQL backup created: $file"