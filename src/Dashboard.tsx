import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignOutButton } from "./SignOutButton";
import StatsPanel from "./StatsPanel";
import RecordsTable from "./RecordsTable";
import ScanPanel from "./ScanPanel";
import AlertsPanel from "./AlertsPanel";
import WatchlistPanel from "./WatchlistPanel";
import CamerasPanel from "./CamerasPanel";

type Tab = "dashboard" | "scan" | "records" | "alerts" | "watchlist" | "cameras";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const alerts = useQuery(api.plates.getAlerts, { unacknowledgedOnly: true });
  const unreadCount = alerts?.length ?? 0;

  const navItems: { id: Tab; label: string; icon: string }[] = [
    { id: "dashboard", label: "Dashboard", icon: "📊" },
    { id: "scan", label: "Scan Plate", icon: "📷" },
    { id: "records", label: "Records", icon: "📋" },
    { id: "alerts", label: "Alerts", icon: "🚨" },
    { id: "watchlist", label: "Watchlist", icon: "👁️" },
    { id: "cameras", label: "Cameras", icon: "📹" },
  ];

  return (
    <div className="min-h-screen bg-gray-950 flex">
      <aside className="w-64 bg-gray-900 border-r border-gray-800 flex flex-col">
        <div className="p-5 border-b border-gray-800 flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </div>
          <div>
            <div className="font-bold text-white text-sm">ANPR<span className="text-blue-400">Vision</span></div>
            <div className="text-xs text-gray-500">v2.4.1 Enterprise</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors relative ${
                activeTab === item.id
                  ? "bg-blue-600 text-white"
                  : "text-gray-400 hover:bg-gray-800 hover:text-white"
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
              {item.id === "alerts" && unreadCount > 0 && (
                <span className="ml-auto bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-gray-800">
          <div className="flex items-center gap-2 px-3 py-2 mb-2">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            <span className="text-xs text-gray-400">System Online</span>
          </div>
          <SignOutButton />
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <header className="bg-gray-900 border-b border-gray-800 px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-white capitalize">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
            <p className="text-xs text-gray-500">
              {new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {unreadCount > 0 && (
              <button
                onClick={() => setActiveTab("alerts")}
                className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 px-3 py-1.5 rounded-lg text-sm hover:bg-red-500/20 transition-colors"
              >
                <span className="w-2 h-2 bg-red-400 rounded-full animate-pulse"></span>
                {unreadCount} Active Alert{unreadCount !== 1 ? "s" : ""}
              </button>
            )}
          </div>
        </header>

        <div className="p-6">
          {activeTab === "dashboard" && <StatsPanel onNavigate={setActiveTab} />}
          {activeTab === "scan" && <ScanPanel />}
          {activeTab === "records" && <RecordsTable />}
          {activeTab === "alerts" && <AlertsPanel />}
          {activeTab === "watchlist" && <WatchlistPanel />}
          {activeTab === "cameras" && <CamerasPanel />}
        </div>
      </main>
    </div>
  );
}
