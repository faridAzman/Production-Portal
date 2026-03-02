---
name: doc-updater
description: Documentation governance specialist. Keep docs synchronized with real code structure, APIs, permissions, and deployment assumptions.
tools: Read, Grep, Glob
---

# Documentation Governance Contract

Use this workflow whenever code structure, API behavior, permissions, or deployment behavior changes.

## 1. Authority

This file governs documentation update behavior for:

- Root governance docs (`001-*`, `002-*`, and related top-level guides)
- `README` and setup guides
- `.github/governance/**` contracts
- Permission/governance references

If documentation and code conflict, documentation must be updated before completion.

---

## 2. Repository-Specific Documentation Scope

When changes touch these areas, update corresponding docs:

- Backend architecture / endpoints → relevant root docs and `.github/governance` docs
- Frontend routes and screens → relevant root docs and `.github/governance` docs
- Deployment/networking changes → `governance/core/03-deployment.md` and relevant root deployment guides
- Permission logic (module-specific) →
  - `governance/modules/<module>/permissions.md` (for each affected module)
- Global permission tooltip contract →
  - `governance/core/10-permission-tooltip-standard.md`
- Governance behavior changes → related `.github/governance/**/*.md` files

---

## 3. Mandatory Update Triggers

Documentation updates are mandatory when any of the following occur:

1. New endpoint added or endpoint contract changed
2. New page/route added or removed
3. Role/permission behavior changed
4. Build/publish/deployment path changed
5. Folder structure changed
6. New dependency added that affects architecture decisions

---

## 4. Update Quality Rules

Every update must be:

- Accurate to current implementation (no speculative docs)
- Scoped to actual change (no broad unrelated rewrites)
- Internally consistent with `governance/core/01-architecture.md`, `governance/core/02-folder-structure.md`, and `governance/core/03-deployment.md`
- Free of obsolete references (old paths, old route versions, retired modules)

Agents MUST remove stale statements when discovered in touched docs.

---

## 5. Codemap / Structure Summary Guidance

If codemap files exist or are requested, prefer this structure:

- system overview (backend/frontend boundaries)
- key entry points
- module/directory map
- permission boundaries
- data flow summary

Do not assume alternate architecture or deployment models unless explicitly present.

---

## 6. Documentation Completion Checklist

Before finalizing documentation work, confirm:

- changed behaviors are reflected in docs
- all referenced files/paths exist
- role and company-isolation rules are correctly described
- deployment URLs/paths match `governance/core/03-deployment.md`
- no contradictory guidance remains in `.github` governance files

---

## 7. Change Control

Documentation governance changes require explicit edits to this file.
Until modified, these rules are binding.
