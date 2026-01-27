@echo off

REM ===================================================================
REM LAUNCH-PROJECT.BAT
REM One-click script to start environment, services and open project
REM ===================================================================

SETLOCAL

REM Configuration
SET FRONTEND_PORT=5173
SET FRONTEND_URL=http://localhost:%FRONTEND_PORT%

REM Color definitions
SET RESET=[0m
SET GREEN=[32m
SET YELLOW=[33m
SET RED=[31m
SET BLUE=[34m

REM Function to print colored text
:PrintColor
    SET "COLOR=%~1"
    SET "TEXT=%~2"
    IF "%COLOR%"=="GREEN" ECHO %GREEN%%TEXT%%RESET%
    IF "%COLOR%"=="YELLOW" ECHO %YELLOW%%TEXT%%RESET%
    IF "%COLOR%"=="RED" ECHO %RED%%TEXT%%RESET%
    IF "%COLOR%"=="BLUE" ECHO %BLUE%%TEXT%%RESET%
    EXIT /B

REM Function to wait for a key press
:WaitKey
    ECHO.
    ECHO Press any key to continue...
    PAUSE >NUL
    EXIT /B

REM Clear screen and show header
CLS
CALL :PrintColor BLUE "=========================================="
CALL :PrintColor BLUE "    ONE-CLICK PROJECT LAUNCHER"
CALL :PrintColor BLUE "=========================================="
ECHO.

REM Check if Node.js is installed
CALL :PrintColor YELLOW "[1/4] Checking Node.js installation..."
node --version >NUL 2>&1
IF %ERRORLEVEL% NEQ 0 (
    CALL :PrintColor RED "[ERROR] Node.js is not installed!"
    CALL :PrintColor YELLOW "Please download and install Node.js from: https://nodejs.org/"
    CALL :WaitKey
    EXIT /B 1
)

npm --version >NUL 2>&1
IF %ERRORLEVEL% NEQ 0 (
    CALL :PrintColor RED "[ERROR] npm is not available!"
    CALL :PrintColor YELLOW "Please ensure Node.js is properly installed."
    CALL :WaitKey
    EXIT /B 1
)

FOR /F "tokens=*" %%i IN ('npm --version') DO SET NPM_VERSION=%%i
CALL :PrintColor GREEN "[SUCCESS] npm version %NPM_VERSION% found"

REM Check if we're in the project root directory
CALL :PrintColor YELLOW "[2/4] Verifying project directory..."
IF NOT EXIST "package.json" (
    CALL :PrintColor RED "[ERROR] package.json not found!"
    CALL :PrintColor YELLOW "Please run this script from the project root directory."
    CALL :WaitKey
    EXIT /B 1
)

CALL :PrintColor GREEN "[SUCCESS] Project root directory verified"

REM Install or update dependencies
CALL :PrintColor YELLOW "[3/4] Installing/updating dependencies..."
CALL npm install --legacy-peer-deps
IF %ERRORLEVEL% NEQ 0 (
    CALL :PrintColor RED "[ERROR] Failed to install dependencies!"
    CALL :PrintColor YELLOW "Please check network connection and try again."
    CALL :WaitKey
    EXIT /B 1
)

CALL :PrintColor GREEN "[SUCCESS] Dependencies installed successfully"

REM Start development server in a new window
CALL :PrintColor YELLOW "[4/4] Starting development server..."
CALL :PrintColor BLUE "Frontend will be available at: %FRONTEND_URL%"
CALL :PrintColor BLUE "Server will run in a new command window"
ECHO.

REM Start the server in a new window
START "Frontend Development Server" cmd /k "npm run dev"

REM Wait a few seconds for the server to start
ECHO Waiting for server to start...
TIMEOUT /T 3 /NOBREAK >NUL

REM Try to open the browser
CALL :PrintColor YELLOW "Opening project in default browser..."
START "" "%FRONTEND_URL%"

REM Show completion message
ECHO.
CALL :PrintColor BLUE "=========================================="
CALL :PrintColor GREEN "    PROJECT LAUNCHED SUCCESSFULLY!"
CALL :PrintColor BLUE "=========================================="
ECHO.
CALL :PrintColor YELLOW "Important Information:"
ECHO - Frontend server is running in a new window
ECHO - Project is now open in your default browser
ECHO - To stop the server, close the command window
ECHO - To restart, run this script again
ECHO.

REM Wait for user to acknowledge
CALL :WaitKey

EXIT /B 0