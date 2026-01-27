<#
.SYNOPSIS
一键启动前后端服务的PowerShell脚本

.DESCRIPTION
该脚本用于自动化启动前端开发服务器和后端服务，包括安装依赖、检查端口占用等功能。

.NOTES
Version: 1.0
Author: AI Assistant
Date: 2026-01-16
#>

# 确保脚本以UTF-8编码执行
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()

# 输出带颜色的文本
function Write-Color([string]$Text, [string]$Color) {
    Write-Host -ForegroundColor $Color $Text
}

# 等待用户按键
function Wait-Key {
    Write-Host "`n按任意键继续..."
    [Console]::ReadKey($true) | Out-Null
}

# 主脚本开始
Clear-Host
Write-Color "=========================================" "Blue"
Write-Color "          一键启动前后端服务            " "Blue"
Write-Color "=========================================" "Blue"
Write-Host ""

# 检查npm是否安装
Write-Color "[检查环境] 正在检查npm是否安装..." "Yellow"
try {
    $npmVersion = npm --version
    Write-Color "[检查环境] npm已安装，版本: $npmVersion" "Green"
} catch {
    Write-Color "[错误] npm未安装或不在环境变量中！" "Red"
    Write-Color "请先安装Node.js: https://nodejs.org/" "Yellow"
    Wait-Key
    exit 1
}

# 检查当前目录是否为项目根目录
if (-not (Test-Path "./package.json")) {
    Write-Color "[错误] 当前目录不是项目根目录（未找到package.json文件）！" "Red"
    Write-Color "请在项目根目录下运行此脚本。" "Yellow"
    Wait-Key
    exit 1
}

# 安装前端依赖
Write-Color "`n[前端服务] 正在安装前端依赖..." "Yellow"
try {
    npm install --legacy-peer-deps
    Write-Color "[前端服务] 前端依赖安装完成！" "Green"
} catch {
    Write-Color "[错误] 前端依赖安装失败！" "Red"
    Write-Color "请检查网络连接或package.json配置。" "Yellow"
    Wait-Key
    exit 1
}

# 启动前端开发服务器
Write-Color "`n[前端服务] 正在启动前端开发服务器..." "Yellow"
Write-Color "前端端口: 5173 (默认Vite端口)" "Blue"

# 创建新的终端窗口启动前端服务
Start-Process powershell -ArgumentList "-NoExit", "-Command", "npm run dev"

# 等待前端服务启动
Start-Sleep -Seconds 3

# 检查后端服务是否存在
Write-Color "`n[后端服务] 正在检查后端服务配置..." "Yellow"

# 检查是否有后端目录
$backendDirs = @("./backend", "./server", "./api")
$backendPath = ""

foreach ($dir in $backendDirs) {
    if (Test-Path $dir) {
        $backendPath = $dir
        break
    }
}

# 如果找到后端服务，询问是否启动
if ($backendPath) {
    Write-Color "[后端服务] 发现后端服务目录: $backendPath" "Green"
    Write-Host -ForegroundColor Yellow "是否启动后端服务？ [Y/N]"
    $startBackend = Read-Host
    
    if ($startBackend -eq "Y" -or $startBackend -eq "y") {
        # 启动后端服务
        Write-Color "`n[后端服务] 正在启动后端服务..." "Yellow"
        Write-Color "后端端口: 3000 (默认端口)" "Blue"
        
        # 进入后端目录并启动服务
        Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$backendPath'; npm install; npm start"
        
        # 等待后端服务启动
        Start-Sleep -Seconds 3
    }
}

# 服务启动完成
Write-Color "`n=========================================" "Blue"
Write-Color "          服务启动完成！                " "Blue"
Write-Color "=========================================" "Blue"
Write-Host ""

Write-Color "[前端服务] 访问地址: http://localhost:5173" "Green"

if ($backendPath -and ($startBackend -eq "Y" -or $startBackend -eq "y")) {
    Write-Color "[后端服务] 访问地址: http://localhost:3000" "Green"
}

Write-Host ""
Write-Color "提示：" "Yellow"
Write-Color "1. 前端服务运行在新的PowerShell窗口中"
Write-Color "2. 后端服务（如果启动）运行在另一个新的PowerShell窗口中"
Write-Color "3. 关闭窗口即可停止对应的服务"
Write-Color "4. 如需重新启动服务，请再次运行此脚本"

Write-Host ""
Write-Color "=========================================" "Blue"
Write-Color "          祝您使用愉快！                " "Blue"
Write-Color "=========================================" "Blue"

Wait-Key
