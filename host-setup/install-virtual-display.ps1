<#
.SYNOPSIS
    Downloads and installs the Virtual Display Driver (IddSampleDriver).
.DESCRIPTION
    Cloud GPUs without an active monitor refuse to render games at high resolutions/FPS.
    This installs a virtual monitor adapter enabling 1080p/1440p @ 60/120Hz for Sunshine.
#>

[CmdletBinding()]
param(
    [string]$DriverVersion = "v0.0.1.4"
)

$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

Write-Host "[+] Setting up Virtual Display Adapter (IddSampleDriver)..." -ForegroundColor Cyan

$TargetDir = "$env:ProgramFiles\VirtualDisplayDriver"
if (-not (Test-Path $TargetDir)) {
    New-Item -ItemType Directory -Path $TargetDir -Force | Out-Null
}

$ZipUrl = "https://github.com/itsmikethetech/Virtual-Display-Driver/releases/download/$DriverVersion/Virtual-Display-Driver.zip"
$ZipFile = "$env:TEMP\Virtual-Display-Driver.zip"

try {
    if (-not (Test-Path $ZipFile)) {
        Write-Host "Downloading Virtual Display Driver from $ZipUrl..."
        Invoke-WebRequest -Uri $ZipUrl -OutFile $ZipFile -UseBasicParsing
    }

    Expand-Archive -Path $ZipFile -DestinationPath $TargetDir -Force
    Write-Host "[OK] Virtual Display files extracted to $TargetDir." -ForegroundColor Green

    # Install certificate and driver if neccessary
    $InstallCmd = "$TargetDir\Virtual-Display-Driver\install.bat"
    if (Test-Path $InstallCmd) {
        Write-Host "Running driver installation..."
        Start-Process -FilePath "cmd.exe" -ArgumentList "/c `"$InstallCmd`"" -Wait -NoNewWindow
    }
    Write-Host "[OK] Virtual Display Driver configured." -ForegroundColor Green
} catch {
    Write-Warning "Automated Virtual Display download failed: $_. If running headless, ensure virtual resolution is active."
}
