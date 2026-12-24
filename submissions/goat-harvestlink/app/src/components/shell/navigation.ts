import {
  Building2,
  ClipboardList,
  Handshake,
  House,
  ScrollText,
  Settings,
  SlidersHorizontal,
  Truck,
  User,
  Warehouse,
  Waypoints,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import type en from "../../../messages/en.json";

export const userRoles = [
  "admin",
  "agent",
  "buyer",
  "storage_provider",
  "transport_provider",
] as const;

export type UserRole = (typeof userRoles)[number];

export type NavigationItem = {
  label: keyof (typeof en)["nav"];
  href: string;
  icon: LucideIcon;
  /** The heading it stands under in the full list. The first items have none. */
  group?: keyof (typeof en)["navGroups"];
  /** The page does not exist yet, so the item is shown as "Planned" without a link. */
  planned?: boolean;
};

// Remove `planned` in the phase that adds the page.
const dashboard: NavigationItem = {
  label: "dashboard",
  href: "/dashboard",
  icon: House,
};
const matches: NavigationItem = {
  label: "matches",
  group: "trade",
  href: "/matches",
  icon: Handshake,
};
const storage: NavigationItem = {
  label: "storage",
  group: "logistics",
  href: "/storage",
  icon: Warehouse,
};
const shipments: NavigationItem = {
  label: "shipments",
  group: "logistics",
  href: "/shipments",
  icon: Truck,
};
const network: NavigationItem = {
  label: "network",
  group: "logistics",
  href: "/network",
  icon: Waypoints,
};
const settings: NavigationItem = {
  label: "settings",
  group: "account",
  href: "/settings",
  icon: Settings,
};

/** The first four items of a role also appear in the bottom bar on phones. */
export const navigationByRole: Record<UserRole, readonly NavigationItem[]> = {
  agent: [
    dashboard,
    { label: "harvests", group: "trade", href: "/harvests", icon: Wheat },
    matches,
    shipments,
    { label: "farmers", group: "trade", href: "/farmers", icon: User },
    { label: "requirements", group: "trade", href: "/requirements", icon: ClipboardList },
    storage,
    network,
    settings,
  ],
  buyer: [
    dashboard,
    {
      label: "myRequirements",
      group: "trade",
      href: "/requirements",
      icon: ClipboardList,
    },
    matches,
    shipments,
    { label: "availableHarvests", group: "trade", href: "/harvests", icon: Wheat },
    network,
    settings,
  ],
  storage_provider: [dashboard, storage, network, settings],
  transport_provider: [
    dashboard,
    shipments,
    { label: "vehicles", group: "logistics", href: "/vehicles", icon: Truck },
    network,
    settings,
  ],
  admin: [
    dashboard,
    {
      label: "organizations",
      group: "admin",
      href: "/admin/organizations",
      icon: Building2,
    },
    {
      label: "referenceData",
      group: "admin",
      href: "/admin/reference-data",
      icon: SlidersHorizontal,
    },
    { label: "auditLog", group: "admin", href: "/admin/audit-log", icon: ScrollText },
    network,
    settings,
  ],
};

const existingPages = new Set(
  Object.values(navigationByRole)
    .flat()
    .filter(({ planned }) => !planned)
    .map(({ href }) => href),
);

/** False while the page of this address is still planned, so nothing links to it. */
export function hasPage(href: string): boolean {
  return [...existingPages].some((page) => href === page || href.startsWith(`${page}/`));
}
