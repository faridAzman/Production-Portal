# Folder Structure Specification (Core, Generic)

This document defines authoritative file placement rules.

## 1) Top-Level Layout

Use these top-level areas:

- `Backend/` for API/backend source
- `Frontend/` for SPA source
- `Database/` for SQL scripts/manual DB assets
- `publish/` for deployment artifacts
- `.github/` for governance and agent contracts
- Root numbered docs (`001-*`, `002-*`, etc.) as project governance references

## 2) Backend Placement Rules

- Keep backend application code under `Backend/`.
- Place controllers, models, auth, and data-access code in consistent backend subfolders.
- Keep generated artifacts (`bin/`, `obj/`) out of source governance decisions.

## 3) Frontend Placement Rules

- Keep SPA code under `Frontend/src/`.
- Use `components/` for UI, `services/` for API access, and `lib/` for shared helpers.
- Keep reusable low-level controls under `components/ui/`.

## 4) Deployment Artifact Rules

- Frontend publish output is staged to `publish/frontend/`.
- Backend publish output is staged to `publish/api/`.

## 5) Documentation Placement Rules

- Do not edit or remove root governance docs unless explicitly requested.
- Governance tuning belongs in `.github/governance/**`.

## 6) Change Control

- Folder rules only change via explicit edits to this file.

