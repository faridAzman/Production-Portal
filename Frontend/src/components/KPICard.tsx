import React from "react";

interface KPICardProps {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  loading?: boolean;
}

export function KPICard({ title, value, icon, loading = false }: KPICardProps) {
  return (
    <div className="relative bg-white border border-indigo-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden group">
      {/* Bottom accent bar */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 to-indigo-600"></div>

      {/* Header with icon */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600 mb-2">{title}</p>
          {loading ? (
            <div className="h-8 bg-gray-200 rounded animate-pulse w-24"></div>
          ) : (
            <p className="text-3xl font-bold text-gray-900">{value}</p>
          )}
        </div>
        <div className="ml-4 p-3 bg-indigo-50 rounded-lg text-indigo-600 flex-shrink-0 group-hover:bg-indigo-100 transition-colors duration-200">
          {icon}
        </div>
      </div>
    </div>
  );
}
