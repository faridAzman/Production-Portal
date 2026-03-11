# Production Portal - Complete Folder Structure

**Last Updated:** March 10, 2026  
**After Cleanup:** All unused files removed

---

## 📦 Project Root Structure

```
ProductionPortal/
├── 📁 Backend/
├── 📁 Frontend/
├── 📁 .vs/                           (Visual Studio cache)
├── 📄 001-Initial-Requirements.md
├── 📄 002-Database.md
├── 📄 003-IIS-Deployment-Guide.md
├── 📄 004-SSO-Implementation-Guide.md
├── 📄 005-WPortal-SSO-Integration.md
├── 📄 006-Testing-and-Deployment-Guide.md
├── 📄 007-IIS-Quick-Reference.md
├── 📄 008-Code-Citations.md
├── 📄 009-Tech-Stack.md
├── 📄 010-Cleanup-Report.md
├── 📄 ModernWPortalProd.sln         (Visual Studio Solution)
└── 📄 publish.ps1                   (PowerShell deployment script)
```

---

## 🔧 Backend Structure

```
Backend/
└── ProductionPortalAPI/
    ├── 📁 Auth/
    │   ├── 📄 SsoConstants.cs           (SSO configuration constants)
    │   └── 📄 SsoTokenValidator.cs      (JWT token validation)
    │
    ├── 📁 Controllers/
    │   ├── 📄 AuthController.cs         (Authentication endpoints)
    │   ├── 📄 OilPositionController.cs  (Oil position endpoints)
    │   └── 📄 ProductionLotController.cs (Production lot endpoints)
    │
    ├── 📁 Data/
    │   └── 📄 ApplicationDbContext.cs   (Entity Framework DB context)
    │
    ├── 📁 Models/
    │   ├── 📄 OP_Product.cs             (Product model)
    │   ├── 📄 OP_StockCategory.cs       (Stock category model)
    │   ├── 📄 OP_StockEntryHeader.cs    (Entry header model)
    │   ├── 📄 OP_StockValue.cs          (Stock value model)
    │   ├── 📄 PR_LookupOption.cs        (Lookup model mapped to PR_ production lot tables)
    │   ├── 📄 PR_ItemRegisterFgs.cs     (FGS lookup model from SQL view)
    │   ├── 📄 PR_ItemRegisterOil.cs     (Oil lookup model from SQL view)
    │   ├── 📄 PR_ProductionLot.cs       (Transaction model mapped to PR_ production lot tables)
    │   ├── 📄 PR_TankLookup.cs          (Tank lookup model from SQL table)
    │   ├── 📄 SAUser.cs                 (SAP user model)
    │   └── 📄 User.cs                   (Application user model)
    │
    ├── 📁 Properties/
    │   └── 📄 launchSettings.json       (IIS Express launch settings)
    │
    ├── 📁 bin/                         (⚠️ Build output - auto-generated)
    │   └── Debug/ & Release/
    │
    ├── 📁 obj/                         (⚠️ Build artifacts - auto-generated)
    │
    ├── 📄 Program.cs                   (Application startup & configuration)
    ├── 📄 ProductionPortalAPI.csproj   (C# project file)
    ├── 📄 ProductionPortalAPI.csproj.user (User-specific settings)
    ├── 📄 ProductionPortalAPI.http     (HTTP request testing file)
    ├── 📄 appsettings.json             (Production settings)
    └── 📄 appsettings.Development.json (Development settings)
```

---

## 💻 Frontend Structure

```
Frontend/
├── 📁 src/
│   ├── 📁 components/
│   │   ├── 📁 ui/
│   │   │   └── 📄 select.tsx           (Radix UI select component)
│   │   │
│   │   ├── 📄 Dashboard.tsx            (Main dashboard layout & routing)
│   │   ├── 📄 Login.tsx                (User login form)
│   │   ├── 📄 SsoLogin.tsx             (SSO login component)
│   │   ├── 📄 OilPositionList.tsx      (Oil position list view)
│   │   ├── 📄 OilPositionEntry.tsx     (Oil position data entry form)
│   │   ├── 📄 OilPositionMaintenance.tsx (Product & category management)
│   │   ├── 📄 ProductionLotList.tsx    (Production lot primary list view)
│   │   ├── 📄 ProductionLotEntry.tsx   (Production lot data entry form)
│   │   ├── 📄 Register.tsx             (User registration form)
│   │   └── 📄 Skeleton.tsx             (Loading skeleton components)
│   │
│   ├── 📁 services/
│   │   ├── 📄 api.ts                   (API client & HTTP requests)
│   │   └── 📄 ssoHandler.ts            (SSO token handling)
│   │
│   ├── 📁 lib/
│   │   └── 📄 utils.ts                 (Utility functions - className merge)
│   │
│   ├── 📁 assets/                      (Static images & resources)
│   │
│   ├── 📄 App.tsx                      (Main app component & routing)
│   ├── 📄 main.tsx                     (React entry point)
│   └── 📄 index.css                    (Global styles & Tailwind imports)
│
├── 📁 public/
│   ├── 📄 web.config                   (IIS configuration for frontend)
│   └── 📄 vite.svg                     (Vite logo)
│
├── 📁 dist/                            (⚠️ Build output - auto-generated)
│   ├── index.html                      (Compiled HTML)
│   ├── assets/                         (Bundled CSS & JS files)
│   └── web.config                      (IIS configuration)
│
├── 📁 node_modules/                    (⚠️ Dependencies - auto-generated via npm)
│   └── (All npm packages)
│
├── 📄 package.json                     (Dependencies & scripts)
├── 📄 package-lock.json                (Dependency lock file)
├── 📄 index.html                       (HTML template)
├── 📄 vite.config.ts                   (Vite configuration)
├── 📄 tsconfig.json                    (TypeScript configuration)
├── 📄 tsconfig.app.json                (App-specific TypeScript config)
├── 📄 tsconfig.node.json               (Node-specific TypeScript config)
├── 📄 tailwind.config.js               (Tailwind CSS configuration)
├── 📄 postcss.config.js                (PostCSS configuration)
├── 📄 eslint.config.js                 (ESLint configuration)
├── 📄 components.json                  (Shadcn/ui configuration)
├── 📄 .gitignore                       (Git ignore patterns)
└── 📄 README.md                        (Frontend documentation)
```

