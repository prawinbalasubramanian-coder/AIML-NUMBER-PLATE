import { defineSchema, defineTable } from "convex/server";
import { authTables } from "@convex-dev/auth/server";
import { v } from "convex/values";

const applicationTables = {
  plateRecords: defineTable({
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
  })
    .index("by_plate", ["plateText"])
    .index("by_status", ["status"])
    .index("by_camera", ["cameraId"])
    .searchIndex("search_plate", { searchField: "plateText" }),

  watchlist: defineTable({
    plateText: v.string(),
    reason: v.string(),
    severity: v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
    addedBy: v.optional(v.id("users")),
    active: v.boolean(),
    notes: v.optional(v.string()),
  })
    .index("by_plate", ["plateText"])
    .index("by_active", ["active"]),

  cameras: defineTable({
    cameraId: v.string(),
    name: v.string(),
    location: v.string(),
    status: v.union(v.literal("online"), v.literal("offline"), v.literal("maintenance")),
    type: v.union(v.literal("fixed"), v.literal("mobile"), v.literal("ptz")),
    lastSeen: v.optional(v.number()),
    totalCaptures: v.number(),
  }).index("by_camera_id", ["cameraId"]),

  alerts: defineTable({
    plateRecordId: v.id("plateRecords"),
    plateText: v.string(),
    alertType: v.string(),
    severity: v.union(v.literal("low"), v.literal("medium"), v.literal("high"), v.literal("critical")),
    acknowledged: v.boolean(),
    acknowledgedBy: v.optional(v.id("users")),
    acknowledgedAt: v.optional(v.number()),
    location: v.string(),
    cameraId: v.string(),
  })
    .index("by_acknowledged", ["acknowledged"])
    .index("by_severity", ["severity"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
