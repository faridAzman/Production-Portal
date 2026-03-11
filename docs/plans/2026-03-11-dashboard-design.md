# Dashboard Design — March 11, 2026

## Overview

Create a comprehensive dashboard for the Production Portal that displays key business metrics, visual analytics, and recent system activity. The dashboard uses a **Classic Grid Layout** approach with three primary sections: KPI Cards, Charts, and Activity Log.

## Architecture

The dashboard is a new main content section displayed at `/dashboard` route. It integrates with existing API endpoints to fetch data and uses the **Indigo SaaS theme** for visual consistency.

### Data Flow
- KPI Cards fetch aggregated counts and sums from API
- Charts pull historical/categorical data for visualizations
- Activity Log queries recent user actions with pagination

## Design Sections

### 1. KPI Cards (Top Row)

**Layout**: Responsive 4-column grid (stacks to 2 columns on tablet, 1 on mobile)

**Cards** (each with identical styling):
- **Total Positions**: Count of all oil position records
- **Total Stock Value**: Sum of stock values across all entries
- **Recent Entries**: Count of entries created in last 30 days
- **Active Users**: Count of unique users with actions this month

**Card Structure**:
- Large metric number (font-size: 28px, font-weight: 700)
- Card title (14px, font-weight: 600, text-gray-600)
- Lucide icon (24px, text-indigo-600)
- Light indigo background (#EEF2FF)
- Hover effect: shadow elevation, subtle scale
- Border: 1px indigo-200

### 2. Charts Section (Middle)

**Layout**: Two-column grid, equal width

**Left: Bar Chart** (Oil Position Distribution)
- X-axis: Categories (e.g., stock categories, product types)
- Y-axis: Count/Value
- Bars colored with indigo gradient (indigo-500 to indigo-700)
- Tooltip on hover showing exact values
- Title: "Oil Position Distribution"
- Library: recharts

**Right: Pie Chart** (Stock Distribution)
- Segments: Breakdown by stock category or status
- Legend: Positioned right with color keys
- Tooltip: Shows count and percentage on hover
- Title: "Stock Distribution"
- Color palette: Indigo theme colors
- Library: recharts

**Container**:
- White background with 1px indigo-200 border
- Rounded corners (8px)
- Padding: 20px
- Shadow: sm

### 3. Activity Log Table (Bottom)

**Columns**:
- Timestamp (ISO format, 48px width)
- User Name (text-gray-700, 120px)
- Action (badge style: "Created", "Updated", "Viewed")
- Record Type (Oil Position, Inventory Plan)
- Details (expandable row content)

**Features**:
- Displays last 20 records on load
- Pagination controls for older entries
- Expandable rows to show full details
- Alternating row backgrounds (white, indigo-25)
- On hover: row background shifts to indigo-50
- Responsive: table scrolls horizontally on mobile

**Container**:
- White background with 1px indigo-200 border
- Rounded corners (8px)
- Padding: 20px
- Title: "Recent Activity"

## Data Requirements

### API Endpoints Needed
1. `GET /api/dashboard/metrics` — Returns KPI aggregates
   - totalPositions: number
   - totalStockValue: decimal
   - recentEntries: number
   - activeUsers: number

2. `GET /api/dashboard/chart-data` — Returns chart data
   - distributionByCategory: { category, count }[]
   - stockByCategory: { category, value, percentage }[]

3. `GET /api/dashboard/activity-log?page=1&pageSize=20` — Returns activity records
   - id, timestamp, userName, action, recordType, recordId, details

### Fallback Strategy
- If API fails, display skeleton loaders for 2 seconds, then show empty state with "Unable to load data" message
- KPI cards show "—" if data unavailable
- Charts show "No data available" message
- Activity log shows empty table state

## Visual Design

### Color Palette (from Indigo SaaS theme)
- Background: #F9FAFB (gray-50)
- Card background: #FFFFFF (white)
- Accent: #6366F1 (indigo-600)
- Accent light: #EEF2FF (indigo-50)
- Text: #111827 (gray-900)
- Text secondary: #6B7280 (gray-500)

### Typography
- Headlines: Inter 18px, font-weight: 700
- Card titles: Inter 14px, font-weight: 600
- Body: Inter 14px, font-weight: 400
- Metrics: Inter 28px, font-weight: 700

### Spacing (8px base unit)
- Section gaps: 24px (3×8)
- Card gaps: 16px (2×8)
- Padding inside cards: 20px (2.5×8)
- Row height in tables: 48px (6×8)

## Component Structure

```
Dashboard/
├── KPISection
│   └── KPICard (×4)
├── ChartsSection
│   ├── BarChart
│   └── PieChart
└── ActivityLogSection
    ├── ActivityTable
    └── Pagination
```

## Responsive Behavior

- **Desktop (1024px+)**: Full 4-column KPI grid, 2-column chart layout
- **Tablet (768px-1023px)**: 2-column KPI grid, stacked charts
- **Mobile (<768px)**: 1-column KPI grid, full-width stacked sections, horizontal table scroll

## Success Criteria

✅ Dashboard loads within 2 seconds  
✅ All KPI metrics display correctly  
✅ Charts render with proper data  
✅ Activity log pagination works  
✅ Theme colors consistent with Indigo design  
✅ Responsive on mobile/tablet  
✅ Hover effects and interactions smooth

## Future Enhancements

- Date range filters for chart data
- Export dashboard as PDF
- Customizable KPI cards
- Real-time data updates with WebSocket
- Dashboard drill-down to detailed views
