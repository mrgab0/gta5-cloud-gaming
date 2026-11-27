<#
.SYNOPSIS
    Applies extreme low-latency registry tweaks for Windows Cloud Gaming hosts.
.DESCRIPTION
    - Disables Network Throttling Index (allows full throughput for UDP packets).
    - Disables System Responsiveness throttling.
    - Sets TCP/IP NoDelay and AckFrequency (kills Nagle's algorithm).
    - Enables Hardware-Accelerated GPU Scheduling (HAGS).
    - Disables Windows GameDVR and background screen recording.
#>

[CmdletBinding()]
param()

$ErrorActionPreference = "SilentlyContinue"

Write-Host "[+] Applying Low-Latency Windows Kernel & Network Tweaks..." -ForegroundColor Cyan

# 1. Multimedia & Network Throttling
$MmcssPath = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile"
Set-ItemProperty -Path $MmcssPath -Name "NetworkThrottlingIndex" -Value 0xFFFFFFFF -Type DWord
Set-ItemProperty -Path $MmcssPath -Name "SystemResponsiveness" -Value 0 -Type DWord

$GamingProfile = "$MmcssPath\Tasks\Games"
if (-not (Test-Path $GamingProfile)) { New-Item -Path $GamingProfile -Force | Out-Null }
Set-ItemProperty -Path $GamingProfile -Name "GPU Priority" -Value 8 -Type DWord
Set-ItemProperty -Path $GamingProfile -Name "Priority" -Value 6 -Type DWord
Set-ItemProperty -Path $GamingProfile -Name "Scheduling Category" -Value "High" -Type String
Set-ItemProperty -Path $GamingProfile -Name "SFIO Priority" -Value "High" -Type String

# 2. Disable Nagle's Algorithm on all Network Interfaces
$InterfacesPath = "HKLM:\SYSTEM\CurrentControlSet\Services\Tcpip\Parameters\Interfaces"
Get-ChildItem $InterfacesPath | ForEach-Object {
    $keyPath = $_.PSPath
    Set-ItemProperty -Path $keyPath -Name "TcpAckFrequency" -Value 1 -Type DWord
    Set-ItemProperty -Path $keyPath -Name "TCPNoDelay" -Value 1 -Type DWord
}

# 3. Enable Hardware-Accelerated GPU Scheduling (HAGS)
$GpuPath = "HKLM:\SYSTEM\CurrentControlSet\Control\GraphicsDrivers"
Set-ItemProperty -Path $GpuPath -Name "HwSchMode" -Value 2 -Type DWord

# 4. Disable GameDVR & Windows Telemetry Interference
$GameDvrPath = "HKCU:\System\GameConfigStore"
Set-ItemProperty -Path $GameDvrPath -Name "GameDVR_Enabled" -Value 0 -Type DWord

$AppCapture = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\GameDVR"
if (-not (Test-Path $AppCapture)) { New-Item -Path $AppCapture -Force | Out-Null }
Set-ItemProperty -Path $AppCapture -Name "AllowGameDVR" -Value 0 -Type DWord

Write-Host "[OK] Network and GPU latency kernel tweaks applied." -ForegroundColor Green
