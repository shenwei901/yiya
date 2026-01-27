# Auto download Node.js script (Fixed version)
# Version: 1.1
# Usage: powershell -ExecutionPolicy Bypass -File auto-download-nodejs.ps1

Write-Host "=== Node.js Auto Download Script ==="

# Set default version (latest LTS version)
$NODE_VERSION = "v20.11.0"

# Get system architecture with language support
try {
    $ARCH = (Get-WmiObject Win32_OperatingSystem).OSArchitecture
    Write-Host "[INFO] Detected architecture: $ARCH"
    
    # Handle both English and Chinese architecture strings
    if ($ARCH -like "*64*" -or $ARCH -like "*x64*") {
        $NODE_ARCH = "x64"
        Write-Host "[INFO] Using 64-bit architecture"
    } else {
        $NODE_ARCH = "x86"
        Write-Host "[INFO] Using 32-bit architecture"
    }
} catch {
    Write-Host "[WARNING] Could not detect architecture, defaulting to 64-bit"
    $NODE_ARCH = "x64"
}

# Download sources list (prioritizing faster mirrors)
$SOURCES = @(
    # China mirrors first for faster download in China
    "https://mirrors.aliyun.com/nodejs-release/$NODE_VERSION/node-$NODE_VERSION-$NODE_ARCH.msi",
    "https://mirrors.cloud.tencent.com/nodejs-release/$NODE_VERSION/node-$NODE_VERSION-$NODE_ARCH.msi",
    # Official source as fallback
    "https://nodejs.org/dist/$NODE_VERSION/node-$NODE_VERSION-$NODE_ARCH.msi"
)

# Set download path
$TEMP_DIR = [System.IO.Path]::GetTempPath()
$DOWNLOAD_PATH = Join-Path $TEMP_DIR "node-$NODE_VERSION-$NODE_ARCH.msi"
Write-Host "[INFO] Download will be saved to: $DOWNLOAD_PATH"

# Try to download from each source
$DOWNLOAD_SUCCESS = $false

foreach ($SOURCE in $SOURCES) {
    Write-Host "[INFO] Attempting to download from: $SOURCE"
    
    try {
        # Simple download without retry for debugging
        Write-Host "[INFO] Starting download..."
        
        # Use Invoke-WebRequest with basic parameters
        Invoke-WebRequest -Uri $SOURCE -OutFile $DOWNLOAD_PATH -UseBasicParsing
        
        $DOWNLOAD_SUCCESS = $true
        Write-Host "[SUCCESS] Download completed successfully!"
        break
    } catch {
        Write-Host "[ERROR] Failed to download from this source"
        Write-Host "[ERROR] Error details: $($_.Exception.Message)"
        Write-Host "[INFO] Trying next source..."
        continue
    }
}

if (-not $DOWNLOAD_SUCCESS) {
    Write-Host "[ERROR] All download attempts failed!"
    Write-Host "[INFO] Please manually download Node.js from: https://nodejs.org/"
    Write-Host "[INFO] For 64-bit systems, use: https://nodejs.org/dist/$NODE_VERSION/node-$NODE_VERSION-x64.msi"
    Write-Host "[INFO] For 32-bit systems, use: https://nodejs.org/dist/$NODE_VERSION/node-$NODE_VERSION-x86.msi"
    exit 1
}

# Verify downloaded file
Write-Host "[INFO] Verifying downloaded file..."
try {
    $FILE_INFO = Get-Item $DOWNLOAD_PATH
    if ($FILE_INFO.Length -gt 0) {
        $FILE_SIZE_MB = [Math]::Round($FILE_INFO.Length / 1MB, 2)
        Write-Host "[SUCCESS] File verification passed! Size: $FILE_SIZE_MB MB"
        Write-Host "[SUCCESS] Node.js installer ready at: $DOWNLOAD_PATH"
    } else {
        Write-Host "[ERROR] File size is invalid, download may be corrupted"
        exit 1
    }
} catch {
    Write-Host "[ERROR] Failed to verify downloaded file: $($_.Exception.Message)"
    exit 1
}

Write-Host "[INFO] === Node.js Auto Download Script Complete ==="
