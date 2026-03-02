# <Module Name> Permission Contract

## Metadata

- module: `<module-name>`
- file: `modules/<module-name>/permissions.md`
- version: `1.0.0`
- applies_when:
  - Implementing or modifying `<module>` features
  - Adding/changing module endpoints
  - Creating/modifying module screens/components
  - Reviewing `<module>` related code

## Required Global Dependencies

This module contract is additive and MUST be applied together with all core governance files in `governance/core/`.

## MUST Enforce

- `<permission rule 1>`
- `<permission rule 2>`
- `<backend authorization check rule>`
- `<data isolation rule if any>`
- `<role/screen/action mapping>`
- `<elevated access behavior, if applicable>`

## MUST NOT

- `<prohibited action 1>`
- `<prohibited action 2>`
- `<frontend-only guard prohibition>`

## Backend Guarding Requirements

- Every mutating endpoint MUST enforce permission checks server-side.
- Frontend visibility/hiding/disable states MUST never be treated as authorization.
- Validate ownership/scope/company boundaries where applicable.

## Frontend Behavior Requirements

- Hide protected actions when the user lacks required permission.
- Apply mandatory permission tooltip UX per `core/10-permission-tooltip-standard.md`.
- Keep permission messaging aligned with backend authorization behavior.

## Testing Expectations

- Add or update unit/integration tests for positive and negative authorization paths.
- Verify no privilege escalation via direct API calls.
- Confirm screen-level visibility aligns with backend enforcement.

## Documentation Updates

- Update `governance/index.md` module map and trigger guide.
- Update relevant module docs when permission behavior changes.
- Append an entry in `governance/changelog.md`.
