import { BadgeCheck, CircleCheckBig, CircleMinus, CircleX, ClipboardCheck, Hammer, HardHat, Hourglass, RotateCcw, ScanEye, Scale } from 'lucide-react';
import type { HealthBand, Priority, Status } from '../../../shared/rules.ts';

/**
 * The six conditions of the system. They have their own colours, separate from the three brand colours, and
 * every badge, table, timeline, chart, map pin and notice takes them from here.
 *   good    confirmed, resolved, healthy, on time     high   high priority, moderate score
 *   active  accepted, assigned, in progress           crit   critical, rejected, failed, overdue
 *   wait    waiting for somebody, under review        idle   closed without confirmation, inactive, low
 */
export type Cond = 'good' | 'active' | 'wait' | 'high' | 'crit' | 'idle';

/** Fixed values for SVG, charts and the map. Keep in step with the tokens in styles/index.css. */
export const HEX: Record<Cond, string> = { good: '#22C55E', active: '#60A5FA', wait: '#FBBF24', high: '#FB923C', crit: '#EF4444', idle: '#94A3B8' };
export const BRAND = { ink: '#0C1618', pine: '#004643', cornsilk: '#FAF4D3' };

export const markOf: Record<Cond, string> = { good: 'bg-good', active: 'bg-active', wait: 'bg-wait', high: 'bg-high', crit: 'bg-crit', idle: 'bg-idle' };
export const textOf: Record<Cond, string> = { good: 'text-good-ink', active: 'text-active-ink', wait: 'text-wait-ink', high: 'text-high-ink', crit: 'text-crit-ink', idle: 'text-idle-ink' };
/** A tinted block with a matching border. */
export const blockOf: Record<Cond, string> = {
  good: 'bg-good/12 border-good/45', active: 'bg-active/12 border-active/45', wait: 'bg-wait/12 border-wait/45', high: 'bg-high/12 border-high/45', crit: 'bg-crit/14 border-crit/55', idle: 'bg-idle/12 border-idle/40',
};

export const statusCond: Record<Status, Cond> = {
  PENDING: 'wait', VERIFIED: 'good', ACCEPTED: 'active', ASSIGNED: 'active', IN_PROGRESS: 'active', AWAITING_CONFIRMATION: 'wait', DISPUTED: 'wait', REOPENED: 'crit', RESOLVED: 'good', RESOLVED_UNCONFIRMED: 'idle', REJECTED: 'crit',
};
/** Every status has its own symbol, so two statuses of one colour are still told apart. */
export const STATUS_ICON = {
  PENDING: Hourglass, VERIFIED: BadgeCheck, ACCEPTED: ClipboardCheck, ASSIGNED: HardHat, IN_PROGRESS: Hammer, AWAITING_CONFIRMATION: ScanEye, DISPUTED: Scale, REOPENED: RotateCcw, RESOLVED: CircleCheckBig, RESOLVED_UNCONFIRMED: CircleMinus, REJECTED: CircleX,
} satisfies Record<Status, unknown>;
export const priorityCond: Record<Priority, Cond> = { CRITICAL: 'crit', HIGH: 'high', NORMAL: 'wait', LOW: 'idle' };
export const bandCond: Record<HealthBand, Cond> = { HEALTHY: 'good', MINOR: 'wait', MODERATE: 'high', CRITICAL: 'crit' };
/** The five groups citizens filter by. */
export const groupCond = { pending: 'wait', verified: 'good', progress: 'active', resolved: 'good', rejected: 'crit' } as const;
