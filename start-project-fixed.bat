@echo off
REM Fixed startup script that bypasses PowerShell execution policy

REM Change to script directory
cd /d "%~dp0"

echo ==========================================
echo    ONE-CLICK PROJECT LAUNCHER (FIXED)
echo ==========================================
echo.

REM Step 1: Check if we need to install react-is dependency
echo [1/4] Checking dependencies...
if not exist "node_modules\react-is" (
    echo Installing missing react-is dependency...
    powershell -ExecutionPolicy Bypass -Command "npm install react-is"
    if %errorlevel% neq 0 (
        echo ERROR: Failed to install react-is!
        pause
        exit /b 1
    )
)

REM Step 2: Start development server
echo.
echo [2/4] Starting development server...
echo Bypassing PowerShell execution policy...
echo Server will run on port 3000

REM Start server in new window with execution policy bypass
start "Development Server" powershell -ExecutionPolicy Bypass -Command "npm run dev"

echo.
echo [3/4] Waiting for server to start...
TIMEOUT /T 3 /NOBREAK >NUL

REM Step 4: Open browser
echo.
echo [4/4] Opening project in browser...
start "" "http://localhost:3000"

echo.
echo ==========================================
echo    PROJECT LAUNCHED SUCCESSFULLY!
echo ==========================================
echo.
echo - Server is running on: http://localhost:3000
echo - Browser should open automatically
echo - To stop the server, close the command window
echo.
echo Press any key to exit...
pause
