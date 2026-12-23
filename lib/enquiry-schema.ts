import { z } from "zod";

export const enquirySchema = z.object({
  audience: z.string().min(1).max(100),
  material: z.string().min(1).max(120),
  stoneName: z.string().max(180).optional().default(""),
  colour: z.string().min(1).max(100),
  application: z.string().min(1).max(120),
  areas: z.array(z.object({
    id: z.string().min(1).max(100),
    application: z.string().min(1).max(120),
    material: z.string().min(1).max(120),
    stoneName: z.string().max(180),
    colour: z.string().min(1).max(100),
    finish: z.string().min(1).max(100),
    area: z.string().max(40),
    unit: z.enum(["sqft", "sqm"]),
    notes: z.string().max(300).optional().default(""),
  }).strict()).max(12).optional(),
  area: z.string().max(40).optional(),
  unit: z.enum(["sqft", "sqm"]),
  waste: z.number().min(0).max(20),
  supplyFormat: z.string().min(1).max(100),
  thickness: z.string().min(1).max(80),
  resinTreatment: z.string().max(120).optional().default("Not provided"),
  resinProcess: z.string().max(120).optional(),
  finish: z.string().min(1).max(100),
  sizePreset: z.string().min(1).max(120),
  customLength: z.string().max(30).optional(),
  customWidth: z.string().max(30).optional(),
  pieceQuantity: z.string().max(100).optional(),
  destination: z.string().min(1).max(100),
  timeline: z.string().max(100).optional(),
  name: z.string().trim().min(1).max(120),
  company: z.string().max(180).optional(),
  phone: z.string().max(60).optional(),
  email: z.string().trim().email().max(254).optional().or(z.literal("")),
  projectLocation: z.string().max(180).optional(),
  notes: z.string().max(3000).optional(),
  measuredArea: z.number().positive().max(1_000_000_000).nullable().optional(),
  measuredUnit: z.enum(["sqft", "sqm"]).optional(),
  measuredAreaSqft: z.number().positive().max(1_000_000_000).nullable().optional(),
  wastagePercent: z.number().min(0).max(20).optional(),
  estimatedOrderAreaSqft: z.number().positive().max(1_000_000_000).nullable().optional(),
  estimatedOrderAreaSqm: z.number().positive().max(1_000_000_000).nullable().optional(),
  summary: z.record(z.string(), z.string()).optional(),
  sourcePath: z.string().max(300).optional()
}).refine((data) => Boolean(data.email?.trim() || data.phone?.trim()), {
  message: "Please provide an email address or phone number."
});

export type EnquiryData = z.infer<typeof enquirySchema>;
