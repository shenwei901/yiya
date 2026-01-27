<#
.SYNOPSIS
One-click script to start environment, services and open project
.DESCRIPTION
This script automates the process of checking the environment, installing dependencies, starting the development server, and opening the project in a browser.
.NOTES
Version: 1.0
Author: AI Assistant
Date: 2026-01-16
#>

# Configuration
$FrontendPort = 5173
$FrontendUrl = "http://localhost:$FrontendPort"

# Clear screen
Clear-Host

# Display header
Write-Host "==========================================" -ForegroundColor Blue
Write-Host "    ONE-CLICK PROJECT LAUNCHER" -ForegroundColor Blue
Write-Host "==========================================" -ForegroundColor Blue
Write-Host ""

# Step 1: Check Node.js installation
Write-Host "[1/4] Checking Node.js installation..." -ForegroundColor Yellow
try {
    $npmVersion = npm --version
    Write-Host "[SUCCESS] npm version $npmVersion found" -ForegroundColor Green
} catch {
    Write-Host "[ERROR] Node.js or npm is not installed!" -ForegroundColor Red
    Write-Host "Please download and install Node.js from: https://nodejs.org/" -ForegroundColor Yellow
    Read-Host "Press Enter to exit..."
    exit 1
}

# Step 2: Verify project directory
Write-Host ""
Write-Host "[2/4] Verifying project directory..." -ForegroundColor Yellow
if (-not (Test-Path "./package.json")) {
    Write-Host "[ERROR] package.json not found!" -ForegroundColor Red
    Write-Host "Please run this script from the project root directory." -ForegroundColor Yellow
    Read-Host "Press Enter to exit..."
    exit 1
}
Write-Host "[SUCCESS] Project root directory verified" -ForegroundColor Green

# Step 3: Install dependencies
Write-Host ""
Write-Host "[3/4] Installing/updating dependencies..." -ForegroundColor Yellow
try {
    npm install --legacy-peer-deps
    Write-Host "[SUCCESS] Dependencies installed successfully" -ForegroundColor Green
} catch {
    Write-Host "[ERROR] Failed to install dependencies!" -ForegroundColor Red
    Write-Host "Please check network connection and try again." -ForegroundColor Yellow
    Read-Host "Press Enter to exit..."
    exit 1
}

# Step 4: Start development server
Write-Host ""
Write-Host "[4/4] Starting development server..." -ForegroundColor Yellow
Write-Host "Frontend will be available at: $FrontendUrl" -ForegroundColor Blue
Write-Host "Server will run in a new PowerShell window" -ForegroundColor Blue
Write-Host ""

# Start server in new window
try {
    # Create a new PowerShell window and start the server
    $serverCommand = "npm run dev"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $serverCommand
    
    # Wait for server to start
    Write-Host "Waiting for server to start..." -ForegroundColor Yellow
    Start-Sleep -Seconds 3
    
    # Open browser
    Write-Host "Opening project in default browser..." -ForegroundColor Yellow
    Start-Process "$FrontendUrl"
    
    # Success message
    Write-Host ""
    Write-Host "==========================================" -ForegroundColor Blue
    Write-Host "    PROJECT LAUNCHED SUCCESSFULLY!" -ForegroundColor Green
    Write-Host "==========================================" -ForegroundColor Blue
    Write-Host ""
    Write-Host "Important Information:" -ForegroundColor Yellow
    Write-Host "- Frontend server is running in a new window"
    Write-Host "- Project is now open in your default browser"
    Write-Host "- To stop the server, close the PowerShell window"
    Write-Host "- To restart, run this script again"
    Write-Host ""
    
} catch {
    Write-Host "[ERROR] Failed to start server or open browser!" -ForegroundColor Red
    Write-Host "Error details: $($_.Exception.Message)" -ForegroundColor Yellow
}

# Wait for user input
Read-Host "Press Enter to exit..."
