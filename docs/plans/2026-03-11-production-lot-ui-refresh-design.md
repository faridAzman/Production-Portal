# Production Lot UI Refresh Design

## Goal

Improve readability and usability of the Production Lot list and entry screens by replacing the flat white presentation with a denser operations-style layout, smaller typography, clearer hierarchy, and stronger surface contrast.

## Approved Direction

- Neutral slate workspace with soft blue accents
- Compact controls and tighter spacing for data-heavy workflows
- Distinct section surfaces instead of white-on-white stacking
- Better visual separation for summary, filters, table content, and form groups

## Scope

- Frontend-only refresh for the Production Lot module shell, list screen, and entry screen
- Preserve existing routes, API contracts, and save behavior
- Reuse existing shared input components where possible

## Design Decisions

### Module Shell

- Use a layered slate-to-sky background instead of a plain white canvas
- Reduce title scale and increase contextual metadata density
- Keep primary actions visible without oversized buttons

### List Screen

- Replace the flat top card with a compact command bar and summary chips
- Use tighter table spacing, darker header chrome, and softer row hover states
- Make filter and pagination controls more compact and visually consistent
- Restyle the filter drawer to match the new workspace surfaces

### Entry Screen

- Introduce a denser header with status and audit information
- Group form sections into stronger, tinted cards with smaller labels and controls
- Tighten shipment line cards and action bar spacing
- Maintain validation visibility and existing save flows

## Validation

- Build the frontend to confirm there are no TypeScript or bundling regressions
- Manually verify list loading, filter interaction, new entry, edit entry, and save actions