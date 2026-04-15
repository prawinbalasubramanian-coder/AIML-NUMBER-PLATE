import { v } from "convex/values";
import { query, mutation, internalMutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";

export const list = query({
  args: {
    limit: v.optional(v.number()),
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 50;
    const records = await ctx.db.query("plateRecords").order("desc").take(limit);
    return records;
  },
});

export const getStats = query({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("plateRecords").collect();
    const total = all.length;
    const flagged = all.filter((r) => r.status === "flagged" || r.status === "stolen" || r.status === "wanted").length;
    const today = all.filter((r) => r._creationTime > Date.now() - 86400000).length;
    const avgConfidence =
      total > 0 ? Math.round(all.reduce((sum, r) => sum + r.confidence, 0) / total) : 0;

    const hourly: Record<string, number> = {};
    for (let i = 0; i < 24; i++) {
      hourly[`${i}:00`] = 0;
    }
    all
      .filter((r) => r._creationTime > Date.now() - 86400000)
      .forEach((r) => {
        const hour = new Date(r._creationTime).getHours();
        hourly[`${hour}:00`] = (hourly[`${hour}:00`] || 0) + 1;
      });

    const statusBreakdown = {
      clear: all.filter((r) => r.status === "clear").length,
      flagged: all.filter((r) => r.status === "flagged").length,
      stolen: all.filter((r) => r.status === "stolen").length,
      expired: all.filter((r) => r.status === "expired").length,
      wanted: all.filter((r) => r.status === "wanted").length,
    };

    return { total, flagged, today, avgConfidence, hourly, statusBreakdown };
  },
});

export const searchPlate = query({
  args: { query: v.string() },
  handler: async (ctx, args) => {
    if (!args.query.trim()) return [];
    return await ctx.db
      .query("plateRecords")
      .withSearchIndex("search_plate", (q) => q.search("plateText", args.query))
      .take(20);
  },
});

export const getAlerts = query({
  args: { unacknowledgedOnly: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    if (args.unacknowledgedOnly) {
      return await ctx.db
        .query("alerts")
        .withIndex("by_acknowledged", (q) => q.eq("acknowledged", false))
        .order("desc")
        .take(50);
    }
    return await ctx.db.query("alerts").order("desc").take(50);
  },
});

export const acknowledgeAlert = mutation({
  args: { alertId: v.id("alerts") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    await ctx.db.patch(args.alertId, {
      acknowledged: true,
      acknowledgedBy: userId ?? undefined,
      acknowledgedAt: Date.now(),
    });
  },
});

export const getWatchlist = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("watchlist")
      .withIndex("by_active", (q) => q.eq("active", true))
      .collect();
  },
});

export const addToWatchlist = mutation({
  args: {
    plateText: v.string(),
    reason: v.string(),
    severity: v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    return await ctx.db.insert("watchlist", {
      plateText: args.plateText.toUpperCase().trim(),
      reason: args.reason,
      severity: args.severity,
      addedBy: userId ?? undefined,
      active: true,
      notes: args.notes,
    });
  },
});

export const removeFromWatchlist = mutation({
  args: { watchlistId: v.id("watchlist") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.watchlistId, { active: false });
  },
});

export const getCameras = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("cameras").collect();
  },
});

