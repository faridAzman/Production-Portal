# Production Portal - Technology Stack

## Overview
Complete list of technologies used in the Production Portal application, organized by backend and frontend.

---

## Backend

### Core Framework
- **ASP.NET Core 8.0** - Web framework and runtime
- **.NET 8.0** - Target framework

### Authentication & Security
- **JWT Bearer Authentication** - Token-based authentication
- **BCrypt.Net-Next (v4.0.3)** - Password hashing and encryption
- **Microsoft ASP.NET Core Authentication JwtBearer (v8.0.10)** - JWT authentication middleware

### Database
- **SQL Server** - Primary relational database
- **Entity Framework Core (v8.0.10)** - ORM for database access
- **Entity Framework Core SQL Server Provider (v8.0.10)** - SQL Server-specific EF Core provider
- **Entity Framework Core Tools (v10.0.1)** - Migration and scaffolding tools
- **Microsoft Data SqlClient (v5.1.5)** - .NET data provider for SQL Server

### Identity & Authorization
- **ASP.NET Core Identity (v8.0.10)** - User identity and role management
- **Entity Framework Core Identity (v8.0.10)** - EF Core integration for Identity

### API Documentation
- **Swagger/Swashbuckle (v6.6.2)** - OpenAPI/Swagger documentation for APIs

### Additional Features
- **CORS** - Cross-Origin Resource Sharing middleware
- **Logging** - Structured logging using built-in .NET logging

---

## Frontend

### Core Framework
- **React (v19.2.0)** - UI library
- **React DOM (v19.2.0)** - React DOM rendering
- **TypeScript (~5.9.3)** - Static type checking

### Routing
- **React Router DOM (v7.12.0)** - Client-side routing and navigation

### UI Components & Styling
- **Tailwind CSS (v3.4.19)** - Utility-first CSS framework
- **Radix UI Components**:
  - `@radix-ui/react-popover` (v1.1.15) - Popover component
  - `@radix-ui/react-select` (v2.2.6) - Select dropdown component
  - `@radix-ui/react-slot` (v1.2.4) - Slot composition primitive
- **Tailwind Merge (v3.4.0)** - Merge Tailwind CSS classes
- **Tailwind CSS Animate (v1.0.7)** - Animation utilities for Tailwind CSS
- **Class Variance Authority (v0.7.1)** - CSS-in-JS variant management
- **Lucide React (v0.562.0)** - Icon library

### Date & Time
- **Date-fns (v4.1.0)** - Date utilities and manipulation
- **React Day Picker (v9.13.0)** - Date picker component

### HTTP & API
- **Axios (v1.13.2)** - HTTP client for API requests

### Utilities
- **clsx (v2.1.1)** - Utility for constructing className strings
- **PostCSS (v8.5.6)** - CSS processor
- **Autoprefixer (v10.4.23)** - PostCSS plugin for vendor prefixes

### Build Tools
- **Vite (v7.2.4)** - Frontend build tool and dev server
- **@vitejs/plugin-react (v5.1.1)** - Vite React plugin

### Development & Linting
- **ESLint (v9.39.1)** - JavaScript/TypeScript linter
- **@eslint/js (v9.39.1)** - ESLint configuration
- **TypeScript ESLint (v8.46.4)** - TypeScript support for ESLint
- **ESLint Plugin React Hooks (v7.0.1)** - React Hooks linting rules
- **ESLint Plugin React Refresh (v0.4.24)** - Fast Refresh support

### Type Definitions
- **@types/react (v19.2.5)** - React type definitions
- **@types/react-dom (v19.2.3)** - React DOM type definitions
- **@types/node (v24.10.1)** - Node.js type definitions
- **globals (v16.5.0)** - Global variable type definitions

---

## Deployment & DevOps

### Web Servers
- **IIS** - Internet Information Services for hosting (See 003-IIS-Deployment-Guide.md)

### Configuration
- **web.config** - IIS configuration files

### Build & Deployment Scripts
- **PowerShell (publish.ps1)** - Deployment automation script

---

## Summary

| Category | Technology |
|----------|-----------|
| **Backend Runtime** | ASP.NET Core 8.0 / .NET 8.0 |
| **Backend ORM** | Entity Framework Core 8.0 |
| **Database** | SQL Server |
| **Authentication** | JWT Bearer + BCrypt |
| **Frontend Framework** | React 19 with TypeScript |
| **Build Tool** | Vite 7 |
| **UI Library** | Radix UI + Tailwind CSS |
| **HTTP Client** | Axios |
| **Routing** | React Router v7 |
| **API Docs** | Swagger/Swashbuckle |
| **Hosting** | IIS |
