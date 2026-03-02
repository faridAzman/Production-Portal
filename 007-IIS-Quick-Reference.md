# Quick Reference - IIS Deployment Commands

## PowerShell Commands for IIS Management

### Check IIS Status
```powershell
Get-Website
Get-WebAppPoolState -Name "ProductionPortal_API"
Get-WebAppPoolState -Name "ProductionPortal_Frontend"
```

### Stop Sites
```powershell
Stop-Website -Name "ProductionPortal_API"
Stop-Website -Name "ProductionPortal_Frontend"
Stop-WebAppPool -Name "ProductionPortal_API"
Stop-WebAppPool -Name "ProductionPortal_Frontend"
```

### Start Sites
```powershell
Start-Website -Name "ProductionPortal_API"
Start-Website -Name "ProductionPortal_Frontend"
Start-WebAppPool -Name "ProductionPortal_API"
Start-WebAppPool -Name "ProductionPortal_Frontend"
```

### Restart Sites
```powershell
Restart-WebAppPool -Name "ProductionPortal_API"
Restart-WebAppPool -Name "ProductionPortal_Frontend"
```

### Reset IIS
```powershell
iisreset
```

### View Logs
```powershell
# Backend API logs
Get-Content "C:\Users\Farid (IT)\Documents\NAG-Software\ProductionWPortal\publish\api\logs\stdout*.log" -Tail 50

# IIS logs
Get-Content "C:\inetpub\logs\LogFiles\W3SVC*\*.log" -Tail 50
```

## Quick Deploy Script
```powershell
# 1. Build and publish
.\publish.ps1

# 2. Stop sites
Stop-Website -Name "ProductionPortal_API"
Stop-Website -Name "ProductionPortal_Frontend"

# 3. Wait a moment
Start-Sleep -Seconds 2

# 4. Start sites
Start-Website -Name "ProductionPortal_API"
Start-Website -Name "ProductionPortal_Frontend"

# 5. Verify
Get-Website | Select-Object Name, State, PhysicalPath
```

## Test URLs
- **Frontend:** http://192.168.1.47:8530
- **Frontend Login:** http://192.168.1.47:8530/login
- **Backend API:** http://192.168.1.47:8531/api

## Default Credentials
- **Username:** admin
- **Password:** admin123

⚠️ Change password after first login!
