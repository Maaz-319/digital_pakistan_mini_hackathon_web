const en = {
  title: 'Auditor review queue',
  empty: 'No disputed or out-of-range issues waiting.',
  disputedTag: 'Disputed',
  outOfRangeTag: 'Out-of-range quote',
  before: 'Before',
  after: 'After',
  noPhoto: 'No photo',
  reasons: 'Rejection reasons',
  noReason: 'Verification window expired.',
  spend: 'Spend lines',
  noSpend: 'No spend lines yet.',
  quoteVsRange: 'Quote vs reference range',
  justification: 'Justification',
  releaseRemainder: 'Release remaining 50%',
  acceptResolved: 'Accept as resolved',
  rework: 'Send back for rework',
  approve50: 'Approve and release 50%',
  openTicket: 'Open details',
}

type AuditDict = Record<keyof typeof en, string>

const ur: AuditDict = {
  title: 'آڈیٹر جائزہ قطار',
  empty: 'کوئی متنازع یا نرخ سے باہر مسئلہ زیر التواء نہیں۔',
  disputedTag: 'متنازع',
  outOfRangeTag: 'نرخ سے باہر تخمینہ',
  before: 'پہلے',
  after: 'بعد میں',
  noPhoto: 'کوئی تصویر نہیں',
  reasons: 'اعتراض کی وجوہات',
  noReason: 'تصدیق کی مدت ختم ہو گئی۔',
  spend: 'اخراجات',
  noSpend: 'ابھی کوئی خرچہ درج نہیں۔',
  quoteVsRange: 'تخمینہ بمقابلہ حوالہ نرخ',
  justification: 'وضاحت',
  releaseRemainder: 'بقایا 50% جاری کریں',
  acceptResolved: 'حل شدہ تسلیم کریں',
  rework: 'دوبارہ کام کے لیے واپس بھیجیں',
  approve50: 'منظور کریں اور 50% جاری کریں',
  openTicket: 'تفصیل کھولیں',
}

export const S = { en, ur } as const
