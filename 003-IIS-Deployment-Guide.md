# IIS Deployment Guide
## Production Portal - Oil Position System

**Target URL:** http://192.168.1.47:8530/login  
**Date:** January 22, 2026

---

## ✅ Pre-Deployment Checklist - COMPLETED

All critical issues have been fixed:

- ✅ Frontend API URL configured for production (192.168.1.47:8531)
- ✅ IIS web.config created for React Router URL rewriting
- ✅ Vite build configuration optimized
- ✅ HTTPS redirection made conditional for HTTP deployment
- ✅ Publish script updated to include web.config

---

## 📋 Prerequisites

### Server Requirements:
1. **IIS 10.0+** installed on Windows Server
2. **.NET 8.0 Runtime** (Hosting Bundle)
   - Download: https://dotnet.microsoft.com/download/dotnet/8.0
   - Choose: "Hosting Bundle" (includes ASP.NET Core runtime)
3. **IIS URL Rewrite Module** (for frontend)
   - Download: https://www.iis.net/downloads/microsoft/url-rewrite
4. **SQL Server** accessible at 192.168.1.50

### IIS Features Enabled:
- Web Server (IIS)
- ASP.NET Core Module V2
- Static Content
- Default Document

---

## 🚀 Deployment Steps

### STEP 1: Build and Publish

Run the publish script:
```powershell
.\publish.ps1
```

This will:
- Build backend (API) → `publish/api/`
- Build frontend (React) → `publish/frontend/`
- Copy all necessary files including web.config

### STEP 2: Create IIS Application Pool (Backend API)

1. Open **IIS Manager**
2. Right-click **Application Pools** → **Add Application Pool**
   - Name: `ProductionPortal_API`
   - .NET CLR version: **No Managed Code**
   - Managed pipeline mode: **Integrated**
   - Click **OK**
3. Right-click the new pool → **Advanced Settings**
   - **Identity**: Choose appropriate identity (ApplicationPoolIdentity or custom account)
   - **Start Mode**: AlwaysRunning (optional, for better performance)

### STEP 3: Create IIS Site for Backend (API)

1. Right-click **Sites** → **Add Website**
   - Site name: `ProductionPortal_API`
   - Application pool: `ProductionPortal_API`
   - Physical path: `C:\Users\Farid (IT)\Documents\NAG-Software\ProductionWPortal\publish\api`
   - Binding:
     - Type: **http**
     - IP address: **192.168.1.47**
     - Port: **8531**
   - Click **OK**

### STEP 4: Configure Backend Environment Variables

1. In IIS Manager, select **ProductionPortal_API** site
2. Double-click **Configuration Editor**
3. Section: `system.webServer/aspNetCore`
4. Click on `environmentVariables` → click **...** button
5. Add these variables:
   - Name: `ASPNETCORE_ENVIRONMENT`, Value: `Production`
   - Name: `ASPNETCORE_DISABLE_HTTPS_REDIRECTION`, Value: `true`
6. Click **Apply**

### STEP 5: Create IIS Application Pool (Frontend)

1. Right-click **Application Pools** → **Add Application Pool**
   - Name: `ProductionPortal_Frontend`
   - .NET CLR version: **No Managed Code**
   - Managed pipeline mode: **Integrated**

### STEP 6: Create IIS Site for Frontend

1. Right-click **Sites** → **Add Website**
   - Site name: `ProductionPortal_Frontend`
   - Application pool: `ProductionPortal_Frontend`
   - Physical path: `C:\Users\Farid (IT)\Documents\NAG-Software\ProductionWPortal\publish\frontend`
   - Binding:
     - Type: **http**
     - IP address: **192.168.1.47**
     - Port: **8530**
   - Click **OK**

### STEP 7: Verify web.config Files

**Backend (API):** `publish/api/web.config`
```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <location path="." inheritInChildApplications="false">
    <system.webServer>
      <handlers>
        <add name="aspNetCore" path="*" verb="*" modules="AspNetCoreModuleV2" resourceType="Unspecified" />
      </handlers>
      <aspNetCore processPath="dotnet" 
                  arguments=".\ProductionPortalAPI.dll" 
                  stdoutLogEnabled="true" 
                  stdoutLogFile=".\logs\stdout" 
                  hostingModel="inprocess" />
    </system.webServer>
  </location>
</configuration>
```

