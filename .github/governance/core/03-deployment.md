# Deployment & Networking Specification (Core, Generic)

This document defines deployment, networking, and publish-path rules.

## 1) Hosting Baseline

- Primary deployment target is IIS on Windows.
- Generated deployment guidance should prefer PowerShell-compatible steps.
- Do not assume Linux/container/cloud deployment unless explicitly requested.

## 2) Runtime Topology

- Frontend is hosted as static assets.
- Backend is hosted as ASP.NET Core Web API.
- Frontend consumes backend under `/api` routing.

When environment-specific host/port values are needed, use placeholders and keep them configurable.

## 3) Build and Publish Paths

- Frontend build output: `Frontend/dist/`
- Frontend staged publish output: `publish/frontend/`
- Backend staged publish output: `publish/api/`

Use existing project scripts/conventions for packaging and movement of artifacts.

## 4) IIS Requirements

- Frontend must include rewrite support for SPA routes (`web.config`).
- Backend requires ASP.NET Core hosting bundle/runtime on target server.
- HTTPS redirection behavior must be environment-aware (do not force invalid redirects in HTTP-only environments).

## 5) Deployment Safety Rules

- Never hardcode secrets in deployment scripts/docs.
- Keep API base URL configuration centralized in frontend service/config code.
- Validate endpoints and environment variables before cutover.

## 6) Change Control

- Deployment constraints change only through explicit edits to this file.
