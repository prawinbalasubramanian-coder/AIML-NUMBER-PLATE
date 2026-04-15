import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { StatusBadge } from "./StatsPanel";

export default function RecordsTable() {
  const [search, setSearch] = useState("");
  const records = useQuery(api.plates.list, { limit: 100 });
  const searchResults = useQuery(api.plates.searchPlate, { query: search });

  const displayRecords = search.trim() ? searchResults : records;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">🔍</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value.toUpperCase())}
            placeholder="Search plate number..."
            className="w-full bg-gray-900 border border-gray-700 rounded-lg pl-9 pr-4 py-2.5 text-white text-sm focus:border-blue-500 focus:outline-none font-mono"
          />
        </div>
        <div className="text-sm text-gray-500">{displayRecords?.length ?? 0} records</div>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 bg-gray-950">
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Plate</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Vehicle</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Location</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Camera</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Confidence</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Status</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Time</th>
              </tr>
            </thead>
            <tbody>
              {displayRecords?.map((r) => (
                <tr key={r._id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                  <td className="px-4 py-3">
                    <span className="font-mono font-bold text-white bg-gray-800 px-2 py-1 rounded tracking-wider">
                      {r.plateText}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-gray-300">{r.vehicleMake ?? "—"} {r.vehicleType ?? ""}</div>
                    <div className="text-xs text-gray-500">{r.vehicleColor ?? "—"}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-400">{r.location}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-gray-800 text-gray-300 px-2 py-1 rounded font-mono">{r.cameraId}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-800 rounded-full h-1.5 w-16">
                        <div
                          className={`h-1.5 rounded-full ${r.confidence >= 90 ? "bg-green-500" : r.confidence >= 70 ? "bg-yellow-500" : "bg-red-500"}`}
                          style={{ width: `${r.confidence}%` }}
                        ></div>
                      </div>
                      <span className="text-gray-300 text-xs">{r.confidence}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">
                    {new Date(r._creationTime).toLocaleString()}
                  </td>
                </tr>
              ))}
              {(!displayRecords || displayRecords.length === 0) && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-500">
                    {search ? "No plates found matching your search" : "No records yet"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
