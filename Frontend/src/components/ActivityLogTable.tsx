import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { ActivityLogEntry } from "../services/dashboardApi";

interface ActivityLogTableProps {
  data: ActivityLogEntry[];
  loading?: boolean;
}

export function ActivityLogTable({ data, loading = false }: ActivityLogTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getActionBadgeColor = (action: string) => {
    switch (action.toLowerCase()) {
      case "created":
        return "bg-green-100 text-green-800";
      case "updated":
        return "bg-blue-100 text-blue-800";
      case "deleted":
        return "bg-red-100 text-red-800";
      case "viewed":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-indigo-100 text-indigo-800";
    }
  };

  if (loading) {
    return (
      <div className="space-y-2">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-12 bg-gray-200 rounded animate-pulse"></div>
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <p>No recent activity</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider w-12"></th>
            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
              Timestamp
            </th>
            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
              User
            </th>
            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
              Action
            </th>
            <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
              Record Type
            </th>
          </tr>
        </thead>
        <tbody>
          {data.map((entry, index) => (
            <React.Fragment key={entry.id}>
              <tr
                className={`border-b border-gray-100 hover:bg-indigo-50 transition-colors cursor-pointer ${
                  index % 2 === 0 ? "bg-white" : "bg-gray-50"
                }`}
                onClick={() =>
                  setExpandedId(expandedId === entry.id ? null : entry.id)
                }
              >
                <td className="px-6 py-4 text-center">
                  {entry.details && (
                    <ChevronDown
                      className={`w-4 h-4 text-gray-400 transition-transform ${
                        expandedId === entry.id ? "rotate-180" : ""
                      }`}
                    />
                  )}
                </td>
                <td className="px-6 py-4 text-sm text-gray-900 whitespace-nowrap">
                  {formatTimestamp(entry.timestamp)}
                </td>
                <td className="px-6 py-4 text-sm text-gray-900">
                  {entry.userName}
                </td>
                <td className="px-6 py-4 text-sm">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getActionBadgeColor(
                      entry.action
                    )}`}
                  >
                    {entry.action}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-700">
                  {entry.recordType}
                </td>
              </tr>
              {expandedId === entry.id && entry.details && (
                <tr className="bg-indigo-25 border-b border-gray-100">
                  <td colSpan={5} className="px-6 py-4">
                    <div className="bg-white border border-indigo-200 rounded p-4">
                      <p className="text-sm text-gray-600">
                        <span className="font-semibold">Details:</span> {entry.details}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
