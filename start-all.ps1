# E-Commerce Data Hub - One-Click Start Script
# Version: 1.0
# Usage: powershell -ExecutionPolicy Bypass -File start-all.ps1

# Logging function
function Write-Log {
    param (
        [string]$Message,
        [string]$Type = "Info"
    )
    
    $Timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $Color = switch ($Type) {
        "Error" { "Red" }
        "Success" { "Green" }
        "Warning" { "Yellow" }
        default { "Cyan" }
    }
    
    Write-Host "[$Timestamp] [$Type] $Message" -ForegroundColor $Color
}

# Check if command exists
function Test-Command {
    param ([string]$Command)
    return (Get-Command $Command -ErrorAction SilentlyContinue) -ne $null
}

# Main execution
Write-Log "=== E-Commerce Data Hub - One-Click Start ==="

# Check Node.js installation
Write-Log "Checking Node.js installation..."
if (Test-Command "node") {
    $NodeVersion = node --version
    Write-Log "✓ Node.js installed: $NodeVersion" "Success"
} else {
    Write-Log "✗ Node.js is not installed" "Error"
    Write-Log "Please manually install Node.js from: https://nodejs.org/en/download/" "Warning"
    Write-Log "Recommended version: Node.js 20 LTS" "Warning"
    Write-Log "After installation, please run this script again." "Warning"
    exit 1
}

# Check npm installation
Write-Log "Checking npm installation..."
if (Test-Command "npm") {
    $NpmVersion = npm --version
    Write-Log "✓ npm installed: $NpmVersion" "Success"
} else {
    Write-Log "✗ npm is not installed" "Error"
    Write-Log "npm should be installed with Node.js. Please reinstall Node.js." "Warning"
    exit 1
}

# Check if dependencies are installed
Write-Log "Checking project dependencies..."
if (-Not (Test-Path -Path "node_modules" -PathType Container)) {
    Write-Log "Project dependencies not found, installing..."
    Write-Log "This may take a few minutes, please wait..."
    
    try {
        npm install
        
        if ($LASTEXITCODE -eq 0) {
            Write-Log "✓ Project dependencies installed successfully" "Success"
        } else {
            Write-Log "✗ Failed to install dependencies" "Error"
            Write-Log "Please check your network connection and try again." "Warning"
            exit 1
        }
    } catch {
        Write-Log "✗ Error installing dependencies: $($_.Exception.Message)" "Error"
        exit 1
    }
} else {
    Write-Log "✓ Project dependencies already installed" "Success"
}

# Start backend server (if exists)
Write-Log "Checking for backend server..."
$BackendExists = $false

# Check if backend server files exist
if (Test-Path -Path "server.js" -PathType Leaf) {
    $BackendExists = $true
    Write-Log "✓ Found backend server file (server.js)" "Success"
} elseif (Test-Path -Path "backend/server.js" -PathType Leaf) {
    $BackendExists = $true
    Write-Log "✓ Found backend server file (backend/server.js)" "Success"
} elseif (Test-Path -Path "src/server.js" -PathType Leaf) {
    $BackendExists = $true
    Write-Log "✓ Found backend server file (src/server.js)" "Success"
}

# Check if backend script exists in package.json
$PackageJson = Get-Content -Path "package.json" -Raw | ConvertFrom-Json
if ($PackageJson.scripts -and $PackageJson.scripts.backend) {
    $BackendExists = $true
    Write-Log "✓ Found backend script in package.json" "Success"
}

if ($BackendExists) {
    Write-Log "Starting backend server..."
    Write-Log "Backend server will run at http://localhost:3002/"
    Write-Log "Press Ctrl+C in the server window to stop the server."
    
    # Start backend server
    if ($PackageJson.scripts -and $PackageJson.scripts.backend) {
        Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", "Write-Host '=== E-Commerce Data Hub Backend Server ===' -ForegroundColor Magenta; npm run backend" -WorkingDirectory $PWD
    } elseif (Test-Path -Path "server.js" -PathType Leaf) {
        Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", "Write-Host '=== E-Commerce Data Hub Backend Server ===' -ForegroundColor Magenta; node server.js" -WorkingDirectory $PWD
    } elseif (Test-Path -Path "backend/server.js" -PathType Leaf) {
        Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", "Write-Host '=== E-Commerce Data Hub Backend Server ===' -ForegroundColor Magenta; cd backend; node server.js" -WorkingDirectory $PWD
    } elseif (Test-Path -Path "src/server.js" -PathType Leaf) {
        Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", "Write-Host '=== E-Commerce Data Hub Backend Server ===' -ForegroundColor Magenta; cd src; node server.js" -WorkingDirectory $PWD
    }
    
    Write-Log "✓ Backend server started successfully" "Success"
    
    # Wait a few seconds for backend server to start
    Write-Log "Waiting for backend server to initialize..."
    Start-Sleep -Seconds 3
} else {
    Write-Log "⚠️  No backend server found" "Warning"
    Write-Log "Frontend will use localStorage for data persistence" "Warning"
    Write-Log "API calls will fail, but basic functionality will work with local data" "Warning"
}

# Start frontend development server
Write-Log "Starting frontend development server..."
Write-Log "Frontend server will run at http://localhost:3000/"
Write-Log "Press Ctrl+C in the server window to stop the server."

Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", "Write-Host '=== E-Commerce Data Hub Frontend Server ===' -ForegroundColor Green; npm run dev" -WorkingDirectory $PWD

Write-Log "✓ Frontend development server started successfully" "Success"
Write-Log "=== All Services Started! ===" "Success"
Write-Log "Open your browser and navigate to http://localhost:3000/" "Success"
Write-Log "Backend API is available at http://localhost:3002/api" "Success"
Write-Log "=== One-Click Start Complete! ===" "Success"