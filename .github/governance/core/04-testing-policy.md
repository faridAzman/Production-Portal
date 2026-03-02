# Testing Policy (Core, Generic)

This document defines mandatory testing expectations.

## 1) Scope

- Any non-trivial logic change should include validation through tests or targeted verification.
- Authentication, authorization, and data-write paths are high priority for testing.

## 2) Backend Expectations

- Prefer unit tests for business logic and validators.
- Add integration tests for endpoint behavior where auth/permissions/data integrity are involved.
- Keep tests deterministic and isolated from production resources.

## 3) Frontend Expectations

- Verify critical user flows (login/auth, guarded routes, data entry/edit flows).
- Add component-level tests where reusable logic is non-trivial.
- Validate loading/error/empty states for async views.

## 4) Tooling Guidance

- Use repository-standard tooling already present in the project.
- Do not introduce a new test framework unless explicitly requested.

## 5) Verification Rules

- Run the smallest relevant checks first, then broader checks when needed.
- Do not mark work complete if critical behavior is unverified.

## 6) Change Control

- Testing rules change only through explicit edits to this file.