---

## 📋 Configuration Files (Root Level)

| File | Purpose |
|------|---------|
| **ModernWPortalProd.sln** | Visual Studio solution file containing all backend projects |
| **publish.ps1** | PowerShell deployment automation script for IIS |
| **.vs/** | Visual Studio IDE cache and user preferences (excluded from git) |

---

## 📚 Documentation Files

| File | Content |
|------|---------|
| **001-Initial-Requirements.md** | Project requirements and specifications |
| **002-Database.md** | Database schema and setup guide |
| **003-IIS-Deployment-Guide.md** | IIS deployment instructions |
| **004-SSO-Implementation-Guide.md** | Single Sign-On implementation details |
| **005-WPortal-SSO-Integration.md** | WPortal SSO integration guide |
| **006-Testing-and-Deployment-Guide.md** | Testing and deployment procedures |
| **007-IIS-Quick-Reference.md** | IIS configuration quick reference |
| **008-Code-Citations.md** | Code attribution and sources |
| **009-Tech-Stack.md** | Complete technology stack documentation |
| **010-Cleanup-Report.md** | Project cleanup and unused files report |
| **docs/plans/2026-03-10-production-lot-design.md** | Production lot module design summary |

---

## 🔄 Auto-Generated/Build Artifacts

The following folders are **auto-generated** during build and should be added to `.gitignore`:

### Backend Build Artifacts:
- **Backend/ProductionPortalAPI/bin/** - Compiled assemblies (Debug/Release)
- **Backend/ProductionPortalAPI/obj/** - Intermediate build files and NuGet metadata

### Frontend Build Artifacts:
- **Frontend/dist/** - Production build output
- **Frontend/node_modules/** - NPM dependencies

---

## 📊 File Statistics

| Category | Count | Status |
|----------|-------|--------|
| **Frontend Components** | 10 | ✓ Active |
| **Frontend UI Components** | 1 | ✓ Active |
| **Backend Controllers** | 3 | ✓ Active |
| **Backend Auth Services** | 2 | ✓ Active |
| **Backend Models** | 11 | ✓ Active |
| **Configuration Files** | 10+ | ✓ Active |
| **Documentation Files** | 11+ | ✓ Active |
| **Deleted Unused Files** | 5 | ✓ Removed |

---

## 🎯 Key Directories by Purpose

### Core Application Code
- **Backend/ProductionPortalAPI/** - ASP.NET Core API
- **Frontend/src/** - React TypeScript application

### Configuration & Setup
- **Backend/ProductionPortalAPI/Properties/** - .NET configuration
- **Frontend/** - Build and linting configuration

### Database & Models
- **Backend/ProductionPortalAPI/Data/** - EF Core context
- **Backend/ProductionPortalAPI/Models/** - Data models

### API & Services
- **Backend/ProductionPortalAPI/Controllers/** - REST API endpoints
- **Backend/ProductionPortalAPI/Auth/** - Authentication & SSO
- **Frontend/src/services/** - API client & handlers

### UI Components
- **Frontend/src/components/** - React page components
- **Frontend/src/components/ui/** - Reusable UI elements

### Utilities & Styling
- **Frontend/src/lib/** - Helper utilities
- **Frontend/src/assets/** - Images and static resources
- **Frontend/src/index.css** - Global styles with Tailwind

---

## 🗂️ Important Notes

1. **node_modules** - Generated by `npm install`, should NOT be committed to git
2. **Build Folders** - `bin/`, `obj/`, `dist/` are generated and should NOT be committed
3. **IIS Configuration** - `web.config` files in both Backend and Frontend public folders
4. **Environment Settings** - Separate `appsettings.json` files for Development and Production
5. **Code Organization** - Clear separation between Controllers, Models, Services, and UI components

---

## 🔍 Quick Navigation

| Need to Find | Location |
|--------------|----------|
| API Endpoints | `Backend/ProductionPortalAPI/Controllers/` |
| Database Models | `Backend/ProductionPortalAPI/Models/` |
| Page Components | `Frontend/src/components/` |
| API Services | `Frontend/src/services/` |
| Configuration | Root level `.json`, `.js`, `.ts` files |
| Deployment Info | Documentation files (003, 006) |
| SSO Setup | Documentation files (004, 005) |
