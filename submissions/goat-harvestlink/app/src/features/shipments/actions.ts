"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { databaseError, validationError, type ActionResult } from "@/lib/errors";
import type { UserRole } from "@/components/shell/navigation";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import {
  assignSchema,
  cancelSchema,
  deliverySchema,
  shipmentIdSchema,
  shipmentSchema,
  unassignSchema,
} from "./schema";

type Functions = Database["public"]["Functions"];
type Client = Awaited<ReturnType<typeof createClient>>;
type Answer = PromiseLike<{ error: { code: string; message: string } | null }>;

/** Checks the role and the input, calls one database function and refreshes the pages. */
async function change<Schema extends z.ZodType>(
  roles: [UserRole, ...UserRole[]],
  schema: Schema,
  input: unknown,
  call: (supabase: Client, value: z.output<Schema>) => Answer,
): Promise<ActionResult> {
  const user = await requireRole(...roles);
  if (!user.ok) return user;
  const parsed = schema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { error } = await call(await createClient(), parsed.data);
  if (error) return databaseError(error);
  // A load changes the sale, the booking and the dashboard as well.
  revalidatePath("/[locale]/(app)", "layout");
  return { ok: true, data: undefined };
}

export async function createShipment(input: unknown): Promise<ActionResult> {
  return change(["agent"], shipmentSchema, input, (supabase, value) =>
    supabase.rpc("create_shipment", {
      p_id: value.id,
      p_leg: value.leg,
      // The generated types do not know that these two arguments may be null.
      p_match_id: value.matchId as Functions["create_shipment"]["Args"]["p_match_id"],
      p_allocation_id:
        value.allocationId as Functions["create_shipment"]["Args"]["p_allocation_id"],
      p_quantity_kg: value.quantityKg,
      p_pickup_date: value.pickupDate,
    }),
  );
}

export async function assignVehicle(input: unknown): Promise<ActionResult> {
  return change(["agent"], assignSchema, input, (supabase, { id, vehicleId }) =>
    supabase.rpc("assign_vehicle", { p_shipment_id: id, p_vehicle_id: vehicleId }),
  );
}

/** The transporter declines, or the agent takes another vehicle. */
export async function unassignVehicle(input: unknown): Promise<ActionResult> {
  return change(
    ["agent", "transport_provider"],
    unassignSchema,
    input,
    (supabase, { id, reason }) =>
      supabase.rpc("unassign_vehicle", { p_shipment_id: id, p_reason: reason }),
  );
}

type AdvanceArguments = Functions["advance_shipment"]["Args"];

export async function startShipment(input: unknown): Promise<ActionResult> {
  return change(
    ["agent", "transport_provider"],
    shipmentIdSchema,
    input,
    (supabase, { id }) =>
      supabase.rpc("advance_shipment", {
        p_shipment_id: id,
        p_to: "in_transit",
        // The generated types do not know that these two arguments may be null.
        p_delivered_kg: null as unknown as AdvanceArguments["p_delivered_kg"],
        p_note: null as unknown as AdvanceArguments["p_note"],
      }),
  );
}

export async function deliverShipment(input: unknown): Promise<ActionResult> {
  return change(
    ["agent", "transport_provider"],
    deliverySchema,
    input,
    (supabase, { id, deliveredKg, note }) =>
      supabase.rpc("advance_shipment", {
        p_shipment_id: id,
        p_to: "delivered",
        p_delivered_kg: deliveredKg,
        p_note: note as AdvanceArguments["p_note"],
      }),
  );
}

export async function cancelShipment(input: unknown): Promise<ActionResult> {
  return change(["agent"], cancelSchema, input, (supabase, { id, reason }) =>
    supabase.rpc("cancel_shipment", {
      p_shipment_id: id,
      p_reason: reason as Functions["cancel_shipment"]["Args"]["p_reason"],
    }),
  );
}
