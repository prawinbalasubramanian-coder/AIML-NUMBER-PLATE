import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import {
  AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

type Tab = "dashboard" | "scan" | "records" | "alerts" | "watchlist" | "cameras";

export default function StatsPanel({ onNavigate }: { onNavigate: (tab: Tab) => void }) {
  const stats = useQuery(api.plates.getStats);
  const records = useQuery(api.plates.list, { limit: 5 });
  const alerts = useQuery(api.plates.getAlerts, { unacknowledgedOnly: true });

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const hourlyData = Object.entries(stats.hourly).map(([hour, count]) => ({ hour, count }));
  const statusData = [
    { name: "Clear", value: stats.statusBreakdown.clear, color: "#22c55e" },
    { name: "Flagged", value: stats.statusBreakdown.flagged, color: "#f59e0b" },
    { name: "Stolen", value: stats.statusBreakdown.stolen, color: "#ef4444" },
    { name: "Expired", value: stats.statusBreakdown.expired, color: "#6b7280" },
    { name: "Wanted", value: stats.statusBreakdown.wanted, color: "#8b5cf6" },
  ].filter((d) => d.value > 0);

  const statCards = [
    { label: "Total Scans", value: stats.total.toLocaleString(), icon: "📋", color: "blue", sub: "All time" },
    { label: "Today's Scans", value: stats.today.toLocaleString(), icon: "📅", color: "green", sub: "Last 24 hours" },
    { label: "Flagged Vehicles", value: stats.flagged.toLocaleString(), icon: "🚨", color: "red", sub: "Requires attention" },
    { label: "Avg Confidence", value: `${stats.avgConfidence}%`, icon: "🎯", color: "purple", sub: "Recognition accuracy" },
  ];

  const colorMap: Record<string, string> = {
    blue: "border-blue-500/30 bg-blue-500/5",
    green: "border-green-500/30 bg-green-500/5",
    red: "border-red-500/30 bg-red-500/5",
    purple: "border-purple-500/30 bg-purple-500/5",
  };
  const textColorMap: Record<string, string> = {
    blue: "text-blue-400",
    green: "text-green-400",
    red: "text-red-400",
    purple: "text-purple-400",
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className={`border rounded-xl p-5 ${colorMap[card.color]}`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl">{card.icon}</span>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full bg-gray-800 ${textColorMap[card.color]}`}>
                {card.sub}
              </span>
            </div>
            <div className={`text-3xl font-bold mb-1 ${textColorMap[card.color]}`}>{card.value}</div>
            <div className="text-sm text-gray-400">{card.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Hourly Detection Activity (Last 24h)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={hourlyData}>
              <defs>
                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="hour" tick={{ fill: "#6b7280", fontSize: 10 }} interval={3} />
              <YAxis tick={{ fill: "#6b7280", fontSize: 10 }} />
              <Tooltip
                contentStyle={{ backgroundColor: "#111827", border: "1px solid #374151", borderRadius: "8px" }}
                labelStyle={{ color: "#9ca3af" }}
                itemStyle={{ color: "#60a5fa" }}
              />
              <Area type="monotone" dataKey="count" stroke="#3b82f6" fill="url(#colorCount)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Status Breakdown</h3>
          {statusData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" paddingAngle={3}>
                    {statusData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: "#111827", border: "1px solid #374151", borderRadius: "8px" }}
                    itemStyle={{ color: "#e5e7eb" }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {statusData.map((d) => (
                  <div key={d.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }}></div>
                      <span className="text-gray-400">{d.name}</span>
                    </div>
                    <span className="text-gray-300 font-medium">{d.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-40 text-gray-500 text-sm">No data yet</div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-300">Recent Detections</h3>
            <button onClick={() => onNavigate("records")} className="text-xs text-blue-400 hover:text-blue-300">View all →</button>
          </div>
          <div className="space-y-2">
            {records?.slice(0, 5).map((r) => (
              <div key={r._id} className="flex items-center justify-between py-2 border-b border-gray-800 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="bg-gray-800 rounded px-2 py-1 font-mono text-sm font-bold text-white tracking-wider">
                    {r.plateText}
                  </div>
                  <div>
                    <div className="text-xs text-gray-400">{r.location}</div>
                    <div className="text-xs text-gray-600">{r.vehicleType} · {r.vehicleColor}</div>
                  </div>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
            {(!records || records.length === 0) && (
              <div className="text-center text-gray-500 text-sm py-8">No records yet</div>
            )}
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-300">Active Alerts</h3>
            <button onClick={() => onNavigate("alerts")} className="text-xs text-blue-400 hover:text-blue-300">View all →</button>
          </div>
          <div className="space-y-2">
            {alerts?.slice(0, 5).map((a) => (
              <div key={a._id} className="flex items-center gap-3 py-2 border-b border-gray-800 last:border-0">
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                  a.severity === "critical" ? "bg-red-500 animate-pulse" :
                  a.severity === "high" ? "bg-orange-500" :
                  a.severity === "medium" ? "bg-yellow-500" : "bg-blue-500"
                }`}></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-white">{a.plateText}</span>
                    <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                      a.severity === "critical" ? "bg-red-500/20 text-red-400" :
                      a.severity === "high" ? "bg-orange-500/20 text-orange-400" :
                      "bg-yellow-500/20 text-yellow-400"
                    }`}>{a.severity.toUpperCase()}</span>
                  </div>
                  <div className="text-xs text-gray-500 truncate">{a.alertType} · {a.location}</div>
                </div>
              </div>
            ))}
            {(!alerts || alerts.length === 0) && (
              <div className="text-center text-gray-500 text-sm py-8">No active alerts</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    clear: "bg-green-500/20 text-green-400",
    flagged: "bg-yellow-500/20 text-yellow-400",
    stolen: "bg-red-500/20 text-red-400",
    expired: "bg-gray-500/20 text-gray-400",
    wanted: "bg-purple-500/20 text-purple-400",
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${map[status] ?? "bg-gray-700 text-gray-300"}`}>
      {status}
    </span>
  );
}
