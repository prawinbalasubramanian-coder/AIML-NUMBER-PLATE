import { useState, useRef } from "react";
import { useMutation, useAction, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { toast } from "sonner";
import { StatusBadge } from "./StatsPanel";

type ScanResult = {
  plateText: string;
  confidence: number;
  vehicleType: string;
  vehicleColor: string;
  vehicleMake: string;
  status: string;
};

export default function ScanPanel() {
  const [mode, setMode] = useState<"upload" | "manual">("upload");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [manualPlate, setManualPlate] = useState("");
  const [location, setLocation] = useState("Main Gate");
  const [cameraId, setCameraId] = useState("CAM-001");
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const generateUploadUrl = useMutation(api.plates.generateUploadUrl);
  const submitManualScan = useMutation(api.plates.submitManualScan);
  const analyzeImage = useAction(api.aiScan.analyzeImage);
  const user = useQuery(api.auth.loggedInUser);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setResult(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setResult(null);
    }
  };

  const handleScan = async () => {
    if (mode === "upload" && !selectedFile) {
      toast.error("Please select an image first");
      return;
    }
    if (mode === "manual" && !manualPlate.trim()) {
      toast.error("Please enter a plate number");
      return;
    }

    setScanning(true);
    setResult(null);

    try {
      let imageStorageId = undefined;

      if (mode === "upload" && selectedFile) {
        const uploadUrl = await generateUploadUrl();
        const uploadRes = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": selectedFile.type },
          body: selectedFile,
        });
        const { storageId } = await uploadRes.json();
        imageStorageId = storageId;
      }

      await submitManualScan({ imageStorageId, location, cameraId, manualPlateText: manualPlate || undefined });

      const scanResult = await analyzeImage({
        imageStorageId,
        manualPlateText: mode === "manual" ? manualPlate : undefined,
        location,
        cameraId,
        userId: user?._id,
      });

      setResult(scanResult);

      if (scanResult.status === "stolen" || scanResult.status === "wanted") {
        toast.error(`🚨 ALERT: ${scanResult.plateText} is ${scanResult.status.toUpperCase()}!`);
      } else if (scanResult.status === "flagged") {
        toast.warning(`⚠️ Plate ${scanResult.plateText} is flagged`);
      } else {
        toast.success(`✅ Plate recognized: ${scanResult.plateText}`);
      }
    } catch (err) {
      toast.error("Scan failed. Please try again.");
      console.error(err);
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-white mb-1">Plate Scanner</h2>
        <p className="text-sm text-gray-400 mb-6">Upload an image or enter a plate number manually for AI-powered recognition</p>

        <div className="flex gap-2 mb-6">
          {(["upload", "manual"] as const).map((m) => (
            <button
              key={m}
              onClick={() => { setMode(m); setResult(null); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                mode === m ? "bg-blue-600 text-white" : "bg-gray-800 text-gray-400 hover:text-white"
              }`}
            >
              {m === "upload" ? "📷 Image Upload" : "⌨️ Manual Entry"}
            </button>
          ))}
        </div>

        {mode === "upload" && (
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-gray-700 rounded-xl p-8 text-center cursor-pointer hover:border-blue-500 transition-colors mb-4"
          >
            {previewUrl ? (
              <div className="relative">
                <img src={previewUrl} alt="Preview" className="max-h-64 mx-auto rounded-lg object-contain" />
                <div className="mt-3 text-sm text-gray-400">{selectedFile?.name}</div>
              </div>
            ) : (
              <div>
                <div className="text-4xl mb-3">📸</div>
                <div className="text-gray-300 font-medium mb-1">Drop image here or click to upload</div>
                <div className="text-sm text-gray-500">Supports JPG, PNG, WEBP · Max 10MB</div>
              </div>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
          </div>
        )}

        {mode === "manual" && (
          <div className="mb-4">
            <label className="block text-sm text-gray-400 mb-2">License Plate Number</label>
            <input
              type="text"
              value={manualPlate}
              onChange={(e) => setManualPlate(e.target.value.toUpperCase())}
              placeholder="e.g. ABC-1234"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white font-mono text-xl tracking-widest text-center focus:border-blue-500 focus:outline-none uppercase"
              maxLength={12}
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div>
            <label className="block text-sm text-gray-400 mb-2">Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">Camera ID</label>
            <select
              value={cameraId}
              onChange={(e) => setCameraId(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="CAM-001">CAM-001 · Main Gate</option>
              <option value="CAM-002">CAM-002 · Highway A1</option>
              <option value="CAM-003">CAM-003 · Parking Lot B</option>
              <option value="CAM-004">CAM-004 · Mobile Unit 1</option>
            </select>
          </div>
        </div>

        <button
          onClick={handleScan}
          disabled={scanning || (mode === "upload" && !selectedFile) || (mode === "manual" && !manualPlate.trim())}
          className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          {scanning ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              Analyzing with AI...
            </>
          ) : (
            <>🔍 Scan &amp; Recognize</>
          )}
        </button>
      </div>

      {result && (
        <div className={`border rounded-xl p-6 ${
          result.status === "stolen" || result.status === "wanted"
            ? "border-red-500/50 bg-red-500/5"
            : result.status === "flagged"
            ? "border-yellow-500/50 bg-yellow-500/5"
            : "border-green-500/50 bg-green-500/5"
        }`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Recognition Result</h3>
            <StatusBadge status={result.status} />
          </div>

          <div className="bg-gray-950 rounded-lg px-6 py-4 text-center mb-4">
            <div className="text-4xl font-bold font-mono tracking-widest text-white mb-1">
              {result.plateText}
            </div>
            <div className="text-sm text-gray-400">
              Confidence: <span className="text-blue-400 font-semibold">{result.confidence}%</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Vehicle Type", value: result.vehicleType },
              { label: "Color", value: result.vehicleColor },
              { label: "Make", value: result.vehicleMake },
            ].map((item) => (
              <div key={item.label} className="bg-gray-900 rounded-lg p-3 text-center">
                <div className="text-xs text-gray-500 mb-1">{item.label}</div>
                <div className="text-sm font-medium text-white">{item.value}</div>
              </div>
            ))}
          </div>

          {(result.status === "stolen" || result.status === "wanted") && (
            <div className="mt-4 bg-red-500/10 border border-red-500/30 rounded-lg p-3 flex items-center gap-2">
              <span className="text-red-400 text-lg">🚨</span>
              <div>
                <div className="text-red-400 font-semibold text-sm">CRITICAL ALERT</div>
                <div className="text-red-300 text-xs">This vehicle is {result.status}. Notify authorities immediately.</div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
