const en = {
  title: 'Neighbour verification',
  locationBadge: 'In mohalla (simulated)',
  progress: 'confirmations',
  waiting: 'Waiting',
  yes: 'Yes',
  no: 'No',
  verifyYes: 'Yes, it is fixed',
  verifyNo: 'No, not fixed',
  reasonLabel: 'Reason why it is not fixed (required)',
  submitReject: 'Submit rejection',
  cancel: 'Cancel',
  actAs: 'Demo: act as this verifier',
  reasonErr: 'Please write a short reason before rejecting.',
  round: 'Round',
}

type VerifyDict = Record<keyof typeof en, string>

const ur: VerifyDict = {
  title: 'پڑوسیوں کی تصدیق',
  locationBadge: 'محلے میں موجود (فرضی)',
  progress: 'تصدیقات',
  waiting: 'منتظر',
  yes: 'جی ہاں',
  no: 'نہیں',
  verifyYes: 'جی ہاں، ٹھیک ہو گیا',
  verifyNo: 'نہیں، ٹھیک نہیں ہوا',
  reasonLabel: 'وجہ لکھیں کہ کام کیوں ٹھیک نہیں ہوا (لازمی)',
  submitReject: 'اعتراض جمع کریں',
  cancel: 'منسوخ',
  actAs: 'ڈیمو: اس تصدیق کنندہ کا کردار لیں',
  reasonErr: 'مسترد کرنے سے پہلے مختصر وجہ لکھیں۔',
  round: 'راؤنڈ',
}

export const S = { en, ur } as const
