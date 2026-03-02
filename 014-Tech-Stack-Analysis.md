# Production Portal - Tech Stack Analysis

## Project Type
- Full-stack web application
- Backend API + separate frontend SPA
- Hosted on IIS (Windows-oriented deployment)

## Backend Stack

### Platform
- .NET 8 (`net8.0`)
- ASP.NET Core Web API (`Microsoft.NET.Sdk.Web`)

### API & Runtime Features
- REST controllers via `AddControllers()`
- CORS enabled (currently permissive `AllowAnyOrigin/Method/Header` policy)
- Swagger/OpenAPI via Swashbuckle

### Data Layer
- Entity Framework Core with SQL Server provider
- SQL Server as primary relational database
- `ApplicationDbContext` with direct SQL bootstrap/patch scripts in startup

### Authentication & Security
- JWT Bearer authentication
- Password hashing with BCrypt (`BCrypt.Net-Next`)
- Custom SSO token validation service (`ISsoTokenValidator`, `SsoTokenValidator`)

### Key Backend Libraries (from `ProductionPortalAPI.csproj`)
- `Microsoft.AspNetCore.Authentication.JwtBearer` 8.0.10
- `Microsoft.AspNetCore.Identity.EntityFrameworkCore` 8.0.10
- `Microsoft.EntityFrameworkCore.SqlServer` 8.0.10
- `Microsoft.Data.SqlClient` 5.1.5
- `Swashbuckle.AspNetCore` 6.6.2

## Frontend Stack

### Platform
- React 19
- TypeScript 5.9
- Vite 7 build/dev tooling

### Routing & Networking
- `react-router-dom` 7
- `axios` for HTTP API calls

### UI System
- Tailwind CSS 3
- Radix UI primitives (`@radix-ui/react-*`)
- `tailwindcss-animate`
- `class-variance-authority`, `clsx`, `tailwind-merge`
- `lucide-react` icons

### Date Components
- `date-fns`
- `react-day-picker`

### Dev Tooling
- ESLint 9 + TypeScript ESLint
- PostCSS + Autoprefixer
- Vite React plugin

## Deployment & Hosting
- IIS configured for SPA routing using rewrite rules (`Frontend/public/web.config`)
- Frontend appears to be built as static assets and hosted behind IIS
- Backend is an ASP.NET Core API project likely hosted via IIS/.NET hosting bundle
- PowerShell deployment automation script (`publish.ps1`)

## Architecture Summary
- Client: React SPA
- Server: ASP.NET Core API
- Database: SQL Server
- Auth: JWT + SSO integration path
- Docs/Testing Surface: Swagger for API exploration

## Notable Observations
- EF Core runtime packages are 8.x while `Microsoft.EntityFrameworkCore.Tools` is 10.x.
  - This is not always immediately fatal, but aligning major versions is usually recommended to reduce tooling/runtime mismatch risk.
- Startup includes `EnsureCreated()` and raw SQL schema adjustments; this indicates a hybrid schema-management approach (not purely migrations-driven).

## Detected Stack (Short Form)
- **Backend:** ASP.NET Core 8, EF Core, SQL Server, JWT, BCrypt, Swagger
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Radix UI, Axios, React Router
- **Hosting:** IIS + `web.config` rewrite for SPA routing