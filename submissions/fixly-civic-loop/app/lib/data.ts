import type { Status } from "./rules";
export type { Status };
export type Complaint = {
  id: string; title: string; titleUr?: string; dist: string; age: string; dept: string; cat: string;
  status: Status; votes: number; overdue?: boolean; desc: string; area: string;
};
export const complaints: Complaint[] = [
  { id: "FX-1042", title: "Sewage overflowing at main drain", dist: "400 m", age: "4 days", dept: "WASA", cat: "Water", status: "processing", votes: 26, overdue: true, area: "Ichhra", desc: "The drain outside the main market overflows every evening. The smell reaches the school gate and children walk through it." },
  { id: "FX-1051", title: "Garbage burning behind the school", dist: "850 m", age: "1 day", dept: "Waste Management", cat: "Garbage", status: "processing", votes: 14, area: "Ichhra", desc: "Rubbish is burned every morning behind the boundary wall. The smoke drifts into classrooms." },
  { id: "FX-1060", title: "Deep pothole at the chowk", dist: "1.2 km", age: "6 hours", dept: "LDA Roads", cat: "Roads", status: "submitted", votes: 5, area: "Samanabad", desc: "A pothole about 30 cm deep at the roundabout. Two motorbikes have slipped this week." },
  { id: "FX-1033", title: "Street lights off on Block C", dist: "2.1 km", age: "2 days", dept: "LESCO", cat: "Electricity", status: "marked_solved", votes: 9, area: "Township", desc: "Six lights on Block C have been dark for two weeks. The lane is unsafe after maghrib." },
  { id: "FX-0998", title: "Open manhole cover near the park", dist: "1.6 km", age: "9 days", dept: "WASA", cat: "Water", status: "confirmed", votes: 31, area: "Ichhra", desc: "The cover was missing. A crew replaced it and the reporter confirmed on site." },
  { id: "FX-1012", title: "Broken water pipe flooding the lane", dist: "2.8 km", age: "3 days", dept: "WASA", cat: "Water", status: "reopened", votes: 12, area: "Samanabad", desc: "Patched once, leaking again within two days. Reopened with its full history." },
];
export const statusInfo: Record<Status, { label: string; tone: string; arcs: number }> = {
  submitted: { label: "Submitted", tone: "reported", arcs: 1 },
  processing: { label: "Processing", tone: "working", arcs: 2 },
  marked_solved: { label: "Waiting for confirmation", tone: "verify", arcs: 3 },
  confirmed: { label: "Confirmed fixed", tone: "done", arcs: 4 },
  reopened: { label: "Reopened", tone: "alert", arcs: 1 },
  rejected: { label: "Rejected", tone: "grey", arcs: 0 },
  withdrawn: { label: "Withdrawn", tone: "grey", arcs: 0 },
  discarded: { label: "Discarded", tone: "grey", arcs: 0 },
  admin_review: { label: "With admin", tone: "verify", arcs: 2 },
  closed_by_admin: { label: "Closed by admin", tone: "grey", arcs: 3 },
};
export const categories = [["Water & sewerage",148],["Garbage",110],["Roads",90],["Electricity",66],["Smog & burning",47],["Gas",21],["Internet",12]] as const;
