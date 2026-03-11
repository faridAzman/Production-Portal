# Production Lot Module Design

Date: 2026-03-10

## Scope

- Add a new Production Lot module without modifying Inventory Plan.
- Make the list page the primary screen.
- Open the entry page by clicking a row in the list.
- Track lot number, oil, FGS, tank, quantity, lab dates, test results, production dates, status, bypass QA, and shipment line details.

## Frontend Design

- Route `/ProductionLot` is the primary module screen for the new Production Lot module.
- Entry mode opens inside the same module route by using query string state such as `id` for edit and `mode=new` for create.
- The list page supports filtering, paging, and row click navigation to edit.
- The entry page follows a data-entry layout with grouped sections instead of a dashboard-style landing page.
- Tank, Oil Code, Product Code, and Shipment No use inline-search dropdowns instead of native datalists/selects.
- Oil Name and Product Name are read-only display fields populated from the selected code lookup values.

## Backend Design

- Add a `ProductionLotController` with paged list, detail, create, update, and lookup endpoints.
- Validate all required fields, date ordering, status rules, and lot uniqueness server-side.
- Keep read endpoints on `AsNoTracking()` and log list/create/update actions.
- Rack locations are generated from a backend JSON config definition and exposed through the lookup endpoint.
- Shipment number suggestions come from `cv_OM_ShipmentSchedule` using distinct `ContractNbr` and `ProductAlias` rows filtered to current or future `ClosingTime` and excluding `FC%` contracts.
- Shipment quantity lookup is read from `cv_OM_ShipmentSchedule` and allocation persistence is handled through shipment header plus shipment location child tables.

## Database Design

- `PR_ProductionLot` stores the production lot transaction record.
- `PR_ProductionLotShipment` stores one row per shipment allocation with quantity fields.
- `PR_ProductionLotShipmentLocation` stores selected locations under each shipment allocation.
- Oil lookups come from `cv_IV_ItemRegister_OIL`.
- Product lookups come from `cv_IV_ItemRegister_FGS`.
- Tank lookups come from `Stk_TankMaster` where `Active = 1`.
- Rack locations are defined in backend JSON config and persisted in `PR_ProductionLotLine`.
- Shipment numbers and `QtyShip` are sourced from `cv_OM_ShipmentSchedule`.
- Shipment allocations are persisted with `AllocatedQtyMt` and remaining balances are computed by the API.
- SQL creation is provided as a manual script only and is not applied by the application.

## Workflow

- Users land on the list page first.
- Users click a lot row to edit or choose `New Lot` to create a record.
- Saving a new header always stores the lot in `New` status.
- While a lot is `New`, line details stay disabled and users cannot add shipment lines.
- `Confirm` changes the lot status to `Confirm`, locks the header, and enables line maintenance.
- Save keeps the user on the entry page and refreshes shipment balances after successful allocation changes.
- Save and Close returns the user to the list.
- Close Lot saves the record with `Closed` status, locks line details, and returns to the list.

## Operational Notes

- Fresh databases should create the status constraint with `New`, `Confirm`, and `Closed` values.
- Existing databases should apply `Database/2026-03-11-production-lot-status-performance-update.sql` manually to remap legacy statuses and add the shipment allocation lookup index.