# Global Permission Tooltip Standard

This document standardizes how permission rules are explained in UI when a page displays permission guidance.

---

## 1. Scope

Use this contract when implementing permission information UI (tooltip/help text/info panel).

It applies to both screen-based and role-based permission models.

---

## 2. UX Requirement

- If a tooltip/info trigger is used, it should be visible and discoverable.
- Permission copy should clearly state:
  - What grants page access (screen code or role names)
  - What grants update/mutating actions
  - Any important exceptions
- Permission guidance text MUST match backend-enforced authorization behavior.

---

## 3. Content Rules by Permission Type

### 3.1 Screen-Based Pages

Tooltip MUST show:
- Relevant screen code(s)
- View requirement(s)
- Update requirement(s)
- Any OR/AND logic used for access

Example: A screen-based tooltip displaying the screen code, view requirement, and update requirement.

### 3.2 Role-Based Pages

Tooltip MUST show:
- Required role(s) to access the page
- Roles allowed to perform admin/mutating actions
- Company/entity isolation rule when applicable

Example: A role-based tooltip displaying which roles grant access and which grant admin/mutating privileges.

---

## 4. Enforcement Rules

- Frontend permission messaging is UX transparency only; backend authorization remains authoritative.
- Ambiguous or outdated permission messaging is a governance violation.

---

## 5. Review & Documentation Requirements

- During implementation planning and code review, this tooltip requirement MUST be checked.
- Permission contract docs (module-specific or global) MUST be updated when tooltip rules change.
