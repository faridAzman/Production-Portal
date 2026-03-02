# API Security, Validation, and Contract Stability (Copilot-Enforced)

> This document defines mandatory API safety, validation, logging, and public contract protection rules.

---

## 1. Input Validation (Mandatory)

- All API inputs MUST be validated server-side.
- Reject nulls for required fields.
- Reject invalid formats (type, date/time, enum, identifier, etc.).
- Reject oversized payloads and over-limit inputs.
- Validation MUST be explicit and testable.

---

## 2. SQL Safety and Data Access

- Only parameterized queries are allowed.
- SQL string concatenation is forbidden.
- ORM is strongly preferred for all standard CRUD/data-access flows.
- If raw SQL is unavoidable, it MUST be parameterized, reviewed, and scoped minimally.

---

## 3. Error Handling and Client Safety

- Internal stack traces MUST NOT be exposed to API clients.
- API error responses must return sanitized, client-safe messages.
- Structured error logging is required for failures.

---

## 4. Logging Requirements for APIs

- Every API endpoint MUST include logging.
- Logs MUST be structured and correlate to request context when possible (request ID/trace ID/user/action).
- Logs MUST NOT include secrets, credentials, tokens, or sensitive PII.

---

## 5. Contract and Security Change Control

- AI MUST NOT rename or break public APIs without explicit approval.
- AI MUST NOT change authentication logic unless explicitly instructed.
- Breaking behavior changes require explicit approval and documentation updates.

## 6. Data Privacy Baseline

- Treat all business and operational data as private by default.
- Enforce permission checks for read and write endpoints.
- Do not expose internal-only fields unless explicitly required.

---

## 7. Enforcement Notes

- This contract complements and does not override higher-priority architecture, folder, deployment, and testing governance.
- If ambiguous, select the safer behavior that preserves backward compatibility and security.
