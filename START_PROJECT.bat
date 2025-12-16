@echo off
setlocal enabledelayedexpansion

echo.
echo ========================================
echo   Ethical Gemini - Project Startup
echo ========================================
echo.

REM Check if OpenVoice backend is running
echo Checking OpenVoice backend...
powershell -Command "try { $response = Invoke-WebRequest -Uri 'http://localhost:7000/health' -UseBasicParsing -TimeoutSec 2; Write-Host 'OpenVoice backend is running on http://localhost:7000' -ForegroundColor Green } catch { Write-Host 'OpenVoice backend is NOT running' -ForegroundColor Red; Write-Host 'To start it, run in a new terminal:' -ForegroundColor Yellow; Write-Host 'cd backend\OpenVoice && python -m openvoice.server' -ForegroundColor Blue }"

echo.

REM Check environment variables
echo Checking environment variables...
if exist "frontend\.env.local" (
    echo .env.local file exists
    
    findstr /M "OPENVOICE_URL" frontend\.env.local >nul
    if !errorlevel! equ 0 (
        echo   [OK] OPENVOICE_URL configured
    ) else (
        echo   [MISSING] OPENVOICE_URL
    )
    
    findstr /M "GOOGLE_GENERATIVE_AI_API_KEY" frontend\.env.local >nul
    if !errorlevel! equ 0 (
        echo   [OK] GOOGLE_GENERATIVE_AI_API_KEY configured
    ) else (
        echo   [MISSING] GOOGLE_GENERATIVE_AI_API_KEY
    )
    
    findstr /M "NEXT_PUBLIC_SUPABASE_URL" frontend\.env.local >nul
    if !errorlevel! equ 0 (
        echo   [OK] NEXT_PUBLIC_SUPABASE_URL configured
    ) else (
        echo   [MISSING] NEXT_PUBLIC_SUPABASE_URL
    )
) else (
    echo .env.local file not found
    echo Please create frontend\.env.local with required variables
)

echo.
echo Starting frontend development server...
cd frontend
call npm run dev

