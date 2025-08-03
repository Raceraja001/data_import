@echo off
echo 🚀 Starting ETL Data Import Tool...

REM Check if Docker is running
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker is not running. Please start Docker first.
    pause
    exit /b 1
)

echo 📦 Building and starting services...

REM Start all services
docker-compose up --build -d

echo ⏳ Waiting for services to be ready...
timeout /t 30 /nobreak >nul

echo 🔍 Checking service health...

REM Check ETL Service
curl -f http://localhost:8001/health >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ ETL Service is running at http://localhost:8001
) else (
    echo ❌ ETL Service is not responding
)

REM Check Web App
curl -f http://localhost:3000 >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Web App is running at http://localhost:3000
) else (
    echo ❌ Web App is not responding
)

echo.
echo 🎉 ETL Data Import Tool is ready!
echo.
echo 📱 Access the application:
echo    Web App: http://localhost:3000
echo    API Docs: http://localhost:8001/docs
echo    MinIO Console: http://localhost:9001 (admin/minioadmin)
echo.
echo 🛠️  Useful commands:
echo    View logs: docker-compose logs -f
echo    Stop services: docker-compose down
echo    Restart services: docker-compose restart
echo.
pause