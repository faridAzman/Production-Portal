# Production Lot Header Line Redesign

Date: 2026-03-11

## Scope

- Move shipment number and location out of the Production Lot header.
- Replace the flat shipment/location detail rows with shipment allocation headers and child location rows.
- Keep the UI behavior as one shipment per visible line with multiple locations grouped under that shipment.
- Support partial shipment allocation against a lot quantity without over-assignment.

## Data Model

- `PR_ProductionLot` remains the header table and keeps lot number, tank, oil, product, quantity, sample date, result date, lab, test method, results, production dates, bypass QA, and status.
- `PR_ProductionLotShipment` stores one row per lot and shipment number, including `QtyShip` and `AllocatedQtyMt`.
- `PR_ProductionLotShipmentLocation` stores one row per selected location under a shipment allocation.
- A unique constraint on `(ProductionLotID, ShipmentNo)` prevents duplicate shipment allocations for the same lot.
- A unique constraint on `(ProductionLotShipmentID, Location)` prevents duplicate locations under the same shipment allocation.

## API Contract

- Create and update requests send grouped shipment allocations with `AllocatedQtyMt` and selected locations.
- Read responses return shipment allocations with `QtyShip`, `AllocatedQtyMt`, and shipment remaining quantity.
- Lot responses expose computed lot allocated and remaining balances.
- Shipment filtering is performed through the shipment allocation table rather than string matching against the header.

## Frontend Design

- The entry screen shows a shipment-allocation editor where each shipment appears once and locations are managed inside that shipment line.
- Each shipment line displays shipment quantity, shipment remaining quantity, allocated quantity, and selected locations.
- The list screen renders grouped shipment lines and grouped locations derived from the line detail response.
- Product-based shipment filtering remains in place for the shipment picker.

## Migration Notes

- Fresh databases should use `Database/2026-03-10-production-lot-module.sql`.
- Existing databases should use `Database/2026-03-11-production-lot-header-line-refactor.sql` manually.
- The allocation refactor must be applied manually through a reviewed SQL script; the application does not modify schema automatically.
- Historical shipment/location records can be migrated structurally, but `AllocatedQtyMt` cannot be inferred from the old schema and must remain null or be backfilled manually.