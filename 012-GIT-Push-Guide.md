# Git Repository Guide - Files to Include & Exclude

**Updated:** January 27, 2026

---

## ✅ Summary

Your `.gitignore` file has been updated with comprehensive rules to:
- ✓ Exclude all build artifacts (bin/, obj/, dist/)
- ✓ Exclude IDE and editor files (.vs/, .vscode/, .idea/)
- ✓ Exclude node_modules and npm dependencies
- ✓ Exclude sensitive configuration files
- ✓ Exclude OS-specific files
- ✓ Preserve all source code and documentation

---

## 📋 What SHOULD be in Your Repository

### Source Code Files ✓

**Backend (C#)**
```
Backend/ProductionPortalAPI/
├── Auth/
│   ├── SsoConstants.cs
│   └── SsoTokenValidator.cs
├── Controllers/
│   ├── AuthController.cs
│   └── OilPositionController.cs
├── Data/
│   └── ApplicationDbContext.cs
├── Models/
│   ├── OP_Product.cs
│   ├── OP_StockCategory.cs
│   ├── OP_StockEntryHeader.cs
│   ├── OP_StockValue.cs
│   ├── SAUser.cs
│   └── User.cs
└── Program.cs
```

**Frontend (React/TypeScript)**
```
Frontend/src/
├── components/
│   ├── Dashboard.tsx
│   ├── Login.tsx
│   ├── SsoLogin.tsx
│   ├── OilPositionEntry.tsx
│   ├── OilPositionList.tsx
│   ├── OilPositionMaintenance.tsx
│   ├── Register.tsx
│   ├── Skeleton.tsx
│   └── ui/
│       └── select.tsx
├── services/
│   ├── api.ts
│   └── ssoHandler.ts
├── lib/
│   └── utils.ts
├── assets/
├── App.tsx
├── main.tsx
└── index.css
```

### Configuration Files ✓

**Backend Configuration**
```
Backend/ProductionPortalAPI/
├── appsettings.json                    (Production config)
├── ProductionPortalAPI.csproj          (Project file)
├── ProductionPortalAPI.http            (HTTP request samples)
└── Properties/
    └── launchSettings.json             (Local launch settings - consider excluding if sensitive)
```

**Frontend Configuration**
```
Frontend/
├── package.json                        (Dependencies - MUST include)
├── package-lock.json                   (Lock file - MUST include)
├── vite.config.ts                      (Build configuration)
├── tsconfig.json                       (TypeScript configuration)
├── tailwind.config.js                  (Tailwind configuration)
├── postcss.config.js                   (PostCSS configuration)
├── eslint.config.js                    (Linting configuration)
├── components.json                     (Component library config)
├── index.html                          (HTML template)
└── public/
    └── web.config                      (IIS configuration)
```

### Solution & Project Files ✓
```
ModernWPortalProd.sln                   (Visual Studio solution)
publish.ps1                             (Deployment script)
```

### Documentation ✓
```
001-Initial-Requirements.md
002-Database.md
003-IIS-Deployment-Guide.md
004-SSO-Implementation-Guide.md
005-WPortal-SSO-Integration.md
006-Testing-and-Deployment-Guide.md
007-IIS-Quick-Reference.md
008-Code-Citations.md
009-Tech-Stack.md
010-Cleanup-Report.md
011-Folder-Structure.md
FOLDER-STRUCTURE.md
README.md (if you have one)
```

### Git Files ✓
```
.gitignore                              (This file!)
```

---

## ❌ What Should NOT be in Your Repository

### Build Artifacts
```
Backend/ProductionPortalAPI/bin/        (Compiled assemblies)
Backend/ProductionPortalAPI/obj/        (Build metadata)
Frontend/dist/                          (Bundled production build)
Frontend/dist-ssr/                      (Server-side rendering build)
```

### Node Dependencies
```
Frontend/node_modules/                  (NPM packages - regenerate with npm install)
```

### IDE & Editor Files
```
.vs/                                    (Visual Studio cache)
.vscode/                                (VSCode settings - optional, can include if team standard)
.idea/                                  (JetBrains IDEs)
*.user                                  (Visual Studio user settings)
*.suo                                   (Visual Studio options file)
```

### Environment & Secrets
```
.env                                    (Environment variables)
.env.local                              (Local overrides)
appsettings.Development.json            (Development-specific config with local secrets)
launchSettings.json                     (Local IIS Express settings - optional)
```

### Logs & Temporary Files
```
*.log                                   (Log files)
logs/                                   (Log directory)
*.tmp                                   (Temporary files)
*.bak                                   (Backup files)
```

### OS-Specific Files
```
.DS_Store                               (macOS)
Thumbs.db                               (Windows)
Desktop.ini                             (Windows)
```

### Publishing & Deployment
```
publish/                                (Published artifacts)
PublishProfiles/                        (Publish profiles)
```

---

## 🔧 Updated .gitignore Rules

Your `.gitignore` now includes:

### Visual Studio & IDE
```
.vs/                    → Visual Studio cache & metadata
.vscode/                → VSCode settings
.idea/                  → JetBrains IDE settings
*.user                  → Visual Studio user preferences
*.suo                   → Visual Studio options
```

### .NET Build Artifacts
```
**/bin/                 → Compiled binaries (Debug/Release)
**/obj/                 → Build intermediate files
**/Debug/               → Debug build output
**/Release/             → Release build output
*.dll, *.exe            → Compiled assemblies
.nuget/                 → NuGet cache
packages/               → NuGet packages directory
```

### Frontend Build Artifacts
```
Frontend/node_modules/  → NPM dependencies
Frontend/dist/          → Production build
Frontend/dist-ssr/      → Server-side rendering build
Frontend/.vite/         → Vite cache
```

### Logs & Environment
```
*.log                   → Log files
.env                    → Environment variables
.env.local              → Local environment overrides
appsettings.Development.json → Development config
```

### OS Files
```
.DS_Store               → macOS metadata
Thumbs.db               → Windows metadata
Desktop.ini             → Windows shortcut database
```

---

## 📊 Expected Repository Size

After applying `.gitignore` correctly:

| Component | Size | Count |
|-----------|------|-------|
| Source Code | ~500 KB | ~40 files |
| Configuration | ~100 KB | ~15 files |
| Documentation | ~200 KB | ~11 files |
| Total (Source Only) | ~800 KB | ~66 files |
| **NOT Included** | | |
| node_modules | ~200+ MB | 1000+ packages |
| bin/obj | ~100+ MB | 1000+ files |
| dist | ~5 MB | 100+ files |

---

## 🚀 Commands for GitHub Push

### Initial Setup (if not already done)
```bash
# Initialize git repository (if needed)
git init

# Add remote repository
git remote add origin https://github.com/yourusername/production-portal.git
```

### Verify .gitignore is Working
```bash
# Check what's staged
git status

# Verify .vs/ is not in the commit
git ls-files | grep ".vs"          # Should return nothing

# Verify source code is included
git ls-files | grep ".tsx"         # Should show component files
git ls-files | grep ".cs"          # Should show C# files
```

### Push to GitHub
```bash
# Stage all files (respecting .gitignore)
git add .

# Commit
git commit -m "Initial commit: Production Portal application"

# Push to remote
git push -u origin main
```

---

## 🛡️ Security Notes

### Sensitive Files to Consider
1. **appsettings.Development.json** - Currently excluded; good practice
2. **Connection strings** - Should NEVER be in source code; use user secrets or environment variables
3. **.env files** - Already excluded; good security practice
4. **API Keys** - Store in Azure Key Vault or similar service, never in code

### Production Configuration
- Keep `appsettings.json` GENERIC with placeholder values
- Use environment variables or configuration services for secrets
- Document required secrets/configuration in a template file if needed

---

## ✨ Verification Checklist

Before pushing to GitHub, verify:

- [ ] `.gitignore` file is in root directory
- [ ] No `.vs/` folder files in git cache
- [ ] No `node_modules/` in git cache
- [ ] No `bin/` or `obj/` folders in git cache
- [ ] Source code files (`.tsx`, `.cs`, `.ts`) are tracked
- [ ] Configuration files (`package.json`, `.csproj`) are tracked
- [ ] Documentation files are tracked
- [ ] `git status` shows clean working directory (except untracked files respecting .gitignore)

---

## 📝 Additional Recommendations

### 1. Create README.md
Add a comprehensive README at the root:
```markdown
# Production Portal

## Project Overview
Brief description of the application

## Tech Stack
- Backend: ASP.NET Core 8.0
- Frontend: React 19 with TypeScript
- Database: SQL Server

## Getting Started
### Prerequisites
- .NET 8.0 SDK
- Node.js 18+
- SQL Server

### Setup
1. Clone repository
2. Backend: `cd Backend/ProductionPortalAPI && dotnet restore`
3. Frontend: `cd Frontend && npm install`
4. Configure database connection strings
5. Run migrations: `dotnet ef database update`
6. Start backend: `dotnet run`
7. Start frontend: `npm run dev`

## Deployment
See documentation files for detailed deployment instructions
```

### 2. Create GitHub Branch Protection Rules
- Require pull request reviews
- Require status checks to pass
- Dismiss stale pull request approvals

### 3. Add CI/CD (Optional but Recommended)
- Add GitHub Actions for automated builds
- Run tests on pull requests
- Prevent merging if build fails

---

## 🆘 If You Accidentally Added Files

To remove files already committed but excluded by `.gitignore`:

```bash
# Remove from git cache only (keeps local file)
git rm --cached filename

# Or for entire folder
git rm --cached foldername -r

# Commit the change
git commit -m "Remove unwanted files from tracking"
```

Then run `git add .` and `git commit` again to apply the changes.

---

## Summary

✅ Your `.gitignore` is now properly configured  
✅ Build artifacts and IDE files are excluded  
✅ Source code and dependencies list are included  
✅ Ready to push to GitHub securely  

You can now safely push your code to GitHub!
