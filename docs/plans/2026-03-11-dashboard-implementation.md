# Dashboard Implementation Plan — March 11, 2026

## Overview
Implement the Classic Grid Dashboard with 3 sections: KPI Cards, Charts, and Activity Log. Estimated effort: 4-6 hours.

## Phase 1: Setup & Dependencies

### Task 1.1: Install Recharts
- library for bar and pie charts
- Lightweight, plays well with React
- Command: `npm install recharts`

### Task 1.2: Create Helper Components
- **DashboardMetricsAPI.ts** — API methods for fetching dashboard data
- **useDashboardData.ts** — Custom hook for data fetching with loading/error states

---

## Phase 2: KPI Cards Section

### Task 2.1: Create KPICard Component
File: `src/components/KPICard.tsx`
- Props: title, value, icon, loading state
- Styling: Light indigo background, hover effects, responsive
- Display placeholder while loading

### Task 2.2: Create KPISection Component
File: `src/components/KPISection.tsx`
- Fetches KPI data from API
- Renders 4 KPICard components in grid
- Error handling: shows "Unable to load" if API fails
- Responsive: 4 cols → 2 cols → 1 col

---

## Phase 3: Charts Section

### Task 3.1: Create BarChart Component
File: `src/components/BarChartSection.tsx`
- Uses Recharts BarChart
- X-axis: categories
- Y-axis: counts/values
- Indigo colors (indigo-500 to indigo-700)
- Tooltip with values
- Loading skeleton

### Task 3.2: Create PieChart Component
File: `src/components/PieChartSection.tsx`
- Uses Recharts PieChart
- Legend on right side
- Hover shows percentage
- Indigo color palette
- Loading skeleton

### Task 3.3: Create ChartsSection Container
File: `src/components/ChartsSection.tsx`
- Two-column grid layout
- Renders BarChart and PieChart side-by-side
- Responsive: stacks on tablet, full-width on mobile

---

## Phase 4: Activity Log Section

### Task 4.1: Create ActivityLogTable Component
File: `src/components/ActivityLogTable.tsx`
- Table with columns: Timestamp, User, Action, Record Type
- Expandable rows for details
- Alternating row colors
- Hover effects

### Task 4.2: Create Pagination Component
File: `src/components/Pagination.tsx`
- Previous/Next buttons
- Page indicator (e.g., "Page 1 of 5")
- Disabled states for first/last page

### Task 4.3: Create ActivityLogSection Container
File: `src/components/ActivityLogSection.tsx`
- Fetches activity log with pagination
- Renders ActivityLogTable + Pagination
- Loading state with skeleton rows

---

## Phase 5: Dashboard Integration

### Task 5.1: Create Main Dashboard Content Component
File: `src/components/DashboardContent.tsx`
- Imports KPISection, ChartsSection, ActivityLogSection
- Renders in vertical stack (3-section grid)
- CSS grid layout with gaps
- Responsive container

### Task 5.2: Update Dashboard.tsx
- Add DashboardContent to main dashboard route
- Wrap in existing sidebar/layout
- Ensure proper responsiveness

---

## Phase 6: API Implementation (Backend)

### Task 6.1: Create Dashboard Controller Endpoints
File: `Backend/ProductionPortalAPI/Controllers/DashboardController.cs`

**Endpoints**:
1. `GET /api/dashboard/metrics`
   - Returns: totalPositions, totalStockValue, recentEntries, activeUsers

2. `GET /api/dashboard/chart-data`
   - Returns: distributionByCategory[], stockByCategory[]

3. `GET /api/dashboard/activity-log?page=1&pageSize=20`
   - Returns: paginated activity records

### Task 6.2: Create Dashboard Service
File: `Backend/ProductionPortalAPI/Services/DashboardService.cs`
- Business logic for calculations
- Database queries for metrics/activity
- Caching strategy (optional, for performance)

---

## Phase 7: Styling & Responsive Design

### Task 7.1: Add Tailwind Utilities
- Ensure `.grid`, `.gap-*`, responsive breakpoints work
- Use existing Indigo tokens from index.css

### Task 7.2: Test Responsive Layouts
- Desktop: 1024px+
- Tablet: 768px-1023px
- Mobile: <768px

---

## Phase 8: Testing & Validation

### Task 8.1: Manual Testing
- Load dashboard and verify all sections render
- Check KPI values match expected data
- Interact with charts (hover, click)
- Test activity log pagination
- Validate responsive behavior on mobile/tablet

### Task 8.2: Error Scenario Testing
- Simulate API failures, check error handling
- Test loading states
- Verify fallback UI displays correctly

---

## Implementation Sequence

```
[Phase 1: Setup] 
    ↓
[Phase 2: KPI Cards] → [Phase 3: Charts] → [Phase 4: Activity Log] (parallel possible)
    ↓
[Phase 5: Dashboard Integration]
    ↓
[Phase 6: API Implementation] (parallel with frontend)
    ↓
[Phase 7: Styling & Responsive]
    ↓
[Phase 8: Testing & Validation]
```

## Files to Create/Modify

### New Files
- `src/components/KPICard.tsx`
- `src/components/KPISection.tsx`
- `src/components/BarChartSection.tsx`
- `src/components/PieChartSection.tsx`
- `src/components/ChartsSection.tsx`
- `src/components/ActivityLogTable.tsx`
- `src/components/Pagination.tsx`
- `src/components/ActivityLogSection.tsx`
- `src/components/DashboardContent.tsx`
- `src/services/dashboardApi.ts`
- `src/hooks/useDashboardData.ts`
- `Backend/ProductionPortalAPI/Controllers/DashboardController.cs`
- `Backend/ProductionPortalAPI/Services/DashboardService.cs`

### Modified Files
- `src/components/Dashboard.tsx` — Add DashboardContent to route

---

## Success Metrics

✅ Dashboard page loads in under 2 seconds  
✅ All 4 KPI cards display with correct values  
✅ Bar chart and pie chart render properly  
✅ Activity log shows 20 recent records with pagination  
✅ Responsive design works on mobile/tablet/desktop  
✅ Error states handled gracefully  
✅ No console errors or warnings  

---

## Dependencies

- **recharts** ^2.10.0
- **lucide-react** (already installed, for icons)
- Existing API infrastructure
- Tailwind CSS (already configured)