**Frontend:** `publish/frontend/web.config`
- Should have URL Rewrite rules for React Router (auto-copied by publish script)

### STEP 8: Configure Permissions

1. For **Backend API** folder:
   - Right-click `publish/api` → **Properties** → **Security**
   - Add `IIS AppPool\ProductionPortal_API` with **Read & Execute** permissions
   - Ensure **Write** permissions for `logs` subfolder

2. For **Frontend** folder:
   - Right-click `publish/frontend` → **Properties** → **Security**
   - Add `IIS AppPool\ProductionPortal_Frontend` with **Read** permissions

### STEP 9: Start Sites

1. In IIS Manager, select `ProductionPortal_API` → **Start**
2. Select `ProductionPortal_Frontend` → **Start**

### STEP 10: Test Deployment

1. **Test API:**
   - Open browser: http://192.168.1.47:8531/api
   - Or test a specific endpoint (if you have one)

2. **Test Frontend:**
   - Open browser: http://192.168.1.47:8530
   - Should load the login page
   - URL: http://192.168.1.47:8530/login should work

3. **Test Authentication:**
   - Login with: `admin` / `admin123`
   - Should authenticate successfully

---

## 🔍 Troubleshooting

### Issue: "HTTP Error 500.19 - Internal Server Error"
**Solution:** Install .NET 8.0 Hosting Bundle and restart IIS
```powershell
iisreset
```

### Issue: "HTTP Error 502.5 - Process Failure"
**Solution:** 
- Check if .NET 8.0 runtime is installed
- Check `publish/api/logs/stdout` for errors
- Verify database connection string in `appsettings.json`

### Issue: "404 Not Found" on React routes
**Solution:** 
- Ensure URL Rewrite module is installed
- Verify `web.config` exists in frontend folder
- Check IIS URL Rewrite rules

### Issue: API calls failing from frontend
**Solution:** 
- Check browser console for CORS errors
- Verify API URL in frontend: http://192.168.1.47:8531/api
- Check if backend API is running

### Issue: Database connection errors
**Solution:** 
- Verify SQL Server is accessible from IIS server
- Test connection string in SQL Server Management Studio
- Check firewall rules
- Verify credentials in `appsettings.json`

---

## 📝 Configuration Files

### API Base URL (Frontend)
File: `Frontend/src/services/api.ts`
```typescript
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://192.168.1.47:8531/api';
```

### Database Connection (Backend)
File: `Backend/ProductionPortalAPI/appsettings.json`
```json
"ConnectionStrings": {
  "DefaultConnection": "Server=192.168.1.50;Database=WTSDB;User Id=ahmad.farid;Password=af0148**;TrustServerCertificate=True;"
}
```

---

## 🔒 Security Recommendations

1. **Change default admin password** after first login
2. **Use HTTPS** in production (requires SSL certificate)
3. **Restrict database user permissions** to minimum required
4. **Update JWT secret key** in appsettings.json
5. **Enable request filtering** in IIS
6. **Regular security updates** for .NET runtime and IIS

---

## 🔄 Update/Redeploy Process

When you make changes to code:

1. Run publish script:
   ```powershell
   .\publish.ps1
   ```

2. Stop IIS sites:
   ```powershell
   Stop-Website -Name "ProductionPortal_API"
   Stop-Website -Name "ProductionPortal_Frontend"
   ```

3. Copy new files (overwrite existing)

4. Start IIS sites:
   ```powershell
   Start-Website -Name "ProductionPortal_API"
   Start-Website -Name "ProductionPortal_Frontend"
   ```

---

## 📞 Support

For issues or questions, refer to:
- Backend logs: `publish/api/logs/`
- IIS logs: `C:\inetpub\logs\LogFiles\`
- Browser console (F12) for frontend errors

---

**Deployment prepared by:** GitHub Copilot  
**Last updated:** January 22, 2026
