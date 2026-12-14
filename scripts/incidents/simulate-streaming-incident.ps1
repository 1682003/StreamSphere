param(
    [ValidateSet("baseline","media-outage","recovery","latency")]
    [string]$Scenario = "baseline"
)

$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent | Split-Path -Parent)

function Get-ContainerHealth {
    param([string]$Name)
    docker inspect --format '{{.State.Health.Status}}' $Name 2>$null
}

function Test-Http {
    param([string]$Url)
    try {
        $r = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 8
        return [int]$r.StatusCode
    } catch {
        if ($_.Exception.Response) {
            return [int]$_.Exception.Response.StatusCode
        }
        return 0
    }
}

switch ($Scenario) {
    "baseline" {
        docker compose --env-file .env.docker ps
        Write-Output "Frontend: $(Test-Http 'http://127.0.0.1:3001/')"
        Write-Output "Backend: $(Test-Http 'http://127.0.0.1:4001/api/v1/health')"
        Write-Output "Media: $(Test-Http 'http://127.0.0.1:18021/health')"
        Write-Output "Proxy: $(Test-Http 'http://127.0.0.1:8080/')"
    }
    "media-outage" {
        docker compose --env-file .env.docker stop media-processing
        if ($LASTEXITCODE -ne 0) { throw "Could not simulate media service outage." }
        Start-Sleep -Seconds 3
        Write-Output "Media outage HTTP: $(Test-Http 'http://127.0.0.1:18021/health')"
        Write-Output "Backend health during media outage: $(Test-Http 'http://127.0.0.1:4001/api/v1/health')"
        Write-Output "Database and Redis were not stopped."
    }
    "recovery" {
        docker compose --env-file .env.docker start media-processing
        if ($LASTEXITCODE -ne 0) { throw "Media service restart failed." }

        $healthy = $false
        for ($i = 0; $i -lt 30; $i++) {
            Start-Sleep -Seconds 2
            if ((Get-ContainerHealth "streamsphere-media-processing-1") -eq "healthy") {
                $healthy = $true
                break
            }
        }
        if (!$healthy) { throw "Media service did not recover." }

        Write-Output "Media recovery HTTP: $(Test-Http 'http://127.0.0.1:18021/health')"
        Write-Output "Backend health after recovery: $(Test-Http 'http://127.0.0.1:4001/api/v1/health')"
    }
    "latency" {
        $urls = @(
            "http://127.0.0.1:3001/",
            "http://127.0.0.1:4001/api/v1/health",
            "http://127.0.0.1:18021/health",
            "http://127.0.0.1:8080/"
        )
        foreach ($url in $urls) {
            $watch = [System.Diagnostics.Stopwatch]::StartNew()
            $status = Test-Http $url
            $watch.Stop()
            [PSCustomObject]@{
                Endpoint = $url
                HttpStatus = $status
                ElapsedMs = $watch.ElapsedMilliseconds
            }
        }
    }
}