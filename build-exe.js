const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

/**
 * Build script to create a standalone executable for the Blogger Automation System
 */

console.log('🚀 Building Blogger Automation System Executable...');

// 1. Build frontend
console.log('📦 Building frontend...');
try {
  execSync('npm run build', { stdio: 'inherit' });
  console.log('✅ Frontend build completed');
} catch (error) {
  console.error('❌ Frontend build failed:', error.message);
  process.exit(1);
}

// 2. Install backend dependencies
console.log('📦 Installing backend dependencies...');
try {
  execSync('cd backend && npm install', { stdio: 'inherit' });
  console.log('✅ Backend dependencies installed');
} catch (error) {
  console.error('❌ Backend dependency installation failed:', error.message);
  process.exit(1);
}

// 3. Create pkg configuration
const pkgConfig = {
  "name": "blogger-automation-system",
  "version": "1.0.0",
  "description": "Fully Automated AI-Powered Blogging System",
  "main": "backend/index.js",
  "pkg": {
    "scripts": [
      "backend/**/*.js",
      "node_modules/**/*.js"
    ],
    "assets": [
      "dist/**/*",
      "backend/models/**/*",
      "backend/database/**/*",
      "logs/**/*",
      "auto-blog-config.json",
      "FULL_AUTOMATION_SYSTEM.md",
      "README.md"
    ],
    "targets": [
      "node18-win-x64"
    ],
    "outputPath": "build"
  },
  "scripts": {
    "build-exe": "pkg . --out-path build"
  },
  "dependencies": {
    "pkg": "^5.8.1"
  }
};

fs.writeFileSync('package-exe.json', JSON.stringify(pkgConfig, null, 2));

// 4. Install pkg globally if not present
console.log('📦 Installing pkg...');
try {
  execSync('npm install -g pkg', { stdio: 'inherit' });
  console.log('✅ pkg installed');
} catch (error) {
  console.log('⚠️ pkg installation failed, trying local install...');
  try {
    execSync('npm install pkg', { stdio: 'inherit' });
    console.log('✅ pkg installed locally');
  } catch (localError) {
    console.error('❌ Failed to install pkg:', localError.message);
    process.exit(1);
  }
}

// 5. Build executable
console.log('🔨 Building executable...');
try {
  execSync('pkg package-exe.json --out-path build', { stdio: 'inherit' });
  console.log('✅ Executable built successfully');
} catch (error) {
  console.error('❌ Executable build failed:', error.message);
  process.exit(1);
}

// 6. Create startup script
const startupScript = `@echo off
title Blogger Automation System
echo.
echo ╔══════════════════════════════════════════════════════════╗
echo ║              Blogger Automation System                   ║
echo ║         Fully Automated AI-Powered Blogging             ║
echo ╚══════════════════════════════════════════════════════════╝
echo.
echo Starting system...
echo.

REM Check if MongoDB is running
tasklist /FI "IMAGENAME eq mongod.exe" 2>NUL | find /I /N "mongod.exe">NUL
if "%ERRORLEVEL%"=="1" (
    echo ⚠️  MongoDB not detected. Starting embedded SQLite mode...
    set USE_SQLITE=true
) else (
    echo ✅ MongoDB detected. Using MongoDB for data storage.
    set USE_SQLITE=false
)

echo.
echo 🤖 Starting Blogger Automation System...
echo.
echo Frontend will be available at: http://localhost:5173
echo Backend API will be available at: http://localhost:5000
echo Automation Dashboard: http://localhost:5173/automation
echo.
echo Press Ctrl+C to stop the system
echo.

blogger-automation-system.exe

pause`;

fs.writeFileSync('build/start-blogger-automation.bat', startupScript);

// 7. Create configuration files
const defaultConfig = {
  "environment": "production",
  "database": {
    "mongodb": {
      "uri": "mongodb://localhost:27017/blogger_automation",
      "fallbackToSQLite": true
    },
    "sqlite": {
      "filename": "blogger_automation.db"
    }
  },
  "ai": {
    "providers": {
      "gemini": {
        "enabled": true,
        "apiKey": "YOUR_GEMINI_API_KEY"
      },
      "perplexity": {
        "enabled": true,
        "apiKey": "YOUR_PERPLEXITY_API_KEY"
      },
      "openai": {
        "enabled": false,
        "apiKey": "YOUR_OPENAI_API_KEY"
      },
      "claude": {
        "enabled": false,
        "apiKey": "YOUR_CLAUDE_API_KEY"
      }
    }
  },
  "automation": {
    "contentGeneration": {
      "enabled": true,
      "frequency": "0 9 * * *",
      "maxPostsPerDay": 3,
      "minQualityScore": 75
    },
    "scheduling": {
      "enabled": true,
      "optimizeForAudience": true
    },
    "seoMonitoring": {
      "enabled": true,
      "monitorTrends": true
    }
  },
  "safety": {
    "humanApproval": false,
    "emergencyStop": false,
    "maxDailyPosts": 5
  }
};

fs.writeFileSync('build/config.json', JSON.stringify(defaultConfig, null, 2));

// 8. Create README for exe
const exeReadme = `# Blogger Automation System - Standalone Executable

## Quick Start

1. **Setup API Keys**
   - Edit \`config.json\` and add your API keys:
     - Gemini API Key (Required)
     - Perplexity API Key (Required) 
     - OpenAI API Key (Optional)
     - Claude API Key (Optional)

2. **Run the System**
   - Double-click \`start-blogger-automation.bat\`
   - Or run \`blogger-automation-system.exe\` directly

3. **Access the Interface**
   - Open browser to: http://localhost:5173
   - Automation Dashboard: http://localhost:5173/automation

## Features

✅ **Fully Automated Content Generation**
✅ **Multi-AI Provider Support** 
✅ **Intelligent Scheduling**
✅ **SEO Optimization**
✅ **Self-Learning System**
✅ **Real-time Monitoring**
✅ **Safety Controls**

## Configuration

Edit \`config.json\` to customize:
- AI provider settings
- Automation schedules  
- Content generation parameters
- Safety thresholds

## Database

- **MongoDB**: If installed, system will use MongoDB
- **SQLite**: Automatic fallback if MongoDB not available
- **No Setup Required**: Works out of the box

## System Requirements

- Windows 10/11 (64-bit)
- 2GB RAM minimum
- 1GB disk space
- Internet connection for AI APIs

## Support

For issues or questions, refer to FULL_AUTOMATION_SYSTEM.md for complete documentation.

## Version: 1.0.0
Built with Node.js, React, and AI orchestration
`;

fs.writeFileSync('build/README-EXECUTABLE.md', exeReadme);

console.log('\n🎉 Executable build completed successfully!');
console.log('\n📂 Files created in build/ directory:');
console.log('   - blogger-automation-system.exe');
console.log('   - start-blogger-automation.bat');
console.log('   - config.json');
console.log('   - README-EXECUTABLE.md');
console.log('\n🚀 To run: Double-click start-blogger-automation.bat');
console.log('🌐 Access: http://localhost:5173/automation');