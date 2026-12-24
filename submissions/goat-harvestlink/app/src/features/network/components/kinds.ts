import { ClipboardList, Truck, Warehouse, Wheat, type LucideIcon } from "lucide-react";
import type { NodeKind } from "../schema";

export const kindIcons: Record<NodeKind, LucideIcon> = {
  lot: Wheat,
  requirement: ClipboardList,
  facility: Warehouse,
  vehicle: Truck,
};
