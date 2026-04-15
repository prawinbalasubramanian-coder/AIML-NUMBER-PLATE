import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { toast } from "sonner";
import { Id } from "../convex/_generated/dataModel";

export default function AlertsPanel() {
  const alerts = useQuery(api.plates.getAlerts, { unacknowledgedOnly: false });
  const acknowledgeAlert = useMutation(api.plates.acknowledgeAlert);

  const handleAck = async (alertId: Id<"alerts">) => {
    await acknowledgeAlert({ alertId });
    toast.success("Alert acknowledged");
  };

  const severityConfig: Record<string, { bg: string; text: string; border: string; dot: string }> = {
    critical: { bg: "bg-red-500/10", text: "text-red-400", border: "border-red-500/30", dot: "bg-red-500" },
    high: { bg: "bg-orange-500/10", text: "text-orange-400", border: "border-orange-500/30", dot: "bg-orange-500" },
    medium: { bg: "bg-yellow-500/10", text: "text-yellow-400", border: "border-yellow-500/30", dot: "bg-yellow-500" },
    low: { bg: "bg-blue-500/10", text: "text-blue-400", border: "border-blue-500/30", dot: "bg-blue-500" },
  };

  const unacked = alerts?.filter((a) => !a.acknowledged) ?? [];
  const acked = alerts?.filter((a) => a.acknowledged) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-4">
          <h2 className="text-base font-semibold text-white">Active Alerts</h2>
          {unacked.length > 0 && (
            <span className="bg-red-500 text-white text-xs rounded-full px-2 py-0.5">{unacked.length}</span>
          )}
        </div>
        {unacked.length === 0 ? (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
            <div className="text-4xl mb-3">✅</div>
            <div className="text-gray-400">No active alerts</div>
          </div>
        ) : (
          <div className="space-y-3">
            {unacked.map((alert) => {
              const cfg = severityConfig[alert.severity] ?? severityConfig.low;
              return (
                <div key={alert._id} className={`border rounded-xl p-4 ${cfg.bg} ${cfg.border}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className={`w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0 animate-pulse ${cfg.dot}`}></div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono font-bold text-white text-lg tracking-wider">{alert.plateText}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold uppercase ${cfg.bg} ${cfg.text} border ${cfg.border}`}>
                            {alert.severity}
                          </span>
                        </div>
                        <div className={`text-sm font-medium ${cfg.text} mb-1`}>{alert.alertType}</div>
                        <div className="text-xs text-gray-500">
                          📍 {alert.location} · 📹 {alert.cameraId} · {new Date(alert._creationTime).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleAck(alert._id)}
                      className="flex-shrink-0 bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white text-xs px-3 py-1.5 rounded-lg transition-colors"
                    >
                      Acknowledge
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {acked.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-gray-500 mb-4">Acknowledged ({acked.length})</h2>
          <div className="space-y-2">
            {acked.map((alert) => (
              <div key={alert._id} className="bg-gray-900 border border-gray-800 rounded-xl p-4 opacity-60">
                <div className="flex items-center gap-3">
                  <span className="text-green-500 text-sm">✓</span>
                  <span className="font-mono font-bold text-gray-400">{alert.plateText}</span>
                  <span className="text-xs text-gray-500">{alert.alertType}</span>
                  <span className="text-xs text-gray-600 ml-auto">{new Date(alert._creationTime).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
