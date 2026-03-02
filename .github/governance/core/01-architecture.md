# Architecture Specification (Core, Generic)

This document defines the mandatory architecture baseline for this repository.

## 1) Authority and Scope

- This file governs architecture and approved implementation boundaries.
- If implementation conflicts with this file, this file wins.
- When requirements are ambiguous, use the safest and simplest compliant design.

## 2) Approved Baseline Stack

Use the existing repository baseline:

- Frontend: React + TypeScript + Vite
- Styling/UI: Tailwind CSS + Radix/shadcn-style primitives
- Backend: ASP.NET Core 8 Web API
- Data: SQL Server + EF Core
- Auth: JWT bearer and password hashing
- Hosting: IIS on Windows

Do not introduce alternate frameworks or major stack changes unless explicitly requested.

## 3) Architecture Boundaries

- Keep frontend and backend separated.
- Frontend must access data through API/service layers, not direct database access.
- Backend endpoints must enforce authorization and validation server-side.
- Use DTOs/contracts for API input and output where appropriate.

## 4) Security and Privacy Baseline

- Treat business data as private and confidential.
- Enforce role/screen permissions in backend logic.
- Do not hardcode secrets, credentials, or tokens.
- Keep CORS/auth configuration aligned with deployment topology.

## 5) Integration Baseline

- Keep support for token-based SSO integration patterns where required.
- Any SSO trust relationship must validate issuer, signature, and token lifetime.

## 6) Change Control

- Architecture rules change only through explicit edits to this document.
- Keep updates consistent with root governance docs and `governance/index.md`.
