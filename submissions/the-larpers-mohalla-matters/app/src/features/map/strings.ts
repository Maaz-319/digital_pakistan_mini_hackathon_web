const en = {
  title: 'Mohalla map',
  disclaimer: 'Schematic sample map, not real boundaries',
  tapHint: 'Tap a mohalla for its summary, or tap a pin to open the issue.',
  open: 'Open',
  inProgress: 'In progress',
  resolved: 'Resolved',
  disputed: 'Disputed',
  cluster: 'Shared (2)',
  selectedPin: 'Selected spot',
  leader: 'Demo leader',
  population: 'Population',
  overdue: 'Overdue',
  onTime: 'On-time',
  issuesIn: 'Issues in',
  noIssuesHere: 'No issues here yet',
  hoursShort: 'h',
  clusterBadge: 'Shared',
}

type MapDict = Record<keyof typeof en, string>

const ur: MapDict = {
  title: 'محلہ نقشہ',
  disclaimer: 'علامتی نمونہ نقشہ، اصل حدود نہیں',
  tapHint: 'تفصیل کے لیے محلہ دبائیں، یا مسئلہ کھولنے کے لیے پن دبائیں۔',
  open: 'کھلا',
  inProgress: 'کام جاری ہے',
  resolved: 'حل ہو گیا',
  disputed: 'متنازع',
  cluster: 'مشترکہ (2)',
  selectedPin: 'منتخب جگہ',
  leader: 'نمونہ لیڈر',
  population: 'آبادی',
  overdue: 'تاخیر',
  onTime: 'بروقت',
  issuesIn: 'مسائل:',
  noIssuesHere: 'ابھی یہاں کوئی مسئلہ نہیں',
  hoursShort: 'گھنٹے',
  clusterBadge: 'مشترکہ',
}

export const S = { en, ur } as const
