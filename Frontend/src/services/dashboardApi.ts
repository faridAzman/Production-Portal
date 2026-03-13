const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export interface KPIMetrics {
  totalPositions: number;
  totalStockValue: number;
  recentEntries: number;
  activeUsers: number;
}

export interface ChartDataPoint {
  name: string;
  value: number;
  percentage?: number;
}

export interface ChartData {
  distributionByCategory: ChartDataPoint[];
  stockByCategory: ChartDataPoint[];
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  userName: string;
  action: string;
  recordType: string;
  recordId: string;
  details?: string;
}

export interface ActivityLogResponse {
  items: ActivityLogEntry[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Fetch KPI metrics (aggregated data)
 */
export async function fetchKPIMetrics(token: string): Promise<KPIMetrics> {
  const response = await fetch(`${API_BASE_URL}/dashboard/metrics`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch KPI metrics: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Fetch chart data (distributioncategorical data)
 */
export async function fetchChartData(token: string): Promise<ChartData> {
  const response = await fetch(`${API_BASE_URL}/dashboard/chart-data`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch chart data: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Fetch activity log with pagination
 */
export async function fetchActivityLog(
  token: string,
  page: number = 1,
  pageSize: number = 20
): Promise<ActivityLogResponse> {
  const params = new URLSearchParams({
    page: page.toString(),
    pageSize: pageSize.toString(),
  });

  const response = await fetch(`${API_BASE_URL}/dashboard/activity-log?${params}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch activity log: ${response.statusText}`);
  }

  return response.json();
}
