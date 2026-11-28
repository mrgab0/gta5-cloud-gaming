<#
.SYNOPSIS
    Cloud Gaming Host Watchdog (Auto-Killer).
.DESCRIPTION
    Runs as a background daemon on the TensorDock Windows host.
    1. Monitors game process activity (e.g., GTA5.exe).
    2. Monitors active Moonlight/Sunshine streaming connections on port 47998 (UDP).
    3. If neither game nor stream is active for $IdleTimeoutSeconds:
       - Sends watchdog-kill signal to Vercel API.
       - Gracefully shuts down Windows to stop TensorDock hourly charges.
#>

[CmdletBinding()]
param(
    [string]$SessionId = $env:SESSION_ID,
    [string]$ApiBaseUrl = $env:API_BASE_URL,
    [string]$WatchdogSecret = $env:WATCHDOG_SECRET,
    [string]$TargetProcess = "GTA5",
    [int]$IdleTimeoutSeconds = 90,
    [int]$CheckIntervalSeconds = 10
)

$ErrorActionPreference = "SilentlyContinue"

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "   CLOUD GAMING HOST WATCHDOG DAEMON STARTED            " -ForegroundColor Cyan
Write-Host "   Target Process: $TargetProcess | Timeout: ${IdleTimeoutSeconds}s" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan

$consecutiveIdleCount = 0
$maxIdleChecks = [math]::Ceiling($IdleTimeoutSeconds / $CheckIntervalSeconds)

function Test-StreamActive {
    # Sunshine video stream listens/transmits on UDP port 47998
    $activeConnections = Get-NetUDPEndpoint -LocalPort 47998 -ErrorAction SilentlyContinue
    return ($null -ne $activeConnections)
}

function Test-GameRunning {
    param([string]$ProcessName)
    $proc = Get-Process -Name $ProcessName -ErrorAction SilentlyContinue
    return ($null -ne $proc)
}

function Notify-VercelKill {
    if (-not $ApiBaseUrl -or -not $SessionId) {
        Write-Warning "Missing ApiBaseUrl or SessionId. Skipping remote webhook notification."
        return
    }

    $uri = "$ApiBaseUrl/api/admin/sessions/watchdog-kill"
    $payload = @{
        sessionId = $SessionId
        reason = "IDLE_PROCESS_OR_STREAM_DISCONNECTED"
        timestamp = (Get-Date).ToString("o")
    } | ConvertTo-Json

    $headers = @{
        "Content-Type" = "application/json"
        "x-watchdog-secret" = $WatchdogSecret
    }

    try {
        Invoke-RestMethod -Uri $uri -Method Post -Body $payload -Headers $headers -TimeoutSec 10 | Out-Null
        Write-Host "[OK] Watchdog kill notified to Vercel API." -ForegroundColor Green
    } catch {
        Write-Warning "Failed to notify Vercel API: $_"
    }
}

# Main Watchdog Loop
while ($true) {
    Start-Sleep -Seconds $CheckIntervalSeconds

    $isGameRunning = Test-GameRunning -ProcessName $TargetProcess
    $isStreamActive = Test-StreamActive

    if (-not $isGameRunning -and -not $isStreamActive) {
        $consecutiveIdleCount++
        $remainingTime = ($maxIdleChecks - $consecutiveIdleCount) * $CheckIntervalSeconds
        Write-Host "[WARN] No game or active stream detected. Idle countdown: ${remainingTime}s remaining." -ForegroundColor Yellow

        if ($consecutiveIdleCount -ge $maxIdleChecks) {
            Write-Host "[!] Inactivity threshold reached. Triggering shutdown to save billing." -ForegroundColor Red
            Notify-VercelKill
            
            # Stop Windows VM immediately
            Stop-Computer -Force
            break
        }
    } else {
        if ($consecutiveIdleCount -gt 0) {
            Write-Host "[OK] Activity detected. Resetting idle counter." -ForegroundColor Green
        }
        $consecutiveIdleCount = 0
    }
}
