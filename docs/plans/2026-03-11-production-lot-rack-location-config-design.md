# Production Lot Rack Location Config Design

Date: 2026-03-11

## Scope

- Move Production Lot rack locations out of hardcoded controller logic into backend JSON config.
- Generate rack locations for rack `493` and `551` from compact row and column definitions.
- Change the entry page location selector from a checkbox grid to a dropdown-style selector while preserving the existing API storage contract.

## Backend Design

- Add `Backend/ProductionPortalAPI/config.json` with a `ProductionLotRackLocations` section.
- Load the config with `reloadOnChange: true` so edits are picked up without rebuilding the API.
- Generate rack lookup options from rack code, row count, and column letters.
- Validate submitted locations against the current config-backed rack list and keep the `|` separated SQL storage model unchanged.

## Frontend Design

- Continue reading rack locations from `GET /api/ProductionLot/lookups`.
- Replace the large checkbox grid with a dropdown-style selector using the existing searchable multi-select control.
- Preserve multi-location support in the request payload so existing records and the database contract remain backward compatible.

## Operational Notes

- Config edits affect new lookup reads immediately after the file changes are detected by ASP.NET Core configuration reload.
- No schema change is required.