# Governance Index

This file is the master map for governance loading, precedence, and module routing.

## 1) Core Governance (Always Load)

Copilot Agent MUST load all files below before implementation:

1. `core/01-architecture.md`
2. `core/02-folder-structure.md`
3. `core/03-deployment.md`
4. `core/04-testing-policy.md`
5. `core/05-planner.md`
6. `core/06-code-reviewer.md`
7. `core/07-security-architect.md`
8. `core/08-performance-auditor.md`
9. `core/09-doc-updater.md`
10. `core/10-permission-tooltip-standard.md`
11. `core/11-api-security-and-contracts.md`
12. `core/12-code-style-and-error-handling.md`
13. `core/13-data-lifecycle-and-operations.md`

## 2) Precedence Order

Apply this order strictly:

1. Core files (`core/01` through `core/13`, in numeric order)
2. Module contracts under `modules/**/permissions.md` (when applicable)
3. Explicit user instruction in current prompt
4. Copilot defaults

If a lower-priority instruction conflicts with a higher-priority governance rule, the higher-priority rule wins.

## 3) Module Contracts (Conditional)

Module contracts are future-ready and loaded only when touching that module's screens, routes, API endpoints, or business actions.

Current status:

- No active module permission contracts are registered yet.
- Use `modules/_template/module-permissions-template.md` when adding the first module.

## 4) Module Trigger Rule

When a task targets a specific module, load:

- all core governance files, plus
- that module's `modules/<module-name>/permissions.md`.

## 5) New Module Registration Procedure

For every new module contract:

1. Create `modules/<module-name>/permissions.md` from the template.
2. Register the module in this file (Section 3).
3. Add module trigger examples in this file (Section 4).
4. Keep backend authorization as the source of truth.

## 6) Menu Rule

For menu-enabled pages:

- Provide route path only for Menu Management.
- Assume menu registration is user-managed in the SQL menu table.
- Do not auto-insert menu records unless explicitly instructed.

## 7) Change Control

- Governance files are binding contracts.
- Any governance update must be made in markdown.
- Record governance changes in `governance/changelog.md`.
