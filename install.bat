@echo off
:: ===================================================================
:: Blogger Webapp - Comprehensive Installation Script
:: Automatically installs all dependencies and prerequisites
:: Supports: Node.js, npm packages, Chocolatey, Python, and more
:: ===================================================================

setlocal enabledelayedexpansion
set "SCRIPT_VERSION=1.0.0"
set "LOG_FILE=%~dp0deployment.log"
set "SILENT_MODE=false"

:: Parse command line arguments
if "%~1"=="/silent" set "SILENT_MODE=true"

:: Initialize logging
call :log "INFO" "Starting Blogger Webapp Installation v%SCRIPT_VERSION%"
call :log "INFO" "Timestamp: %date% %time%"

:: Check for admin privileges
call :check_admin
if errorlevel 1 (
    call :log "ERROR" "Administrator privileges required"
    call :display_message "This script requires administrator privileges. Please run as administrator."
    exit /b 1
)

:: Check internet connectivity
call :check_internet
if errorlevel 1 (
    call :log "ERROR" "Internet connection required"
    call :display_message "Internet connection is required for installation"
    exit /b 2
)

:: Check Windows version
call :check_windows_version
if errorlevel 1 (
    call :log "ERROR" "Windows 10+ required"
    call :display_message "Windows 10 or later is required"
    exit /b 3
)

:: Check PowerShell version
call :check_powershell
if errorlevel 1 (
    call :log "ERROR" "PowerShell 5.1+ required"
    call :display_message "PowerShell 5.1 or later is required"
    exit /b 4
)

call :display_message "Prerequisites validated successfully"

:: Install Chocolatey package manager
call :install_chocolatey
if errorlevel 1 (
    call :log "ERROR" "Chocolatey installation failed"
    exit /b 5
)

:: Install Node.js via Chocolatey
call :install_nodejs
if errorlevel 1 (
    call :log "ERROR" "Node.js installation failed"
    exit /b 6
)

:: Install Python via Chocolatey (for some npm dependencies)
call :install_python
if errorlevel 1 (
    call :log "ERROR" "Python installation failed"
    exit /b 7
)

:: Install Git via Chocolatey
call :install_git
if errorlevel 1 (
    call :log "ERROR" "Git installation failed"
    exit /b 8
)

:: Install project dependencies
call :install_dependencies
if errorlevel 1 (
    call :log "ERROR" "Dependency installation failed"
    exit /b 9
)

:: Build the application
call :build_application
if errorlevel 1 (
    call :log "ERROR" "Application build failed"
    exit /b 10
)

call :log "INFO" "Installation completed successfully"
call :display_message "Installation completed successfully!"
if "%SILENT_MODE%"=="false" pause
exit /b 0

:: ===================================================================
:: FUNCTIONS
:: ===================================================================

:log
:: Logs message with timestamp
echo [%date% %time%] [%~1] %~2 >> "%LOG_FILE%"
goto :eof

:display_message
:: Displays message to console and logs it
echo %~1
call :log "INFO" "%~1"
goto :eof

:check_admin
:: Check if running with administrator privileges
net session >nul 2>&1
if errorlevel 1 exit /b 1
call :log "INFO" "Administrator privileges confirmed"
goto :eof

:check_internet
:: Check internet connectivity
ping -n 1 8.8.8.8 >nul 2>&1
if errorlevel 1 exit /b 1
call :log "INFO" "Internet connectivity confirmed"
goto :eof

:check_windows_version
:: Check Windows version (Windows 10 = 10.0)
for /f "tokens=4-5 delims=. " %%i in ('ver') do set VERSION=%%i.%%j
if "%VERSION%" lss "10.0" exit /b 1
call :log "INFO" "Windows version: %VERSION%"
goto :eof

:check_powershell
:: Check PowerShell version
powershell -Command "if ($PSVersionTable.PSVersion.Major -lt 5) { exit 1 } else { exit 0 }"
if errorlevel 1 exit /b 1
call :log "INFO" "PowerShell version check passed"
goto :eof

:install_chocolatey
call :display_message "Installing Chocolatey package manager..."
where choco >nul 2>&1
if errorlevel 1 (
    powershell -Command "Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://chocolatey.org/install.ps1'))"
    if errorlevel 1 exit /b 1
    call :log "INFO" "Chocolatey installed successfully"
) else (
    call :log "INFO" "Chocolatey already installed"
)
goto :eof

:install_nodejs
call :display_message "Installing Node.js..."
where node >nul 2>&1
if errorlevel 1 (
    choco install nodejs -y
    if errorlevel 1 exit /b 1
    refreshenv
    call :log "INFO" "Node.js installed successfully"
) else (
    call :log "INFO" "Node.js already installed"
)
goto :eof

:install_python
call :display_message "Installing Python..."
where python >nul 2>&1
if errorlevel 1 (
    choco install python -y
    if errorlevel 1 exit /b 1
    refreshenv
    call :log "INFO" "Python installed successfully"
) else (
    call :log "INFO" "Python already installed"
)
goto :eof

:install_git
call :display_message "Installing Git..."
where git >nul 2>&1
if errorlevel 1 (
    choco install git -y
    if errorlevel 1 exit /b 1
    refreshenv
    call :log "INFO" "Git installed successfully"
) else (
    call :log "INFO" "Git already installed"
)
goto :eof

:install_dependencies
call :display_message "Installing project dependencies..."
cd /d "%~dp0"

:: Install frontend dependencies
if exist "package.json" (
    call npm install
    if errorlevel 1 exit /b 1
    call :log "INFO" "Frontend dependencies installed"
)

:: Install backend dependencies
if exist "backend\package.json" (
    cd backend
    call npm install
    if errorlevel 1 exit /b 1
    cd ..
    call :log "INFO" "Backend dependencies installed"
)

:: Install e2e test dependencies
call npm install --save-dev @aws-sdk/client-cloudformation @google-cloud/resource-manager @azure/arm-resources sqlite3 csv-writer
if errorlevel 1 exit /b 1
call :log "INFO" "E2E test dependencies installed"

goto :eof

:build_application
call :display_message "Building application..."
cd /d "%~dp0"
call npm run build
if errorlevel 1 exit /b 1
call :log "INFO" "Application built successfully"
goto :eof