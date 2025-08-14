@echo off
title Blogger Automation System - Installer Builder

echo.
echo ╔══════════════════════════════════════════════════════════╗
echo ║            Blogger Automation System                     ║
echo ║                Installer Builder                         ║
echo ╚══════════════════════════════════════════════════════════╝
echo.

echo 📦 Building complete installation package...
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed or not in PATH
    echo.
    echo Please install Node.js from: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo ✅ Node.js detected

REM Install dependencies if not present
if not exist node_modules (
    echo 📦 Installing frontend dependencies...
    call npm install
    if %errorlevel% neq 0 (
        echo ❌ Failed to install frontend dependencies
        pause
        exit /b 1
    )
)

if not exist backend\node_modules (
    echo 📦 Installing backend dependencies...
    cd backend
    call npm install
    cd ..
    if %errorlevel% neq 0 (
        echo ❌ Failed to install backend dependencies
        pause
        exit /b 1
    )
)

REM Build the executable
echo 🔨 Building standalone executable...
call npm run build:exe

if %errorlevel% neq 0 (
    echo ❌ Failed to build executable
    pause
    exit /b 1
)

REM Create complete installer package
echo 📦 Creating installer package...

if not exist "installer" mkdir installer
if not exist "installer\BloggerAutomationSystem" mkdir installer\BloggerAutomationSystem

REM Copy executable files
copy "build\blogger-automation-system.exe" "installer\BloggerAutomationSystem\"
copy "build\start-blogger-automation.bat" "installer\BloggerAutomationSystem\"
copy "build\config.json" "installer\BloggerAutomationSystem\"
copy "build\README-EXECUTABLE.md" "installer\BloggerAutomationSystem\"
copy "FULL_AUTOMATION_SYSTEM.md" "installer\BloggerAutomationSystem\"

REM Create installer script
echo Creating installer script...
(
echo @echo off
echo title Blogger Automation System - Installation
echo.
echo ╔══════════════════════════════════════════════════════════╗
echo ║            Blogger Automation System                     ║
echo ║                   Installation                           ║
echo ╚══════════════════════════════════════════════════════════╝
echo.
echo 🚀 Installing Blogger Automation System...
echo.
echo.
echo 📂 Installation Options:
echo    1. Install to C:\Program Files\BloggerAutomation
echo    2. Install to current directory
echo    3. Custom installation path
echo.
set /p choice="Select option (1-3): "
echo.
if "%%choice%%"=="1" (
    set "INSTALL_PATH=C:\Program Files\BloggerAutomation"
    if not exist "%%INSTALL_PATH%%" mkdir "%%INSTALL_PATH%%"
) else if "%%choice%%"=="2" (
    set "INSTALL_PATH=%%~dp0BloggerAutomation"
    if not exist "%%INSTALL_PATH%%" mkdir "%%INSTALL_PATH%%"
) else if "%%choice%%"=="3" (
    set /p INSTALL_PATH="Enter installation path: "
    if not exist "%%INSTALL_PATH%%" mkdir "%%INSTALL_PATH%%"
) else (
    echo Invalid choice. Installing to current directory...
    set "INSTALL_PATH=%%~dp0BloggerAutomation"
    if not exist "%%INSTALL_PATH%%" mkdir "%%INSTALL_PATH%%"
)
echo.
echo 📁 Installing to: %%INSTALL_PATH%%
echo.
echo Copying files...
copy "BloggerAutomationSystem\*" "%%INSTALL_PATH%%\" /Y >nul
echo.
echo ✅ Installation completed successfully!
echo.
echo 📋 Next Steps:
echo    1. Edit %%INSTALL_PATH%%\config.json with your API keys
echo    2. Run %%INSTALL_PATH%%\start-blogger-automation.bat
echo    3. Open http://localhost:5173/automation in your browser
echo.
echo 🔑 Required API Keys:
echo    - Gemini API Key (Required^)
echo    - Perplexity API Key (Required^)
echo    - OpenAI API Key (Optional^)
echo    - Claude API Key (Optional^)
echo.
echo 📖 For detailed documentation, see FULL_AUTOMATION_SYSTEM.md
echo.
pause
) > "installer\INSTALL.bat"

REM Create uninstaller
(
echo @echo off
echo title Blogger Automation System - Uninstall
echo.
echo ⚠️  This will remove Blogger Automation System
echo.
set /p confirm="Are you sure? (y/N): "
if /i "%%confirm%%"=="y" (
    echo.
    echo 🗑️  Removing Blogger Automation System...
    del /q blogger-automation-system.exe
    del /q start-blogger-automation.bat
    del /q config.json
    del /q README-EXECUTABLE.md
    del /q FULL_AUTOMATION_SYSTEM.md
    del /q uninstall.bat
    echo.
    echo ✅ Uninstallation completed
) else (
    echo.
    echo ❌ Uninstallation cancelled
)
pause
) > "installer\BloggerAutomationSystem\uninstall.bat"

REM Create desktop shortcut script
(
echo @echo off
echo Creating desktop shortcut...
powershell -Command "$WScriptShell = New-Object -ComObject WScript.Shell; $Shortcut = $WScriptShell.CreateShortcut([System.IO.Path]::Combine([System.Environment]::GetFolderPath('Desktop'), 'Blogger Automation System.lnk')); $Shortcut.TargetPath = '%~dp0start-blogger-automation.bat'; $Shortcut.WorkingDirectory = '%~dp0'; $Shortcut.IconLocation = '%~dp0blogger-automation-system.exe,0'; $Shortcut.Description = 'Fully Automated AI-Powered Blogging System'; $Shortcut.Save()"
echo ✅ Desktop shortcut created
pause
) > "installer\BloggerAutomationSystem\create-desktop-shortcut.bat"

echo.
echo ✅ Installation package created successfully!
echo.
echo 📁 Package location: installer\
echo.
echo 📦 Package contents:
echo    - INSTALL.bat (Main installer)
echo    - BloggerAutomationSystem\ (Application files)
echo      ├── blogger-automation-system.exe
echo      ├── start-blogger-automation.bat
echo      ├── config.json
echo      ├── uninstall.bat
echo      ├── create-desktop-shortcut.bat
echo      └── Documentation files
echo.
echo 🚀 To distribute:
echo    1. Zip the entire "installer" folder
echo    2. Send to users
echo    3. Users run INSTALL.bat
echo.
echo 💡 Creating zip file for distribution...

REM Create zip file using PowerShell
powershell -Command "Compress-Archive -Path 'installer\*' -DestinationPath 'BloggerAutomationSystem-v1.0.0-Setup.zip' -Force"

if exist "BloggerAutomationSystem-v1.0.0-Setup.zip" (
    echo ✅ Distribution package created: BloggerAutomationSystem-v1.0.0-Setup.zip
    echo.
    echo 📋 File size:
    for %%A in ("BloggerAutomationSystem-v1.0.0-Setup.zip") do echo    %%~zA bytes
) else (
    echo ⚠️  Zip creation failed, but installer folder is ready
)

echo.
echo 🎉 Build process completed successfully!
echo.
echo 📤 Ready for distribution:
echo    File: BloggerAutomationSystem-v1.0.0-Setup.zip
echo    Users: Extract and run INSTALL.bat
echo.
pause