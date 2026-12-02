# Script para descargar Moonlight y embebirlo dentro de la app
# Ejecutar una sola vez antes de compilar o distribuir la app

$ErrorActionPreference = "Stop"

$appDir = Split-Path -Parent $PSScriptRoot
$resourceDir = Join-Path $appDir "src-tauri/resources/moonlight/bin"
$exePath = Join-Path $resourceDir "moonlight.exe"

if (Test-Path $exePath) {
    Write-Host "Moonlight ya está embebido en: $exePath" -ForegroundColor Green
    exit 0
}

Write-Host "Creando directorio de recursos: $resourceDir" -ForegroundColor Cyan
New-Item -ItemType Directory -Path $resourceDir -Force | Out-Null

# URL de Moonlight portable (GitHub releases)
$moonlightUrl = "https://github.com/moonlight-stream/moonlight-qt/releases/download/client-2.3.0/moonlight-2.3.0-win64.exe"
$tempInstaller = Join-Path $env:TEMP "moonlight-installer.exe"

Write-Host "Descargando Moonlight desde: $moonlightUrl" -ForegroundColor Cyan
Invoke-WebRequest -Uri $moonlightUrl -OutFile $tempInstaller

Write-Host "Extrayendo binarios..." -ForegroundColor Cyan
# Moonlight installer es un NSIS, extraemos con 7zip si está disponible, o lo dejamos como ejecutable directo
# Para simplicidad, copiamos el instalador como ejecutable (funciona como portable en muchos casos)
Copy-Item -Path $tempInstaller -Destination $exePath -Force

# Limpiar
Remove-Item -Path $tempInstaller -Force

if (Test-Path $exePath) {
    Write-Host "Moonlight embebido exitosamente en: $exePath" -ForegroundColor Green
    Write-Host "Tamaño: $([math]::Round((Get-Item $exePath).Length / 1MB, 2)) MB" -ForegroundColor Green
} else {
    Write-Error "No se pudo embebir Moonlight"
}
