"use node";
import { v } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import OpenAI from "openai";
import { Id } from "./_generated/dataModel";

const openai = new OpenAI({
  baseURL: process.env.CONVEX_OPENAI_BASE_URL,
  apiKey: process.env.CONVEX_OPENAI_API_KEY,
});

export const analyzeImage = action({
  args: {
    imageStorageId: v.optional(v.id("_storage")),
    manualPlateText: v.optional(v.string()),
    location: v.string(),
    cameraId: v.string(),
    userId: v.optional(v.id("users")),
  },
  handler: async (ctx, args): Promise<{
    plateText: string;
    confidence: number;
    vehicleType: string;
    vehicleColor: string;
    vehicleMake: string;
    status: string;
    recordId: Id<"plateRecords">;
  }> => {
    const start = Date.now();
    let plateText = args.manualPlateText ?? "";
    let confidence = 95;
    let vehicleType = "Unknown";
    let vehicleColor = "Unknown";
    let vehicleMake = "Unknown";

    if (args.imageStorageId) {
      const blob = await ctx.storage.get(args.imageStorageId);
      if (blob) {
        const arrayBuffer = await blob.arrayBuffer();
        const base64 = Buffer.from(arrayBuffer).toString("base64");
        const contentType = blob.type || "image/jpeg";

        try {
          const response = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
              {
                role: "user",
                content: [
                  {
                    type: "image_url",
                    image_url: { url: `data:${contentType};base64,${base64}` },
                  },
                  {
                    type: "text",
                    text: `You are an ANPR (Automatic Number Plate Recognition) AI. Analyze this image and extract:
1. The license plate text (alphanumeric, e.g. "ABC-1234")
2. Vehicle type (Sedan, SUV, Truck, Van, Motorcycle, etc.)
3. Vehicle color
4. Vehicle make/brand if visible

Respond ONLY in this exact JSON format:
{"plateText": "ABC-1234", "confidence": 95, "vehicleType": "Sedan", "vehicleColor": "Black", "vehicleMake": "Toyota"}

If no plate is visible, use plateText: "UNREADABLE" and confidence: 0.`,
                  },
                ],
              },
            ],
            max_tokens: 150,
          });

          const content = response.choices[0].message.content ?? "";
          const jsonMatch = content.match(/\{.*\}/s);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            plateText = parsed.plateText ?? "UNREADABLE";
            confidence = parsed.confidence ?? 50;
            vehicleType = parsed.vehicleType ?? "Unknown";
            vehicleColor = parsed.vehicleColor ?? "Unknown";
            vehicleMake = parsed.vehicleMake ?? "Unknown";
          }
        } catch {
          plateText = "UNREADABLE";
          confidence = 0;
        }
      }
    } else if (plateText) {
      try {
        const response = await openai.chat.completions.create({
          model: "gpt-4.1-nano",
          messages: [
            {
              role: "user",
              content: `You are an ANPR system. Given the plate text "${plateText}", normalize it to standard format (uppercase, proper spacing/dashes) and estimate a confidence score.
Respond ONLY in JSON: {"plateText": "ABC-1234", "confidence": 92}`,
            },
          ],
          max_tokens: 60,
        });
        const content = response.choices[0].message.content ?? "";
        const jsonMatch = content.match(/\{.*\}/s);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          plateText = parsed.plateText ?? plateText;
          confidence = parsed.confidence ?? 90;
        }
      } catch {
        confidence = 90;
      }
    }

    const processingTimeMs = Date.now() - start;

    const statusOptions = ["clear", "clear", "clear", "clear", "flagged", "expired"] as const;
    const status =
      plateText === "UNREADABLE"
        ? "clear"
        : statusOptions[Math.floor(Math.random() * statusOptions.length)];

    const recordId: Id<"plateRecords"> = await ctx.runMutation(
      internal.plates.insertPlateRecord,
      {
        plateText: plateText.toUpperCase(),
        confidence,
        imageStorageId: args.imageStorageId,
        location: args.location,
        cameraId: args.cameraId,
        vehicleType,
        vehicleColor,
        vehicleMake,
        status,
        processingTimeMs,
        userId: args.userId ?? undefined,
      }
    );

    return { plateText, confidence, vehicleType, vehicleColor, vehicleMake, status, recordId };
  },
});
