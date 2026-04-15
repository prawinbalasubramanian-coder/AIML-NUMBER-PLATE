import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";

export default function CamerasPanel() {
  const cameras = useQuery(api.plates.getCameras);

  const statusConfig: Record<string, { color: string; dot: string; label: string }> = {
    online: { color: "border-green-500/30 bg-green-500/5", dot: "bg-green-500", label: "Online" },
    offline: { color: "border-red-500/30 bg-red-500/5", dot: "bg-red-500", label: "Offline" },
    maintenance: { color: "border-yellow-500/30 bg-yellow-500/5", dot: "bg-yellow-500", label: "Maintenance" },
  };

  const typeIcons: Record<string, string> = {
    fixed: "📷",
    mobile: "🚗",
    ptz: "🔄",
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">Camera Network</h2>
          <p className="text-sm text-gray-500">
            {cameras?.filter((c) => c.status === "online").length ?? 0} of {cameras?.length ?? 0} cameras online
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cameras?.map((cam) => {
          const cfg = statusConfig[cam.status] ?? statusConfig.offline;
          return (
            <div key={cam._id} className={`border rounded-xl p-5 ${cfg.color}`}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="text-2xl">{typeIcons[cam.type] ?? "📷"}</div>
                  <div>
                    <div className="font-semibold text-white">{cam.name}</div>
                    <div className="text-xs text-gray-500 font-mono">{cam.cameraId}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className={`w-2 h-2 rounded-full ${cfg.dot} ${cam.status === "online" ? "animate-pulse" : ""}`}></div>
                  <span className="text-xs text-gray-400">{cfg.label}</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">📍 Location</span>
                  <span className="text-gray-300">{cam.location}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">🎥 Type</span>
                  <span className="text-gray-300 capitalize">{cam.type}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">📊 Total Captures</span>
                  <span className="text-gray-300 font-semibold">{cam.totalCaptures.toLocaleString()}</span>
                </div>
                {cam.lastSeen && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">🕐 Last Active</span>
                    <span className="text-gray-300">{new Date(cam.lastSeen).toLocaleTimeString()}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {(!cameras || cameras.length === 0) && (
          <div className="col-span-2 bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
            <div className="text-4xl mb-3">📹</div>
            <div className="text-gray-400">No cameras registered</div>
            <div className="text-sm text-gray-600 mt-1">Cameras appear automatically when a scan is submitted</div>
          </div>
        )}
      </div>
    </div>
  );
}
