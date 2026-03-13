import { KPICard } from "./KPICard";
import { BarChart3, TrendingUp, FileText, Users } from "lucide-react";

interface KPISectionProps {
  totalPositions: number;
  totalStockValue: number;
  recentEntries: number;
  activeUsers: number;
  loading?: boolean;
}

export function KPISection({
  totalPositions,
  totalStockValue,
  recentEntries,
  activeUsers,
  loading = false,
}: KPISectionProps) {
  const kpis = [
    {
      title: "Total Positions",
      value: totalPositions,
      icon: <BarChart3 className="w-6 h-6" />,
    },
    {
      title: "Total Stock Value",
      value: `$${totalStockValue.toLocaleString("en-US", { maximumFractionDigits: 2 })}`,
      icon: <TrendingUp className="w-6 h-6" />,
    },
    {
      title: "Recent Entries",
      value: recentEntries,
      icon: <FileText className="w-6 h-6" />,
    },
    {
      title: "Active Users",
      value: activeUsers,
      icon: <Users className="w-6 h-6" />,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((kpi) => (
        <KPICard
          key={kpi.title}
          title={kpi.title}
          value={kpi.value}
          icon={kpi.icon}
          loading={loading}
        />
      ))}
    </div>
  );
}
