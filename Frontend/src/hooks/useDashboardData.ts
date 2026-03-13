import { useState, useEffect } from "react";
import {
  fetchKPIMetrics,
  fetchChartData,
  fetchActivityLog,
  type KPIMetrics,
  type ChartData,
  type ActivityLogResponse,
} from "../services/dashboardApi";

export interface DashboardData {
  kpi: KPIMetrics | null;
  chart: ChartData | null;
  activityLog: ActivityLogResponse | null;
}

export interface DashboardDataState {
  data: DashboardData;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export interface ActivityLogState {
  data: ActivityLogResponse | null;
  loading: boolean;
  error: string | null;
  page: number;
  pageSize: number;
  setPage: (page: number) => void;
  refetch: () => void;
}

/**
 * Hook for fetching KPI metrics and chart data
 */
export function useDashboardData(token: string): DashboardDataState {
  const [data, setData] = useState<DashboardData>({
    kpi: null,
    chart: null,
    activityLog: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = async () => {
    setLoading(true);
    setError(null);

    try {
      const [kpiData, chartData] = await Promise.all([
        fetchKPIMetrics(token),
        fetchChartData(token),
      ]);

      setData({
        ...data,
        kpi: kpiData,
        chart: chartData,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refetch();
  }, [token]);

  return { data, loading, error, refetch };
}

/**
 * Hook for fetching activity log with pagination
 */
export function useActivityLog(
  token: string,
  pageSize: number = 20
): ActivityLogState {
  const [data, setData] = useState<ActivityLogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const refetch = async () => {
    setLoading(true);
    setError(null);

    try {
      const logData = await fetchActivityLog(token, page, pageSize);
      setData(logData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load activity log");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refetch();
  }, [token, page, pageSize]);

  return { data, loading, error, page, pageSize, setPage, refetch };
}
