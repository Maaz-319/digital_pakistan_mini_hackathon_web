export interface Copy { title: string; summary: string; sections: { h: string; p?: string; list?: string[] }[] }
export interface Article { slug: string; icon: string; en: Copy; ur: Copy }

export const ARTICLES: Article[] = [
  {
    slug: 'civic-responsibility', icon: 'property',
    en: {
      title: 'Civic responsibility', summary: 'What each of us owes the street we share.',
      sections: [
        { h: 'Rights and duties go together', p: 'We have a right to clean streets and safe roads. We also have a duty to use them with care and to speak up when something is broken.' },
        { h: 'Small habits that help', list: ['Keep the space outside your own gate clean.', 'Follow queues and traffic signals even when nobody is watching.', 'Report a problem once, clearly, with a photo.', 'Check back and say honestly whether it was fixed.'] },
        { h: 'Report honestly', p: 'A false or exaggerated report takes a team away from someone who needs it. Describe only what you saw.' },
      ],
    },
    ur: {
      title: 'شہری ذمہ داری', summary: 'ہم سب پر اپنی مشترکہ گلی کا کیا حق ہے۔',
      sections: [
        { h: 'حقوق اور فرائض ساتھ ساتھ ہیں', p: 'صاف گلیاں اور محفوظ سڑکیں ہمارا حق ہیں۔ ان کا خیال رکھنا اور خرابی کی اطلاع دینا ہمارا فرض بھی ہے۔' },
        { h: 'چھوٹی عادتیں جو مدد کرتی ہیں', list: ['اپنے گیٹ کے باہر کی جگہ صاف رکھیں۔', 'قطار اور ٹریفک سگنل کی پابندی کریں، چاہے کوئی دیکھ نہ رہا ہو۔', 'مسئلے کی ایک بار، واضح طور پر، تصویر کے ساتھ اطلاع دیں۔', 'بعد میں دیکھیں اور سچ بتائیں کہ مسئلہ حل ہوا یا نہیں۔'] },
        { h: 'سچی اطلاع دیں', p: 'غلط یا بڑھا چڑھا کر دی گئی اطلاع ٹیم کو کسی ضرورت مند سے دور لے جاتی ہے۔ صرف وہی لکھیں جو آپ نے دیکھا۔' },
      ],
    },
  },
  {
    slug: 'clean-neighbourhoods', icon: 'garbage',
    en: {
      title: 'Clean neighbourhoods', summary: 'How a street stays clean after the clean-up.',
      sections: [
        { h: 'Start with one street', p: 'It is easier to keep one street clean than to clean a whole area once. Agree on a fixed day and a fixed collection point.' },
        { h: 'What works', list: ['Tie bags before you put them out.', 'Put waste out close to collection time, not the night before.', 'Keep drains free of leaves and plastic, especially before the monsoon.', 'Ask shopkeepers to keep a bin outside.'] },
        { h: 'Do not burn waste', p: 'Burning waste releases harmful smoke and makes smog worse. If you see it happening, report it with the location.' },
      ],
    },
    ur: {
      title: 'صاف ستھرے محلے', summary: 'صفائی کے بعد گلی کیسے صاف رہتی ہے۔',
      sections: [
        { h: 'ایک گلی سے آغاز کریں', p: 'پورے علاقے کو ایک بار صاف کرنے سے آسان یہ ہے کہ ایک گلی ہمیشہ صاف رکھی جائے۔ ایک دن اور ایک جگہ طے کر لیں۔' },
        { h: 'کیا کام آتا ہے', list: ['کوڑے کا تھیلا باندھ کر باہر رکھیں۔', 'کوڑا اٹھائے جانے کے وقت کے قریب باہر رکھیں، رات کو نہیں۔', 'نالیوں کو پتوں اور پلاسٹک سے صاف رکھیں، خاص طور پر برسات سے پہلے۔', 'دکانداروں سے کہیں کہ باہر کوڑے دان رکھیں۔'] },
        { h: 'کوڑا نہ جلائیں', p: 'کوڑا جلانے سے نقصان دہ دھواں نکلتا ہے اور سموگ بڑھتی ہے۔ ایسا ہوتا دیکھیں تو جگہ کے ساتھ اطلاع دیں۔' },
      ],
    },
  },
  {
    slug: 'waste-management', icon: 'garbage',
    en: {
      title: 'Waste management', summary: 'Separate, reduce and hand over waste properly.',
      sections: [
        { h: 'Use two bins at home', p: 'Keep kitchen waste in one bin and dry waste such as paper, plastic and metal in another. Dry waste can be sold or recycled only if it stays clean.' },
        { h: 'Reduce before you recycle', list: ['Carry a cloth bag to the market.', 'Refuse plastic bags for single items.', 'Repair or give away before you throw away.'] },
        { h: 'Handle these with care', p: 'Wrap broken glass and blades in newspaper and mark them. Keep batteries, medicines and syringes apart from household waste, because workers sort by hand.' },
      ],
    },
    ur: {
      title: 'کوڑے کا انتظام', summary: 'کوڑا الگ کریں، کم کریں اور درست طریقے سے دیں۔',
      sections: [
        { h: 'گھر میں دو کوڑے دان رکھیں', p: 'باورچی خانے کا کوڑا ایک میں اور خشک کوڑا جیسے کاغذ، پلاسٹک اور دھات دوسرے میں رکھیں۔ خشک کوڑا صاف ہو تو ہی بک سکتا یا دوبارہ استعمال ہو سکتا ہے۔' },
        { h: 'پہلے کوڑا کم کریں', list: ['بازار جاتے ہوئے کپڑے کا تھیلا ساتھ رکھیں۔', 'ایک چیز کے لیے پلاسٹک کا تھیلا نہ لیں۔', 'پھینکنے سے پہلے مرمت کریں یا کسی کو دے دیں۔'] },
        { h: 'ان چیزوں میں احتیاط کریں', p: 'ٹوٹا شیشہ اور بلیڈ اخبار میں لپیٹ کر نشان لگا دیں۔ بیٹریاں، دوائیں اور سرنجیں گھریلو کوڑے سے الگ رکھیں، کیونکہ کارکن ہاتھ سے کوڑا چھانٹتے ہیں۔' },
      ],
    },
  },
  {
    slug: 'road-safety', icon: 'road',
    en: {
      title: 'Road safety', summary: 'Protect yourself, and warn others about hazards.',
      sections: [
        { h: 'Every trip', list: ['Wear a helmet, and give one to your passenger.', 'Fasten the seat belt in the front and back.', 'Do not use a phone while driving or riding.', 'Slow down near schools, mosques and markets.'] },
        { h: 'If you find a road hazard', p: 'Stop somewhere safe before you take a photo. Never stand in traffic for a better picture. Warn others if you can do so safely.' },
        { h: 'In an emergency', p: 'For an accident, fire or anyone in danger, call Rescue 1122 first. A report on this website does not send help.' },
      ],
    },
    ur: {
      title: 'سڑک پر حفاظت', summary: 'اپنی حفاظت کریں اور دوسروں کو خطرے سے آگاہ کریں۔',
      sections: [
        { h: 'ہر سفر میں', list: ['ہیلمٹ پہنیں اور پیچھے بیٹھنے والے کو بھی پہنائیں۔', 'اگلی اور پچھلی نشست پر سیٹ بیلٹ باندھیں۔', 'گاڑی یا موٹر سائیکل چلاتے ہوئے فون استعمال نہ کریں۔', 'اسکول، مسجد اور بازار کے قریب رفتار کم کریں۔'] },
        { h: 'اگر سڑک پر خطرہ نظر آئے', p: 'تصویر لینے سے پہلے محفوظ جگہ پر رکیں۔ بہتر تصویر کے لیے ٹریفک میں کبھی کھڑے نہ ہوں۔ محفوظ ہو تو دوسروں کو خبردار کریں۔' },
        { h: 'ہنگامی صورت میں', p: 'حادثے، آگ یا کسی کی جان کو خطرہ ہو تو پہلے ریسکیو 1122 کو کال کریں۔ اس ویب سائٹ پر اطلاع دینے سے مدد نہیں پہنچتی۔' },
      ],
    },
  },
  {
    slug: 'water-conservation', icon: 'water',
    en: {
      title: 'Water conservation', summary: 'Save water at home and report leaks outside.',
      sections: [
        { h: 'At home', list: ['Close the tap while you brush, shave or make wudu between steps.', 'Wash vehicles with a bucket, not a running pipe.', 'Fix dripping taps. A slow drip wastes many litres a day.', 'Put a float valve on the roof tank so it does not overflow.'] },
        { h: 'Outside', p: 'A leaking main wastes clean water and damages the road above it. Report it early, with a photo that shows where the water comes out.' },
        { h: 'If the water looks or smells wrong', p: 'Do not drink it. Boil water or use a safe source, tell your neighbours, and report it as a water supply problem.' },
      ],
    },
    ur: {
      title: 'پانی کی بچت', summary: 'گھر میں پانی بچائیں اور باہر رساؤ کی اطلاع دیں۔',
      sections: [
        { h: 'گھر میں', list: ['دانت صاف کرتے، شیو کرتے یا وضو کے دوران نل بند رکھیں۔', 'گاڑی پائپ سے نہیں، بالٹی سے دھوئیں۔', 'ٹپکتے نل ٹھیک کروائیں۔ آہستہ ٹپکنے سے بھی روزانہ کئی لیٹر پانی ضائع ہوتا ہے۔', 'چھت کی ٹینکی میں فلوٹ والو لگوائیں تاکہ پانی نہ بہے۔'] },
        { h: 'باہر', p: 'مین لائن کا رساؤ صاف پانی ضائع کرتا ہے اور سڑک کو نقصان پہنچاتا ہے۔ جلد اطلاع دیں اور تصویر میں رساؤ کی جگہ دکھائیں۔' },
        { h: 'اگر پانی کا رنگ یا بو خراب ہو', p: 'ایسا پانی نہ پئیں۔ پانی ابالیں یا محفوظ ذریعہ استعمال کریں، پڑوسیوں کو بتائیں اور پانی کی فراہمی کے مسئلے کے طور پر اطلاع دیں۔' },
      ],
    },
  },
  {
    slug: 'public-property', icon: 'lighting',
    en: {
      title: 'Protecting public property', summary: 'Parks, lights and benches belong to all of us.',
      sections: [
        { h: 'It is ours, not nobody’s', p: 'When a street light or a park bench is damaged, everyone who uses it loses. Repairs also take money from other work.' },
        { h: 'What you can do', list: ['Do not write on walls, signs or monuments.', 'Do not tamper with street lights, drain covers or water lines.', 'Teach children to use park equipment gently.', 'Report damage early, before it becomes dangerous.'] },
        { h: 'Stay safe', p: 'Never touch a damaged electric pole or a hanging wire. Keep others away and call Rescue 1122 or your electricity company.' },
      ],
    },
    ur: {
      title: 'سرکاری املاک کی حفاظت', summary: 'پارک، لائٹیں اور بینچ ہم سب کے ہیں۔',
      sections: [
        { h: 'یہ ہمارا ہے، لاوارث نہیں', p: 'اسٹریٹ لائٹ یا پارک کا بینچ ٹوٹے تو سب کا نقصان ہوتا ہے۔ مرمت پر وہ پیسہ لگتا ہے جو کسی اور کام آ سکتا تھا۔' },
        { h: 'آپ کیا کر سکتے ہیں', list: ['دیواروں، سائن بورڈز یا یادگاروں پر نہ لکھیں۔', 'اسٹریٹ لائٹس، نالی کے ڈھکنوں یا پانی کی لائنوں سے چھیڑ چھاڑ نہ کریں۔', 'بچوں کو پارک کے جھولے احتیاط سے استعمال کرنا سکھائیں۔', 'نقصان کی جلد اطلاع دیں، اس سے پہلے کہ خطرناک ہو جائے۔'] },
        { h: 'محفوظ رہیں', p: 'خراب بجلی کے کھمبے یا لٹکتی تار کو کبھی ہاتھ نہ لگائیں۔ دوسروں کو دور رکھیں اور ریسکیو 1122 یا بجلی کمپنی کو کال کریں۔' },
      ],
    },
  },
  {
    slug: 'community-participation', icon: 'other',
    en: {
      title: 'Community participation', summary: 'Why confirming a neighbour’s report matters.',
      sections: [
        { h: 'Three people are harder to ignore than one', p: 'On Hamara Shehr, three independent confirmations mark a report as community verified and start the department’s deadline.' },
        { h: 'Confirm well', list: ['Confirm only what you have seen yourself.', 'Add your own photo if you can.', 'Flag a report if the problem does not exist, and explain why.', 'After a repair, go and look before you confirm it.'] },
        { h: 'Bring others in', p: 'Help an older neighbour submit a report. Share a tracking ID in your street’s group so others can confirm it.' },
      ],
    },
    ur: {
      title: 'کمیونٹی کی شرکت', summary: 'پڑوسی کی اطلاع کی تصدیق کیوں ضروری ہے۔',
      sections: [
        { h: 'تین لوگوں کو نظر انداز کرنا ایک سے مشکل ہے', p: 'ہمارا شہر پر تین الگ لوگوں کی تصدیق سے شکایت تصدیق شدہ ہو جاتی ہے اور محکمے کی مقررہ مدت شروع ہو جاتی ہے۔' },
        { h: 'درست تصدیق کریں', list: ['صرف اسی کی تصدیق کریں جو آپ نے خود دیکھا ہو۔', 'ممکن ہو تو اپنی تصویر بھی لگائیں۔', 'اگر مسئلہ موجود نہیں تو نشاندہی کریں اور وجہ بتائیں۔', 'مرمت کے بعد تصدیق سے پہلے خود جا کر دیکھیں۔'] },
        { h: 'دوسروں کو شامل کریں', p: 'کسی بزرگ پڑوسی کی شکایت درج کرنے میں مدد کریں۔ اپنی گلی کے گروپ میں ٹریکنگ نمبر شیئر کریں تاکہ دوسرے بھی تصدیق کر سکیں۔' },
      ],
    },
  },
];
