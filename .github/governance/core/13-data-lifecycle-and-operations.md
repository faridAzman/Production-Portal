# Data Lifecycle and Operations Guardrails (Copilot-Enforced)

> This document defines mandatory operational rules for pagination, schema changes, caching lifecycle, background reliability, and SQL procedure documentation.

---

## 1. Pagination and Dataset Scope

- Pagination is mandatory for list endpoints.
- Default limit is `50`.
- Maximum limit is `200`.
- Do not load full datasets when not required.

---

## 2. Database Schema Change Control

- Never modify production schema directly.
- Never change database schema silently.
- If schema amendment is needed, provide SQL scripts for user approval and manual application.
- AI must not auto-apply production schema changes.
- Do not alter external ERP-owned schema/tables unless explicitly instructed.

---

## 3. Caching / Data Freshness Governance

- Any introduced cache MUST define explicit TTL.
- Any introduced cache MUST document invalidation rules.

---

## 4. Reliability Requirements

- Every background job MUST include failure tracking (error logs, retry policy and/or dead-letter/failure state as applicable).

---

## 5. Stored Procedure Documentation

- Stored procedures created or modified by a change MUST be documented (purpose, inputs, outputs, side effects, and permission expectations).

---

## 6. Enforcement Notes

- This file complements performance and security governance.
- If business requirements appear to conflict, default to safer data handling and request explicit approval before exception paths.
