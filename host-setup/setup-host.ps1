<#
.SYNOPSIS
    Bootstrap script for TensorDock Windows Server / Windows 10/11 GPU instances.
    Prepares a clean machine for low-latency Cloud Gaming with Sunshine + Moonlight.

.DESCRIPTION
    1. Sets High Performance power plan and disables sleep/screen timeouts.
    2. Configures Windows Firewall for Sunshine streaming ports.
    3. Downloads and installs ViGEmBus (Virtual Gamepad Emulation).
    4. Downloads and configures Sunshine streaming server.
    5. Copies optimized low-latency configurations (sunshine.conf and apps.json).
    6. Configures Sunshine as a Windows Service for auto-start.

.NOTES
    Must be executed with Administrator privileges.
#>

[CmdletBinding()]
param(
    [string]$SunshineVersion = "0.23.1",
    [string]$ViGEmVersion = "1.22.0"
)

$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

function Write-Step {
    param([string]$Message)
    Write-Host "`n[+] $Message" -ForegroundColor Cyan
}

function Write-Success {
    param([string]$Message)
    Write-Host "[OK] $Message" -ForegroundColor Green
}

# 1. Administrator check
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Error "This script must be run as Administrator."
    exit 1
}

$TempDir = "$env:TEMP\cloud_gaming_setup"
if (-not (Test-Path $TempDir)) {
    New-Item -ItemType Directory -Path $TempDir -Force | Out-Null
}

# 2. Power Plan Optimization
Write-Step "Configuring Windows Power Plan to High Performance..."
try {
    # High performance GUID
    powercfg -setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c
    powercfg -x -monitor-timeout-ac 0
    powercfg -x -standby-timeout-ac 0
    powercfg -x -hibernate-timeout-ac 0
    Write-Success "Power management optimized."
} catch {
    Write-Warning "Failed to set power plan: $_"
}

# 2.1 Apply Low-Latency Windows & Network Kernel Tweaks
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$OptScript = "$ScriptDir\optimize-windows.ps1"
if (Test-Path $OptScript) {
    & $OptScript
}

# 2.2 Install Virtual Display Driver (Headless GPU monitor adapter)
$VddScript = "$ScriptDir\install-virtual-display.ps1"
if (Test-Path $VddScript) {
    & $VddScript
}

# 3. Windows Firewall Configuration
Write-Step "Opening Windows Firewall ports for Sunshine / Moonlight..."
$FirewallRules = @(
    @{ Name = "Sunshine-TCP"; Protocol = "TCP"; Ports = "47984,47989,47990,48010" },
    @{ Name = "Sunshine-UDP"; Protocol = "UDP"; Ports = "47998,47999,48000,48002,48010" }
)

foreach ($rule in $FirewallRules) {
    $existing = Get-NetFirewallRule -DisplayName $rule.Name -ErrorAction SilentlyContinue
    if (-not $existing) {
        New-NetFirewallRule -DisplayName $rule.Name `
                            -Direction Inbound `
                            -Protocol $rule.Protocol `
                            -LocalPort ($rule.Ports -split ',') `
                            -Action Allow `
                            -Profile Any | Out-Null
        Write-Success "Added firewall rule $($rule.Name)"
    } else {
        Write-Host "Firewall rule $($rule.Name) already exists." -ForegroundColor Gray
    }
}

# 4. ViGEmBus Driver Installation (Gamepad passthrough)
Write-Step "Downloading and installing ViGEmBus driver (Virtual Gamepad)..."
$ViGEmInstaller = "$TempDir\ViGEmBusSetup_x64.msi"
$ViGEmUrl = "https://github.com/nefarius/ViGEmBus/releases/download/v$ViGEmVersion/ViGEmBusSetup_x64.msi"

if (-not (Test-Path $ViGEmInstaller)) {
    Write-Host "Downloading ViGEmBus from $ViGEmUrl..."
    Invoke-WebRequest -Uri $ViGEmUrl -OutFile $ViGEmInstaller -UseBasicParsing
}

Write-Host "Installing ViGEmBus silently..."
Start-Process msiexec.exe -ArgumentList "/i `"$ViGEmInstaller`" /qn /norestart" -Wait
Write-Success "ViGEmBus installed."

# 5. Sunshine Installation
Write-Step "Downloading and installing Sunshine v$SunshineVersion..."
$SunshineInstaller = "$TempDir\sunshine-windows-installer.exe"
$SunshineUrl = "https://github.com/LizardByte/Sunshine/releases/download/v$SunshineVersion/sunshine-windows-installer.exe"

if (-not (Test-Path $SunshineInstaller)) {
    Write-Host "Downloading Sunshine from $SunshineUrl..."
    Invoke-WebRequest -Uri $SunshineUrl -OutFile $SunshineInstaller -UseBasicParsing
}

Write-Host "Installing Sunshine silently..."
Start-Process $SunshineInstaller -ArgumentList "/S" -Wait
Write-Success "Sunshine installed."

# 6. Apply Custom Configurations
Write-Step "Deploying optimized configuration files..."
$SunshineInstallDir = "$env:ProgramFiles\Sunshine"
$SunshineConfigDir = "$SunshineInstallDir\config"

if (-not (Test-Path $SunshineConfigDir)) {
    New-Item -ItemType Directory -Path $SunshineConfigDir -Force | Out-Null
}

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$SourceConf = "$ScriptDir\config\sunshine.conf"
$SourceApps = "$ScriptDir\config\apps.json"

if (Test-Path $SourceConf) {
    Copy-Item -Path $SourceConf -Destination "$SunshineConfigDir\sunshine.conf" -Force
    Write-Success "Copied sunshine.conf to $SunshineConfigDir"
} else {
    Write-Warning "Source sunshine.conf not found at $SourceConf"
}

if (Test-Path $SourceApps) {
    Copy-Item -Path $SourceApps -Destination "$SunshineConfigDir\apps.json" -Force
    Write-Success "Copied apps.json to $SunshineConfigDir"
} else {
    Write-Warning "Source apps.json not found at $SourceApps"
}

# 7. Start Sunshine Service
Write-Step "Starting Sunshine service..."
$ServiceName = "SunshineService"
$service = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue

if ($service) {
    Set-Service -Name $ServiceName -StartupType Automatic
    Restart-Service -Name $ServiceName -Force
    Write-Success "Sunshine service restarted and set to Automatic."
} else {
    # If not registered as service, start executable directly
    $SunshineExe = "$SunshineInstallDir\sunshine.exe"
    if (Test-Path $SunshineExe) {
        Start-Process $SunshineExe -ArgumentList "--service"
        Write-Success "Sunshine launched in background."
    }
}

Write-Host "`n========================================================" -ForegroundColor Yellow
Write-Host "   TENSORDOCK HOST SETUP COMPLETED SUCCESSFULLY!        " -ForegroundColor Yellow
Write-Host "========================================================" -ForegroundColor Yellow
Write-Host "1. Sunshine Web Panel: https://localhost:47990" -ForegroundColor Cyan
Write-Host "2. From client PC: Open Moonlight and pair via IP/PIN." -ForegroundColor Cyan
Write-Host "3. Next: Install Steam and GTA V to start playing." -ForegroundColor Cyan
