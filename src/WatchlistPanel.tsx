import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { toast } from "sonner";
import { Id } from "../convex/_generated/dataModel";

export default function WatchlistPanel() {
  const watchlist = useQuery(api.plates.getWatchlist);
  const addToWatchlist = useMutation(api.plates.addToWatchlist);
  const removeFromWatchlist = useMutation(api.plates.removeFromWatchlist);

  const [showForm, setShowForm] = useState(false);
  const [plateText, setPlateText] = useState("");
  const [reason, setReason] = useState("");
  const [severity, setSeverity] = useState<"low" | "medium" | "high">("medium");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plateText.trim() || !reason.trim()) return;
    setSubmitting(true);
    try {
      await addToWatchlist({ plateText, reason, severity, notes: notes || undefined });
      toast.success(`${plateText.toUpperCase()} added to watchlist`);
      setPlateText(""); setReason(""); setNotes(""); setShowForm(false);
    } catch {
      toast.error("Failed to add to watchlist");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (id: Id<"watchlist">, plate: string) => {
    await removeFromWatchlist({ watchlistId: id });
    toast.success(`${plate} removed from watchlist`);
  };

  const severityColors: Record<string, string> = {
    low: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    medium: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    high: "bg-red-500/20 text-red-400 border-red-500/30",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">Watchlist</h2>
          <p className="text-sm text-gray-500">{watchlist?.length ?? 0} active entries</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 hover:bg-blue-500 text-white text-sm px-4 py-2 rounded-lg transition-colors"
        >
          + Add Plate
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
          <h3 className="font-medium text-white">Add to Watchlist</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Plate Number *</label>
              <input
                type="text"
                value={plateText}
                onChange={(e) => setPlateText(e.target.value.toUpperCase())}
                placeholder="ABC-1234"
                required
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white font-mono text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Severity *</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as "low" | "medium" | "high")}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1.5">Reason *</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Stolen vehicle, Wanted suspect..."
              required
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1.5">Notes (optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-blue-500 focus:outline-none resize-none"
            />
          </div>
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm px-4 py-2 rounded-lg transition-colors"
            >
              {submitting ? "Adding..." : "Add to Watchlist"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm px-4 py-2 rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {watchlist?.map((entry) => (
          <div key={entry._id} className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="bg-gray-800 rounded-lg px-3 py-2 font-mono font-bold text-white tracking-wider text-lg">
                  {entry.plateText}
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium border capitalize ${severityColors[entry.severity]}`}>
                      {entry.severity}
                    </span>
                  </div>
                  <div className="text-sm text-gray-300">{entry.reason}</div>
                  {entry.notes && <div className="text-xs text-gray-500 mt-1">{entry.notes}</div>}
                  <div className="text-xs text-gray-600 mt-1">Added {new Date(entry._creationTime).toLocaleDateString()}</div>
                </div>
              </div>
              <button
                onClick={() => handleRemove(entry._id, entry.plateText)}
                className="flex-shrink-0 text-xs text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 px-3 py-1.5 rounded-lg transition-colors"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
        {(!watchlist || watchlist.length === 0) && (
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
            <div className="text-4xl mb-3">👁️</div>
            <div className="text-gray-400">Watchlist is empty</div>
            <div className="text-sm text-gray-600 mt-1">Add plates to monitor for automatic alerts</div>
          </div>
        )}
      </div>
    </div>
  );
}
