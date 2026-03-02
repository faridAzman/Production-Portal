# Code Style and Error Handling Standards (Core, Generic)

> This document defines mandatory coding conventions and reliability rules for generated/modified code.

---

## 1. Naming Conventions

- Classes MUST use PascalCase.
- Variables MUST use camelCase.
- Interfaces MUST use `I` prefix (for example: `IUserAccessService`).
- Async methods MUST end with `Async`.

---

## 2. Async and Blocking Behavior

- Avoid `.Result` and `.Wait()` in async-capable code paths.
- Use `async/await` end-to-end where asynchronous flow is required.

---

## 3. API and UI Reliability Rules

- Return predictable error shapes/messages to clients.
- Keep user-facing error text safe and actionable.
- Avoid swallowing failures silently.

---

## 4. Exception Handling

- Empty catch blocks are forbidden.
- All catch blocks MUST either:
  - log structured error details, and
  - handle/rethrow in a controlled way.
- Internal stack traces MUST NOT be returned to clients.

---

## 5. Enforcement Notes

- These rules apply to backend, frontend TypeScript/JavaScript, and supporting scripts where applicable.
- If legacy code violates these rules, new or touched code MUST move toward compliance without unsafe broad rewrites.
