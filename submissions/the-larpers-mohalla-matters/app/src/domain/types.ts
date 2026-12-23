export type Lang = 'en' | 'ur'
export type L = { en: string; ur: string }
export type Text = string | L
export type MohallaId = 'mtk' | 'tsb' | 'gbc' | 'shd'
export type Category = 'sewage' | 'garbage' | 'streetlight' | 'road' | 'water_power'
export type Urgency = 'low' | 'medium' | 'high' | 'critical'
export type Status = 'OPEN' | 'ESCALATED_EXTERNAL' | 'REVIEWED_BENCHMARKED' | 'ESCROW_50_RELEASED'
  | 'PENDING_VERIFICATION' | 'VERIFIED_100_RELEASED' | 'DISPUTED' | 'AUDIT_RELEASED' | 'AUDIT_REWORK'
export type Role = 'citizen' | 'reporter' | 'leader' | 'auditor'
export type Point = [number, number]
export interface Session { role: Role; userId: string; mohallaId: MohallaId }
export interface Mohalla { id: MohallaId; name: L; population: number; leaderName: L; polygon: Point[]; center: Point }
export interface Resident { id: string; name: L; mohallaId: MohallaId }
export interface Vote { residentId: string; ok: boolean; reason?: string; at: number; round: number }
export interface Ticket {
  id: string; title: Text; category: Category; urgency: Urgency; status: Status
  route: 'local' | 'utility'; leadMohallaId: MohallaId
  shares: { mohallaId: MohallaId; pct: number }[]
  pin: Point; reporterId: string; supporterIds: string[]
  createdAt: number; dueAt?: number
  beforePhoto?: string; afterPhoto?: string
  quote?: number; justification?: string; outOfRange?: boolean
  spend: { label: Text; amount: number }[]
  round: number; verifierIds: string[]; votes: Vote[]
  pledges?: { residentId: string; amount: number }[]
}
export interface LedgerEntry { id: string; ticketId: string; mohallaId: MohallaId; tranche: 1 | 2; amount: number; at: number; by: string }
export interface LocalEvent { id: string; kind: 'cleanup' | 'meeting'; title: Text; place: Text; mohallaId: MohallaId; startsAt: number; rsvpIds: string[] }
export interface Campaign { id: string; title: L; phases: { no: 1 | 2; points: number; startsAt: number; endsAt: number }[] }
export interface Submission { id: string; campaignId: string; phase: 1 | 2; mohallaId: MohallaId; residentId: string; parentId?: string; photo?: string; at: number }
export interface State {
  v: 1; lang: Lang; session: Session; clockOffset: number
  mohallas: Mohalla[]; residents: Resident[]; tickets: Ticket[]; ledger: LedgerEntry[]
  events: LocalEvent[]; campaigns: Campaign[]; submissions: Submission[]
}
export type Action =
  | { type: 'SET_LANG'; lang: Lang }
  | { type: 'SET_SESSION'; session: Session }
  | { type: 'ADD_TICKET'; ticket: Ticket }
  | { type: 'SUPPORT'; id: string }
  | { type: 'PLEDGE'; id: string; amount: number }
  | { type: 'BENCHMARK'; id: string; quote: number; justification?: string }
  | { type: 'ESCALATE'; id: string }
  | { type: 'RELEASE_T1'; id: string }
  | { type: 'SUBMIT_PROOF'; id: string; photo: string; spend: Ticket['spend']; verifierIds: string[] }
  | { type: 'VOTE'; id: string; ok: boolean; reason?: string }
  | { type: 'AUDIT_RELEASE'; id: string }
  | { type: 'AUDIT_REWORK'; id: string }
  | { type: 'ADD_EVENT'; event: LocalEvent }
  | { type: 'TOGGLE_RSVP'; id: string }
  | { type: 'ADD_SUBMISSION'; submission: Submission }
  | { type: 'ADVANCE_CLOCK'; ms: number }
  | { type: 'TICK' }
  | { type: 'RESET' }
