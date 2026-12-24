import { z } from "zod";

/** Without ids, every notification is marked. */
export const markReadSchema = z.object({
  ids: z.array(z.uuid()).min(1).max(100).optional(),
});