export const insertPlateRecord = internalMutation({
  args: {
    plateText: v.string(),
    confidence: v.number(),
    imageStorageId: v.optional(v.id("_storage")),
    location: v.string(),
    cameraId: v.string(),
    vehicleType: v.optional(v.string()),
    vehicleColor: v.optional(v.string()),
    vehicleMake: v.optional(v.string()),
    status: v.union(
      v.literal("clear"),
      v.literal("flagged"),
      v.literal("stolen"),
      v.literal("expired"),
      v.literal("wanted")
    ),
    notes: v.optional(v.string()),
    userId: v.optional(v.id("users")),
    processingTimeMs: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const id = await ctx.db.insert("plateRecords", args);

    const watchlistEntry = await ctx.db
      .query("watchlist")
      .withIndex("by_plate", (q) => q.eq("plateText", args.plateText.toUpperCase()))
      .filter((q) => q.eq(q.field("active"), true))
      .first();

    if (watchlistEntry || args.status !== "clear") {
      const severity =
        args.status === "stolen" || args.status === "wanted"
          ? "critical"
          : args.status === "flagged"
          ? "high"
          : watchlistEntry?.severity === "high"
          ? "high"
          : "medium";

      await ctx.db.insert("alerts", {
        plateRecordId: id,
        plateText: args.plateText,
        alertType: watchlistEntry
          ? `Watchlist: ${watchlistEntry.reason}`
          : `Status: ${args.status}`,
        severity,
        acknowledged: false,
        location: args.location,
        cameraId: args.cameraId,
      });
    }

    return id;
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

export const submitManualScan = mutation({
  args: {
    imageStorageId: v.optional(v.id("_storage")),
    location: v.string(),
    cameraId: v.string(),
    manualPlateText: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    const existing = await ctx.db
      .query("cameras")
      .withIndex("by_camera_id", (q) => q.eq("cameraId", args.cameraId))
      .first();
    if (!existing) {
      await ctx.db.insert("cameras", {
        cameraId: args.cameraId,
        name: `Camera ${args.cameraId}`,
        location: args.location,
        status: "online",
        type: "fixed",
        lastSeen: Date.now(),
        totalCaptures: 1,
      });
    } else {
      await ctx.db.patch(existing._id, {
        lastSeen: Date.now(),
        totalCaptures: existing.totalCaptures + 1,
      });
    }
    return { userId, imageStorageId: args.imageStorageId };
  },
});

export const seedDemoData = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("plateRecords").take(1);
    if (existing.length > 0) return "already seeded";

    const cameras = [
      { cameraId: "CAM-001", name: "Main Gate", location: "North Entrance", status: "online" as const, type: "fixed" as const },
      { cameraId: "CAM-002", name: "Highway A1", location: "Highway A1 KM 42", status: "online" as const, type: "ptz" as const },
      { cameraId: "CAM-003", name: "Parking Lot B", location: "City Center Parking", status: "online" as const, type: "fixed" as const },
      { cameraId: "CAM-004", name: "Mobile Unit 1", location: "Downtown Patrol", status: "online" as const, type: "mobile" as const },
    ];
    for (const cam of cameras) {
      await ctx.db.insert("cameras", { ...cam, lastSeen: Date.now(), totalCaptures: 0 });
    }

    const plates = [
      { plateText: "ABC-1234", confidence: 97, location: "North Entrance", cameraId: "CAM-001", vehicleType: "Sedan", vehicleColor: "Black", vehicleMake: "Toyota", status: "clear" as const },
      { plateText: "XYZ-9876", confidence: 94, location: "Highway A1 KM 42", cameraId: "CAM-002", vehicleType: "SUV", vehicleColor: "White", vehicleMake: "BMW", status: "flagged" as const, notes: "Speeding violation" },
      { plateText: "DEF-5555", confidence: 99, location: "City Center Parking", cameraId: "CAM-003", vehicleType: "Truck", vehicleColor: "Red", vehicleMake: "Ford", status: "stolen" as const },
      { plateText: "GHI-2020", confidence: 88, location: "Downtown Patrol", cameraId: "CAM-004", vehicleType: "Hatchback", vehicleColor: "Blue", vehicleMake: "Honda", status: "clear" as const },
      { plateText: "JKL-7777", confidence: 92, location: "North Entrance", cameraId: "CAM-001", vehicleType: "Sedan", vehicleColor: "Silver", vehicleMake: "Mercedes", status: "wanted" as const },
      { plateText: "MNO-3344", confidence: 96, location: "Highway A1 KM 42", cameraId: "CAM-002", vehicleType: "Van", vehicleColor: "Gray", vehicleMake: "Volkswagen", status: "expired" as const },
      { plateText: "PQR-1122", confidence: 91, location: "City Center Parking", cameraId: "CAM-003", vehicleType: "Sedan", vehicleColor: "Green", vehicleMake: "Hyundai", status: "clear" as const },
      { plateText: "STU-8899", confidence: 85, location: "Downtown Patrol", cameraId: "CAM-004", vehicleType: "Motorcycle", vehicleColor: "Black", vehicleMake: "Yamaha", status: "clear" as const },
    ];

    for (const plate of plates) {
      const id = await ctx.db.insert("plateRecords", {
        ...plate,
        processingTimeMs: Math.floor(Math.random() * 200) + 50,
      });
      if (plate.status !== "clear") {
        await ctx.db.insert("alerts", {
          plateRecordId: id,
          plateText: plate.plateText,
          alertType: `Status: ${plate.status}`,
          severity: plate.status === "stolen" || plate.status === "wanted" ? "critical" : "high",
          acknowledged: false,
          location: plate.location,
          cameraId: plate.cameraId,
        });
      }
    }

    await ctx.db.insert("watchlist", {
      plateText: "XYZ-9876",
      reason: "Repeated traffic violations",
      severity: "medium",
      active: true,
    });
    await ctx.db.insert("watchlist", {
      plateText: "DEF-5555",
      reason: "Reported stolen vehicle",
      severity: "high",
      active: true,
    });

    return "seeded";
  },
});
