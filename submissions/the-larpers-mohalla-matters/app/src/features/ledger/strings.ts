const en = {
  title: 'Budget trail',
  summary: 'All mohallas (demo)',
  allocated: 'Allocated',
  released: 'Released',
  locked: 'Locked',
  disputed: 'Of which disputed',
  resolved: 'Resolved',
  tickets: 'Issues',
  noTickets: 'No issues for this mohalla yet.',
  footer: 'Simulated funds. No real money moves.',
  shared: 'Shared',
}

type LedgerDict = Record<keyof typeof en, string>

const ur: LedgerDict = {
  title: 'بجٹ کا حساب',
  summary: 'تمام محلے (نمونہ)',
  allocated: 'مختص',
  released: 'جاری شدہ',
  locked: 'مقفل',
  disputed: 'جن میں سے متنازع',
  resolved: 'حل شدہ',
  tickets: 'مسائل',
  noTickets: 'اس محلے میں ابھی کوئی مسئلہ نہیں۔',
  footer: 'فرضی رقم۔ کوئی حقیقی لین دین نہیں ہوتا۔',
  shared: 'مشترکہ',
}

export const S = { en, ur } as const
