# GitHub Copilot Agent — Governing Router

> This file is the entry-point contract for governance loading.
> Detailed rules are modularized under `.github/governance/`.

## Mandatory Load Sequence

Copilot Agent MUST load and comply with:

1. `.github/governance/index.md` (master map, precedence, and module routing)
2. All files listed under `core/` in that index (always load)
3. Relevant module contract(s) under `modules/**/permissions.md` only when touching those modules/screens

## Binding Authority

- Governance files are binding contracts.
- If there is any conflict between generated code and governance files, governance files always win.
- Core precedence and conflict resolution are defined in `.github/governance/index.md`.

## Module Scope Rule

Module-specific permission files apply only when implementing/reviewing their module screens, pages, endpoints, or business actions.

## Menu Rule

For menu-enabled pages, provide route path only for Menu Management and assume user-managed registration in the project's menu SQL table unless explicitly instructed otherwise.

## Change Control

- Keep this router concise.
- Add new module/screen rules under `.github/governance/modules/<module>/permissions.md`.
- Register every new module rule in `.github/governance/index.md`.
- Record governance changes in `.github/governance/changelog.md`.
