import { memo } from "react";
import { KPISection } from "./KPISection";
import { ActivityLogSection } from "./ActivityLogSection";
import { useDashboardData, useActivityLog } from "../hooks/useDashboardData";

interface DashboardContentProps {
  token: string;
}

// Memoize sections to prevent re-renders during sidebar animation
const MemoizedKPISection = memo(KPISection);
const MemoizedActivityLogSection = memo(ActivityLogSection);

export function DashboardContent({ token }: DashboardContentProps) {
  const { data, loading, error } = useDashboardData(token);
  const { data: activityData, loading: activityLoading, error: activityError, page, setPage } = useActivityLog(token);

  return (
    <div className="space-y-6">
      {/* Error state for KPI/Chart data */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700 text-sm">
            <span className="font-semibold">Error:</span> {error}
          </p>
        </div>
      )}

      {/* KPI Cards Section */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Dashboard</h2>
        <MemoizedKPISection
          totalPositions={data.kpi?.totalPositions || 0}
          totalStockValue={data.kpi?.totalStockValue || 0}
          recentEntries={data.kpi?.recentEntries || 0}
          activeUsers={data.kpi?.activeUsers || 0}
          loading={loading}
        />
      </div>

      {/* Activity Log Section */}
      <MemoizedActivityLogSection
        data={activityData}
        loading={activityLoading}
        error={activityError}
        page={page}
        onPageChange={setPage}
      />
    </div>
  );
}
