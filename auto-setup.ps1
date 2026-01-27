# E-Commerce Data Hub Setup Script
# Version: 3.0 - Simplified and Reliable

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
Write-Log "=== E-Commerce Data Hub Setup ==="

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

# Install project dependencies
Write-Log "Installing project dependencies..."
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

# Start development server
Write-Log "Starting development server..."
Write-Log "The server will run at http://localhost:3000/"
Write-Log "Press Ctrl+C in the server window to stop the server."

Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", "Write-Host '=== E-Commerce Data Hub Server ===' -ForegroundColor Green; npm run dev" -WorkingDirectory $PWD

Write-Log "✓ Development server started successfully" "Success"
Write-Log "=== Setup Complete! ===" "Success"
Write-Log "Open your browser and navigate to http://localhost:3000/" "Success"
