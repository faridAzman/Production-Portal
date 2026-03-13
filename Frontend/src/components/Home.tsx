import { useState, useEffect, useCallback } from 'react';
import type { ActivityLogResponse, ActivityLogEntry } from '../services/dashboardApi';

interface PublicHoliday {
  id: number;
  holidayDate: string;
  holidayName: string;
  country: string;
  state?: string;
  isRecurring: boolean;
}

const Home = ({ token }: { token: string }) => {
  const [holidays, setHolidays] = useState<PublicHoliday[]>([]);
  const [activityLog, setActivityLog] = useState<ActivityLogResponse | null>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activityPage, setActivityPage] = useState(1);
  const pageSize = 5;

  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  const fetchHomeData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch holidays for the current month's year
      const year = currentMonth.getFullYear();
      const holidaysResponse = await fetch(
        `${API_BASE_URL}/dashboard/public-holidays?year=${year}&country=Malaysia`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (holidaysResponse.ok) {
        const holidaysData = await holidaysResponse.json();
        setHolidays(holidaysData);
      }
    } catch (err) {
      console.error('Error fetching home data:', err);
      setError('Failed to load some data');
    } finally {
      setLoading(false);
    }
  }, [token, API_BASE_URL, currentMonth]);

  const fetchActivityLog = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: activityPage.toString(),
        pageSize: pageSize.toString(),
      });

      const response = await fetch(`${API_BASE_URL}/dashboard/activity-log?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data: ActivityLogResponse = await response.json();
        setActivityLog(data);
      }
    } catch (err) {
      console.error('Error fetching activity log:', err);
    }
  }, [activityPage, token, API_BASE_URL, pageSize]);

  useEffect(() => {
    fetchHomeData();
  }, [fetchHomeData]);

  useEffect(() => {
    fetchActivityLog();
  }, [fetchActivityLog]);

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const isHoliday = (day: number): PublicHoliday | undefined => {
    const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return holidays.find((h) => h.holidayDate.startsWith(dateStr));
  };

  const previousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  };

  const monthName = currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const daysInMonth = getDaysInMonth(currentMonth);
  const firstDay = getFirstDayOfMonth(currentMonth);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const emptyDays = Array.from({ length: firstDay }, (_, i) => i);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">Home</h1>
        <p className="text-sm text-gray-600 mt-1">Here's your dashboard overview</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Calendar Section */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow p-6 h-full">
            <div className="mb-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">{monthName}</h2>
                <div className="flex gap-2">
                  <button
                    onClick={previousMonth}
                    className="p-1 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded"
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <button
                    onClick={nextMonth}
                    className="p-1 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded"
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-1 mb-4">
                {/* Day headers */}
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                  <div key={day} className="text-center text-xs font-semibold text-gray-500 py-2">
                    {day}
                  </div>
                ))}
                {/* Empty cells */}
                {emptyDays.map((i) => (
                  <div key={`empty-${i}`} className="h-8"></div>
                ))}
                {/* Days */}
                {days.map((day) => {
                  const holiday = isHoliday(day);
                  const isToday =
                    day === new Date().getDate() &&
                    currentMonth.getMonth() === new Date().getMonth() &&
                    currentMonth.getFullYear() === new Date().getFullYear();

                  return (
                    <div
                      key={day}
                      className={`h-8 flex items-center justify-center text-xs font-medium rounded ${
                        isToday
                          ? 'bg-indigo-600 text-white'
                          : holiday
                            ? 'bg-red-100 text-red-700 font-semibold'
                            : 'text-gray-700 hover:bg-gray-100'
                      }`}
                      title={holiday ? holiday.holidayName : undefined}
                    >
                      {day}
                    </div>
                  );
                })}
              </div>

              {/* Holiday Legend */}
              {holidays.length > 0 && (
                <div className="border-t pt-4">
                  <h3 className="text-xs font-semibold text-gray-600 mb-2">Upcoming Holidays</h3>
                  <div className="space-y-2 max-h-40 overflow-y-auto text-xs">
                    {holidays
                      .filter((h) => new Date(h.holidayDate) >= currentMonth)
                      .slice(0, 5)
                      .map((holiday) => (
                        <div key={holiday.id} className="flex items-start gap-2">
                          <div className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0 mt-1"></div>
                          <div className="flex-1 min-w-0">
                            <p className="text-gray-700 truncate">{holiday.holidayName}</p>
                            <p className="text-gray-500 text-xs">
                              {new Date(holiday.holidayDate).toLocaleDateString('en-GB', { 
                                day: '2-digit', 
                                month: '2-digit', 
                                year: 'numeric' 
                              })}
                            </p>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Holiday List Section */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow p-6 h-full">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Public Holidays</h2>
            {holidays.length > 0 ? (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {holidays
                  .sort((a, b) => new Date(a.holidayDate).getTime() - new Date(b.holidayDate).getTime())
                  .map((holiday) => (
                    <div key={holiday.id} className="flex items-start gap-3 pb-3 border-b border-gray-100 last:border-b-0">
                      <div className="w-3 h-3 rounded-full bg-red-500 flex-shrink-0 mt-1"></div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">{holiday.holidayName}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {new Date(holiday.holidayDate).toLocaleDateString('en-GB', { 
                            weekday: 'short', 
                            year: 'numeric', 
                            month: 'short', 
                            day: 'numeric' 
                          })}
                        </p>
                        {holiday.country && (
                          <p className="text-xs text-gray-400 mt-0.5">{holiday.country}{holiday.state ? ` - ${holiday.state}` : ''}</p>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-sm text-gray-600 text-center py-4">No holidays available</p>
            )}
          </div>
        </div>
      </div>

      {/* Activity Log Section - Hidden */}
      <div className="bg-white rounded-lg shadow hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Recent Activity</h2>
              <p className="text-sm text-gray-600">Latest system activities</p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Timestamp
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Action
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Record Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {activityLog && activityLog.items.length > 0 ? (
                activityLog.items.map((activity: ActivityLogEntry) => (
                  <tr key={activity.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {new Date(activity.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {activity.userName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      <span className="px-2 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-medium">
                        {activity.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {activity.recordType}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">
                      {activity.details || '-'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-600">
                    No activities found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {activityLog && activityLog.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Page {activityLog.page} of {activityLog.totalPages} ({activityLog.totalCount} total activities)
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setActivityPage(Math.max(1, activityPage - 1))}
                disabled={activityPage === 1}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setActivityPage(Math.min(activityLog.totalPages, activityPage + 1))}
                disabled={activityPage === activityLog.totalPages}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
