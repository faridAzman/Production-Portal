# ========================================
# Publish Script - Backend + Frontend
# ========================================

# Set root paths
$root = Split-Path -Parent $MyInvocation.MyCommand.Definition
$backendPath = Join-Path $root "Backend\ProductionPortalAPI"
$frontendPath = Join-Path $root "Frontend"
$publishPath = Join-Path $root "publish"
$backendPublishPath = Join-Path $publishPath "api"
$frontendPublishPath = Join-Path $publishPath "frontend"

# =======================
# 1️⃣ Publish Backend
# =======================
Write-Host "Publishing Backend..."

# Create publish folder if it doesn't exist
if (!(Test-Path $backendPublishPath)) {
    New-Item -ItemType Directory -Path $backendPublishPath | Out-Null
}

# Find the first .csproj in Backend folder
$backendProj = Get-ChildItem -Path $backendPath -Filter *.csproj | Select-Object -First 1
if (-not $backendProj) {
    Write-Error "No .csproj file found in Backend/ProductionPortalAPI folder!"
    exit 1
}

# Publish backend project
dotnet publish $backendProj.FullName -c Release -o $backendPublishPath

# =======================
# 2️⃣ Build Frontend
# =======================
Write-Host "Building Frontend..."

# Create frontend publish folder if it doesn't exist
if (!(Test-Path $frontendPublishPath)) {
    New-Item -ItemType Directory -Path $frontendPublishPath | Out-Null
}

# Go to frontend folder
Set-Location $frontendPath

# Install dependencies
Write-Host "Installing frontend dependencies..."
npm install

# Run frontend production build
Write-Host "Running frontend build..."
npm run build

# Determine build output folder
$buildFolder = Join-Path $frontendPath "build"
if (!(Test-Path $buildFolder)) {
    # For Vite / Vue / Angular, try dist folder
    $distFolder = Join-Path $frontendPath "dist"
    if (Test-Path $distFolder) {
        $buildFolder = $distFolder
    } else {
        Write-Error "Build folder not found. Please check frontend build configuration."
        exit 1
    }
}

# Copy frontend build to publish folder
Write-Host "Copying frontend build to publish folder..."
Copy-Item -Path (Join-Path $buildFolder "*") -Destination $frontendPublishPath -Recurse -Force

# Copy web.config if exists in public folder (for IIS URL rewriting)
$webConfigSource = Join-Path $frontendPath "public\web.config"
if (Test-Path $webConfigSource) {
    Write-Host "Copying web.config for IIS..."
    Copy-Item -Path $webConfigSource -Destination $frontendPublishPath -Force
}

# =======================
# Done
# =======================
Write-Host "✅ Publish completed!"
Write-Host "Backend: $backendPublishPath"
Write-Host "Frontend: $frontendPublishPath"
