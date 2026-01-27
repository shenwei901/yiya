# 自动安装 Node.js 并启动项目脚本（改进版）
Write-Output "正在检查系统架构..."
$arch = (Get-WmiObject Win32_OperatingSystem).OSArchitecture
Write-Output "System Architecture: $arch"

# 使用固定的 Node.js LTS 版本下载链接（v20.11.0 LTS）
$version = "v20.11.0"
Write-Output "Using Node.js LTS version: $version"

if ($arch -eq "64-bit") {
    $installerUrl = "https://nodejs.org/dist/$version/node-$version-x64.msi"
} else {
    $installerUrl = "https://nodejs.org/dist/$version/node-$version-x86.msi"
}

$installerPath = "$env:TEMP\node-$version.msi"
Write-Output "Downloading Node.js installer to: $installerPath"

# 下载 Node.js 安装程序
try {
    Invoke-WebRequest -Uri $installerUrl -OutFile $installerPath -ErrorAction Stop
    Write-Output "Node.js installer downloaded successfully."
} catch {
    Write-Output "Failed to download Node.js installer. Trying alternative mirror..."
    # 使用阿里云镜像
    if ($arch -eq "64-bit") {
        $installerUrl = "https://mirrors.aliyun.com/nodejs-release/$version/node-$version-x64.msi"
    } else {
        $installerUrl = "https://mirrors.aliyun.com/nodejs-release/$version/node-$version-x86.msi"
    }
    try {
        Invoke-WebRequest -Uri $installerUrl -OutFile $installerPath -ErrorAction Stop
        Write-Output "Node.js installer downloaded successfully from mirror."
    } catch {
        Write-Output "Failed to download Node.js installer from both sources."
        Write-Output "Please manually download and install Node.js from: https://nodejs.org/"
        exit 1
    }
}

# 静默安装 Node.js
Write-Output "Installing Node.js silently..."
Start-Process -FilePath "msiexec.exe" -ArgumentList "/i $installerPath /qn /norestart" -Wait -Verb RunAs
Write-Output "Node.js installation completed."

# 更新 PATH 环境变量
Write-Output "Updating environment variables..."
$env:PATH = [System.Environment]::GetEnvironmentVariable("PATH", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("PATH", "User")

# 验证 Node.js 安装
Write-Output "Verifying Node.js and npm installation..."
try {
    node --version
    npm --version
    Write-Output "Node.js and npm verification passed."
} catch {
    Write-Output "Node.js verification failed. Please check your installation."
    exit 1
}

# 安装项目依赖
Write-Output "Installing project dependencies..."
npm install

# 提示用户配置 Gemini API 密钥
Write-Output "Please edit .env.local file to set your Gemini API key:"
Write-Output "GEMINI_API_KEY=your_actual_gemini_api_key"

# 启动开发服务器
Write-Output "Starting development server..."
npm run dev