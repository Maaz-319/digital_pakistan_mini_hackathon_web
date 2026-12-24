import { z } from "zod";
import { codeFilterSchema } from "@/lib/validation";

export const nodeKinds = ["lot", "requirement", "facility", "vehicle"] as const;
export type NodeKind = (typeof nodeKinds)[number];

export const networkFilterSchema = z.object({
  crop: codeFilterSchema,
  kind: z.enum(["", ...nodeKinds, "route"]).catch(""),
  mine: z.enum(["", "on"]).catch(""),
});
export type NetworkFilters = z.infer<typeof networkFilterSchema>;
