import { z } from "zod";
import { brandGroups, type BrandGroupSlug } from "@/lib/architectural-brands";

const groupSlugs = brandGroups.map((group) => group.slug) as [BrandGroupSlug, ...BrandGroupSlug[]];

const brandFields = {
  name: z.string().trim().min(1, "Brand name is required.").max(80),
  producer: z.string().trim().max(120),
  group: z.enum(groupSlugs, { message: "Choose a material group." }),
  category: z.string().trim().max(80),
  summary: z.string().trim().max(600),
  applications: z.array(z.string().trim().min(1).max(60)).max(8),
  status: z.enum(["draft", "published"]),
  sort_order: z.number().int().min(0).max(999)
};

export const brandSaveSchema = z.object(brandFields);
export const brandPatchSchema = z.object(brandFields).partial();

export type BrandSaveInput = z.infer<typeof brandSaveSchema>;
