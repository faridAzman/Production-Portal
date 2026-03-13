import { ActivityLogTable } from "./ActivityLogTable";
import { Pagination } from "./Pagination";
import type { ActivityLogResponse } from "../services/dashboardApi";

interface ActivityLogSectionProps {
  data: ActivityLogResponse | null;
  loading?: boolean;
  error?: string | null;
  page: number;
  onPageChange: (page: number) => void;
}

export function ActivityLogSection({
  data,
  loading = false,
  error,
  page,
  onPageChange,
}: ActivityLogSectionProps) {
  if (error) {
    return (
      <div className="bg-white border border-red-200 rounded-lg p-6 shadow-sm">
        <p className="text-red-600 text-center">Failed to load activity log: {error}</p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-indigo-200 rounded-lg shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
      </div>

      <ActivityLogTable data={data?.items || []} loading={loading} />

      {data && data.totalPages > 1 && (
        <Pagination
          page={page}
          totalPages={data.totalPages}
          pageSize={data.pageSize}
          totalCount={data.totalCount}
          onPageChange={onPageChange}
        />
      )}

      {!loading && (!data || data.items.length === 0) && (
        <div className="text-center py-8 text-gray-500">
          <p>No recent activity</p>
        </div>
      )}
    </div>
  );
}
