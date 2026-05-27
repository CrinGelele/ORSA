# Запуск MinIO для локальной разработки (нужен Docker Desktop)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\..

Write-Host "Starting MinIO (API :9000, Console :9001)..." -ForegroundColor Cyan
docker compose -f docker-compose.minio.yml up -d

Write-Host ""
Write-Host "MinIO API:     http://localhost:9000" -ForegroundColor Green
Write-Host "MinIO Console: http://localhost:9001" -ForegroundColor Green
Write-Host "Login: minioadmin / minioadmin (or values from .env)" -ForegroundColor Yellow
Write-Host ""
Write-Host "Backend (local): set MINIO_ENDPOINT=http://127.0.0.1:9000" -ForegroundColor Gray
