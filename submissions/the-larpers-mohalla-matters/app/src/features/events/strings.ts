const en = {
  title: 'Community events',
  cleanup: 'Clean-up',
  meeting: 'Meeting',
  attending: 'going',
  signUp: 'Sign up',
  cancel: 'Cancel',
  ended: 'Ended',
  empty: 'No events scheduled yet.',
  formTitle: 'Schedule an event',
  eventTitle: 'Event title',
  kind: 'Type',
  mohalla: 'Mohalla',
  dateTime: 'Date & time (future)',
  place: 'Place',
  create: 'Add event',
  errFields: 'Fill in title, place, and a future date/time.',
  readOnlyNote: 'Auditor view is read-only for events.',
}

type EventsDict = Record<keyof typeof en, string>

const ur: EventsDict = {
  title: 'کمیونٹی تقریبات',
  cleanup: 'صفائی مہم',
  meeting: 'اجلاس',
  attending: 'شرکاء',
  signUp: 'شامل ہوں',
  cancel: 'منسوخ کریں',
  ended: 'ختم ہو گیا',
  empty: 'ابھی کوئی تقریب طے نہیں ہے۔',
  formTitle: 'نئی تقریب طے کریں',
  eventTitle: 'تقریب کا نام',
  kind: 'قسم',
  mohalla: 'محلہ',
  dateTime: 'تاریخ اور وقت (مستقبل)',
  place: 'مقام',
  create: 'تقریب شامل کریں',
  errFields: 'نام، مقام اور مستقبل کی تاریخ/وقت درج کریں۔',
  readOnlyNote: 'آڈیٹر کے لیے تقریبات صرف پڑھنے کے لیے ہیں۔',
}

export const S = { en, ur } as const
