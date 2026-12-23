const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { UPLOAD_DIR } = require('../config');
const { getDb, initSchema, closeDb } = require('./connection');
const { hashPassword } = require('./password');
const { generatePlaceholderBuffers } = require('./placeholder-images');

const UNIVERSITIES = [
  {
    short_code: 'PU',
    email_domain: 'pu.edu.pk',
    name: 'University of the Punjab',
    name_ur: 'جامعہ پنجاب',
    province: 'Punjab',
    city: 'Lahore',
    city_ur: 'لاہور',
    overview_en:
      'One of Pakistan’s oldest and largest public universities, located along the tree-lined Canal Bank in Lahore with vibrant student societies.',
    overview_ur:
      'لاہور کی نہر کے کنارے واقع پاکستان کی قدیم ترین اور بڑی سرکاری جامعات میں سے ایک، جو متحرک طلبہ انجمنوں کے لیے معروف ہے۔',
    guide: {
      hostels_en:
        'On-campus male and female hostels at Quaid-e-Azam Campus with shared mess halls, study rooms, and easy canal-side bus access.',
      hostels_ur:
        'قائداعظم کیمپس میں طلبہ اور طالبات کے لیے علیحدہ ہاسٹلز، میس سہولت، مطالعہ گاہیں اور نہر کے ساتھ بس سروس۔',
      culture_en:
        'Known for literary debates, classical music evenings, historic architecture along Mall Road, and warm Lahori hospitality.',
      culture_ur:
        'ادبی مباحثوں، کلاسیکی موسیقی کی محفلوں، مال روڈ کی تاریخی عمارتوں اور لاہوری مہمان نوازی کے لیے مشہور۔',
      food_en:
        'Try Gawalmandi and Lakshmi Chowk classics: Lahori halwa puri, nihari, chargha, paya, and fresh mango lassi.',
      food_ur:
        'گوالمنڈی اور لکشمی چوک کے روایتی کھانے: حلوہ پوری، نہاری، چرغہ، پائے اور تازہ آم کی لسی۔',
      festivals_en:
        'Spring flower shows, Mela Chiraghan, Urdu and Punjabi literary festivals, and campus cultural nights.',
      festivals_ur:
        'موسمِ بہار کی پھولوں کی نمائشیں، میلہ چراغاں، اردو اور پنجابی ادبی میلے اور کیمپس کی ثقافتی راتیں۔',
    },
  },
  {
    short_code: 'UET',
    email_domain: 'uet.edu.pk',
    name: 'University of Engineering and Technology, Lahore',
    name_ur: 'یونیورسٹی آف انجینئرنگ اینڈ ٹیکنالوجی، لاہور',
    province: 'Punjab',
    city: 'Lahore',
    city_ur: 'لاہور',
    overview_en:
      'Historic engineering university on Grand Trunk Road in Lahore, recognized for technical societies and applied computing labs.',
    overview_ur:
      'لاہور کی جی ٹی روڈ پر واقع تاریخی انجینئرنگ یونیورسٹی، جو تکنیکی انجمنوں اور کمپیوٹنگ لیبز کے لیے جانی جاتی ہے۔',
    guide: {
      hostels_en:
        'Multiple gated campus hostels near GT Road with Orange Line Metro station walking distance away.',
      hostels_ur:
        'جی ٹی روڈ کے قریب محفوظ کیمپس ہاسٹلز، جہاں سے اورنج لائن میٹرو اسٹیشن پیدل فاصلے پر ہے۔',
      culture_en:
        'Energetic engineering clubs, robotics expos, and evenings near Bagh-e-Jinnah and the Walled City.',
      culture_ur:
        'متحرک انجینئرنگ کلب، روبوٹکس نمائشیں اور باغِ جناح و اندرون لاہور کی شامیں۔',
      food_en:
        'Campus dhabas, Garhi Shahu samosas, Anda Shami burgers, biryani, and late-night Kashmiri chai.',
      food_ur:
        'کیمپس ڈھابے، گڑھی شاہو کے سموسے، انڈا شامی، بریانی اور رات دیر تک کشمیری چائے۔',
      festivals_en:
        'Annual engineering expos, Qawwali nights, Lahore Literary Festival, and sports galas.',
      festivals_ur:
        'سالانہ انجینئرنگ نمائشیں، قوالی نائٹس، لاہور لٹریری فیسٹیول اور اسپورٹس گالا۔',
    },
  },
  {
    short_code: 'NED',
    email_domain: 'ned.edu.pk',
    name: 'NED University of Engineering and Technology',
    name_ur: 'این ای ڈی یونیورسٹی آف انجینئرنگ اینڈ ٹیکنالوجی',
    province: 'Sindh',
    city: 'Karachi',
    city_ur: 'کراچی',
    overview_en:
      'Leading engineering and computing university in Karachi, welcoming students from every province into a diverse coastal campus.',
    overview_ur:
      'کراچی کی نمایاں انجینئرنگ اور کمپیوٹنگ یونیورسٹی، جہاں تمام صوبوں کے طلبہ ایک متنوع ساحلی کیمپس میں مل کر پڑھتے ہیں۔',
    guide: {
      hostels_en:
        'Exchange student hostel blocks on University Road with Wi-Fi study lounges, shuttle vans, and nearby private hostels in Gulshan-e-Iqbal.',
      hostels_ur:
        'یونیورسٹی روڈ پر ایکسچینج طلبہ کے لیے ہاسٹل بلاکس، مطالعہ گاہیں، شٹل سروس اور گلشنِ اقبال میں قریبی ہاسٹلز۔',
      culture_en:
        'Multilingual metropolis where Sindhi, Urdu, Balochi, Pashto, and Punjabi traditions blend through theatre, poetry, and seaside walks.',
      culture_ur:
        'کثیر لسانی شہر جہاں سندھی، اردو، بلوچی، پشتو اور پنجابی روایات تھیٹر، شاعری اور ساحل کی سیر کے ذریعے یکجا ہوتی ہیں۔',
      food_en:
        'Sindhi biryani, bun kebab, Burns Road nihari, sajji, fish tikka at Do Darya, and Irani chai.',
      food_ur:
        'سندھی بریانی، بن کباب، برنس روڈ کی نہاری، سجی، دو دریا پر مچھلی تکہ اور ایرانی چائے۔',
      festivals_en:
        'Karachi Literature Festival, Sindhi Cultural Day (Ajrak & Topi), theatre weeks, and campus hackathons.',
      festivals_ur:
        'کراچی لٹریچر فیسٹیول، یومِ ثقافتِ سندھ (اجرک و ٹوپی)، تھیٹر ہفتہ اور کیمپس مقابلے۔',
    },
  },
  {
    short_code: 'UOK',
    email_domain: 'uok.edu.pk',
    name: 'University of Karachi',
    name_ur: 'جامعہ کراچی',
    province: 'Sindh',
    city: 'Karachi',
    city_ur: 'کراچی',
    overview_en:
      'Sprawling green campus in Karachi celebrated for computing, sciences, humanities, and inter-provincial student diversity.',
    overview_ur:
      'کراچی کا سرسبز اور وسیع کیمپس، جو کمپیوٹنگ، سائنس، انسانیات اور مختلف صوبوں کے طلبہ کے باہمی امتزاج کے لیے معروف ہے۔',
    guide: {
      hostels_en:
        'Separate male and female campus hostels with canteens, reading rooms, and point buses connecting major city areas.',
      hostels_ur:
        'طلبہ اور طالبات کے لیے علیحدہ کیمپس ہاسٹلز، کینٹین، ریڈنگ رومز اور شہر کے مختلف علاقوں کے لیے پوائنٹ بسیں۔',
      culture_en:
        'Famous for student tea-corner discussions, book fairs, classical arts, and vibrant coastal evenings at Clifton and Hawksbay.',
      culture_ur:
        'طلبہ کی چائے محفلوں، کتب میلوں، فنونِ لطیفہ اور کلفٹن و ہاکس بے کی خوشگوار شاموں کے لیے مشہور۔',
      food_en:
        'Famous KU canteen rolls, Sindhi biryani, haleem, katakat, rabri doodh, and Clifton gol gappay.',
      food_ur:
        'جامعہ کراچی کی کینٹین کے رولز، سندھی بریانی، حلیم، کٹاکٹ، ربڑی دودھ اور گول گپے۔',
      festivals_en:
        'Annual KU Book Fair, Sindhi Cultural Day, Independence Day rallies, and food festivals.',
      festivals_ur:
        'سالانہ کتب میلہ، یومِ ثقافتِ سندھ، جشنِ آزادی کی تقریبات اور فوڈ فیسٹیولز۔',
    },
  },
  {
    short_code: 'UOP',
    email_domain: 'uop.edu.pk',
    name: 'University of Peshawar',
    name_ur: 'جامعہ پشاور',
    province: 'Khyber Pakhtunkhwa',
    city: 'Peshawar',
    city_ur: 'پشاور',
    overview_en:
      'Flagship university of Khyber Pakhtunkhwa with a serene historic campus, renowned hospitality, and strong computing programs.',
    overview_ur:
      'خیبر پختونخوا کی تاریخی اور نمایاں جامعہ، جو اپنے پرسکون کیمپس، روایتی مہمان نوازی اور مضبوط کمپیوٹنگ پروگرامز کے لیے معروف ہے۔',
    guide: {
      hostels_en:
        'Well-kept campus hostels in University Town surrounded by gardens, with BRT access to the entire city.',
      hostels_ur:
        'یونیورسٹی ٹاؤن میں سرسبز باغات سے گھرے محفوظ ہاسٹلز، جہاں سے بی آر ٹی کے ذریعے پورے شہر تک رسائی ہے۔',
      culture_en:
        'Deeply rooted in Pashtun hospitality (Melmastia), Qissa Khwani Bazaar storytelling heritage, rubab music, and Attan dance.',
      culture_ur:
        'پشتون مہمان نوازی، قصہ خوانی بازار کی ادبی تاریخ، رباب کی موسیقی اور اتن کے ثقافتی رقص کی سرزمین۔',
      food_en:
        'Chapli kebab, Kabuli pulao, namkeen rosh, Peshawari karahi, and green cardamom kahwa.',
      food_ur:
        'چپلی کباب، کابلی پلاؤ، نمکین روش، پشاوری کڑاہی اور الائچی والا سبز قہوہ۔',
      festivals_en:
        'Pashtun Culture Day, spring mushairas, University Town flower shows, and winter sports tournaments.',
      festivals_ur:
        'یومِ ثقافتِ پختون، بہار کے مشاعرے، پھولوں کی نمائشیں اور سردیوں کے کھیلوں کے مقابلے۔',
    },
  },
  {
    short_code: 'UOB',
    email_domain: 'uob.edu.pk',
    name: 'University of Balochistan',
    name_ur: 'جامعہ بلوچستان',
    province: 'Balochistan',
    city: 'Quetta',
    city_ur: 'کوئٹہ',
    overview_en:
      'Premier public university in Quetta surrounded by mountain peaks, bringing together Balochi, Brahui, Pashto, and Hazara heritage.',
    overview_ur:
      'کوئٹہ کے پہاڑوں کے دامن میں واقع صوبے کی نمایاں سرکاری جامعہ، جو بلوچی، براہوی، پشتو اور ہزارہ ثقافتوں کا خوبصورت مرکز ہے۔',
    guide: {
      hostels_en:
        'Heated campus hostels designed for Quetta winters, shared dining halls, and quiet mountain-view study spaces.',
      hostels_ur:
        'کوئٹہ کی سردیوں کے مطابق گرم ہاسٹلز، مشترکہ ڈائننگ ہال اور پہاڑی مناظر کے ساتھ پرسکون مطالعہ گاہیں۔',
      culture_en:
        'Rich Balochi embroidery, traditional Dochaap and Attan gatherings, scenic trips to Hanna Lake and Ziarat.',
      culture_ur:
        'خوبصورت بلوچی کڑھائی، روایتی دوچاپ اور اتن کی محفلیں، حنا جھیل اور زیارت کے دلکش مناظر۔',
      food_en:
        'Balochi sajji, dumpukht, landhi, khaddi kebab, fresh Quetta peaches and apples, and dried fruit kahwa.',
      food_ur:
        'بلوچی سجی، دمپخت، لانڈھی، کھڈی کباب، تازہ کوئٹہ آڑو و سیب اور خشک میوہ جات والا قہوہ۔',
      festivals_en:
        'Balochi Culture Day, Sibi Mela traditions, campus heritage week, and winter literary evenings.',
      festivals_ur:
        'بلوچی ثقافتی دن، سبی میلہ کی روایات، کیمپس ثقافتی ہفتہ اور سردیوں کی ادبی شامیں۔',
    },
  },
];

const COURSES = [
  { course_code: 'CS-201', title_en: 'Data Structures and Algorithms', title_ur: 'ڈیٹا اسٹرکچرز اور الگورتھمز', credits: 3, equivalent_group: 'DSA' },
  { course_code: 'CSC-211', title_en: 'Algorithms and Data Structures', title_ur: 'الگورتھمز اور ڈیٹا اسٹرکچرز', credits: 3, equivalent_group: 'DSA' },
  { course_code: 'CS-202', title_en: 'Database Systems', title_ur: 'ڈیٹا بیس سسٹمز', credits: 3, equivalent_group: 'DB' },
  { course_code: 'CS-203', title_en: 'Operating Systems', title_ur: 'آپریٹنگ سسٹمز', credits: 3, equivalent_group: 'OS' },
  { course_code: 'CS-204', title_en: 'Computer Networks', title_ur: 'کمپیوٹر نیٹ ورکس', credits: 3, equivalent_group: 'CN' },
  { course_code: 'SE-205', title_en: 'Software Engineering', title_ur: 'سافٹ ویئر انجینئرنگ', credits: 3, equivalent_group: 'SE' },
  { course_code: 'ENG-201', title_en: 'Technical Writing', title_ur: 'تکنیکی تحریر', credits: 3, equivalent_group: 'TW' },
  { course_code: 'MG-201', title_en: 'Engineering Management', title_ur: 'انجینئرنگ مینجمنٹ', credits: 3, equivalent_group: 'MGMT' },
  { course_code: 'STAT-201', title_en: 'Probability and Statistics', title_ur: 'احتمال اور شماریات', credits: 3, equivalent_group: 'STAT' },
  { course_code: 'CS-301', title_en: 'Compiler Construction', title_ur: 'کمپائلر کنسٹرکشن', credits: 3, equivalent_group: 'CC' },
  { course_code: 'CS-302', title_en: 'Distributed Systems', title_ur: 'ڈسٹری بیوٹڈ سسٹمز', credits: 3, equivalent_group: 'DS' },
  { course_code: 'CS-303', title_en: 'Information Security', title_ur: 'انفارمیشن سیکیورٹی', credits: 3, equivalent_group: 'SEC' },
];

const DEMO_PASSWORD = 'password123';

const CITY_GUIDE_LINKS = {
  Lahore: {
    historical_places_en: ['Lahore Fort', 'Badshahi Mosque', 'Shalimar Gardens'],
    historical_places_ur: ['قلعہ لاہور', 'بادشاہی مسجد', 'شالامار باغ'],
    famous_food_spots_en: ['Gawalmandi Food Street', 'Lakshmi Chowk', 'Fort Road Food Street'],
    famous_food_spots_ur: ['گوالمنڈی فوڈ اسٹریٹ', 'لکشمی چوک', 'فورٹ روڈ فوڈ اسٹریٹ'],
  },
  Karachi: {
    historical_places_en: ['Mohatta Palace', 'Quaid-e-Azam Mausoleum', 'Frere Hall'],
    historical_places_ur: ['موہٹہ پیلس', 'مزار قائد', 'فریئر ہال'],
    famous_food_spots_en: ['Burns Road Food Street', 'Do Darya', 'Port Grand'],
    famous_food_spots_ur: ['برنس روڈ فوڈ اسٹریٹ', 'دو دریا', 'پورٹ گرینڈ'],
  },
  Peshawar: {
    historical_places_en: ['Peshawar Museum', 'Bala Hisar Fort', 'Mahabat Khan Mosque'],
    historical_places_ur: ['پشاور عجائب گھر', 'بالاحصار قلعہ', 'مہابت خان مسجد'],
    famous_food_spots_en: ['Qissa Khwani Bazaar', 'Namak Mandi', 'Peshawar Saddar Food Street'],
    famous_food_spots_ur: ['قصہ خوانی بازار', 'نمک منڈی', 'پشاور صدر فوڈ اسٹریٹ'],
  },
  Quetta: {
    historical_places_en: ['Quetta Archaeological Museum', 'Miri Fort', 'Quetta Mission Church'],
    historical_places_ur: ['کوئٹہ آثار قدیمہ عجائب گھر', 'میری قلعہ', 'کوئٹہ مشن چرچ'],
    famous_food_spots_en: ['Jinnah Road Sajji Street', 'Prince Road Food Street', 'Kandahari Bazaar'],
    famous_food_spots_ur: ['جناح روڈ سجی اسٹریٹ', 'پرنس روڈ فوڈ اسٹریٹ', 'قندھاری بازار'],
  },
};

function ensureCityGuideLinks(db = getDb()) {
  const update = db.prepare(`
    UPDATE city_guides SET historical_places_en = ?, historical_places_ur = ?,
      famous_food_spots_en = ?, famous_food_spots_ur = ?
    WHERE university_id IN (SELECT id FROM universities WHERE city = ?)
  `);
  for (const [city, lists] of Object.entries(CITY_GUIDE_LINKS)) {
    update.run(JSON.stringify(lists.historical_places_en), JSON.stringify(lists.historical_places_ur),
      JSON.stringify(lists.famous_food_spots_en), JSON.stringify(lists.famous_food_spots_ur), city);
  }
}

const USERS = [
  { full_name: 'Ayesha Khan', email: 'student@pu.edu.pk', role: 'student', university: 'PU', semester: 4, courses: ['CS-201', 'CS-202', 'CS-203', 'CS-204'] },
  { full_name: 'Bilal Ahmed', email: 'student@ned.edu.pk', role: 'student', university: 'NED', semester: 4, courses: ['CS-201', 'CS-202', 'CS-203', 'CS-204'] },
  { full_name: 'Dr. Sana Tariq', email: 'focal@pu.edu.pk', role: 'focal', university: 'PU' },
  { full_name: 'Dr. Imran Malik', email: 'focal@uet.edu.pk', role: 'focal', university: 'UET' },
  { full_name: 'Dr. Kamran Siddiqui', email: 'focal@ned.edu.pk', role: 'focal', university: 'NED' },
  { full_name: 'Dr. Farah Raza', email: 'focal@uok.edu.pk', role: 'focal', university: 'UOK' },
  { full_name: 'Dr. Tariq Afridi', email: 'focal@uop.edu.pk', role: 'focal', university: 'UOP' },
  { full_name: 'Dr. Nadia Mengal', email: 'focal@uob.edu.pk', role: 'focal', university: 'UOB' },
];

const PROGRAMS = [
  {
    university: 'NED',
    created_by: 'focal@ned.edu.pk',
    title_en: 'BSCS Semester 4 Exchange',
    title_ur: 'بی ایس سی ایس سمسٹر 4 ایکسچینج',
    department: 'Computer Science',
    semester: 4,
    min_cgpa: 2.5,
    description_en: 'Full core-course alignment in Karachi with lab access and coastal city orientation.',
    description_ur: 'کراچی میں لیب سہولت اور شہر کے تعارف کے ساتھ تمام بنیادی کورسز کا مکمل ایکسچینج پروگرام۔',
    courses: ['CS-201', 'CS-202', 'CS-203', 'CS-204'], // 4/4 = 100% for PU demo student
  },
  {
    university: 'UOK',
    created_by: 'focal@uok.edu.pk',
    title_en: 'Software and Systems Exchange',
    title_ur: 'سافٹ ویئر اور سسٹمز ایکسچینج',
    department: 'Software Engineering',
    semester: 4,
    min_cgpa: 3.5,
    description_en: 'Cross-provincial track using equivalent algorithms coding (CSC-211 matches CS-201).',
    description_ur: 'متبادل کورس کوڈز کے ساتھ صوبوں کے درمیان کمپیوٹنگ ایکسچینج ٹریک۔',
    courses: ['CSC-211', 'CS-202', 'CS-204', 'ENG-201'], // 3/4 = 75% for PU demo student
  },
  {
    university: 'UOB',
    created_by: 'focal@uob.edu.pk',
    title_en: 'Core Computing Exchange',
    title_ur: 'بنیادی کمپیوٹنگ ایکسچینج',
    department: 'Computer Science',
    semester: 4,
    min_cgpa: null,
    description_en: 'Spend a semester in Quetta studying core computing with guided cultural excursions.',
    description_ur: 'ثقافتی دوروں کے ساتھ کوئٹہ میں ایک سمسٹر کے لیے بنیادی کمپیوٹنگ پروگرام۔',
    courses: ['CS-201', 'CS-203', 'CS-204'], // 3/4 = 75% for PU demo student
  },
  {
    university: 'UOP',
    created_by: 'focal@uop.edu.pk',
    title_en: 'Computing and Data Exchange',
    title_ur: 'کمپیوٹنگ اور ڈیٹا ایکسچینج',
    department: 'Computer Science',
    semester: 4,
    min_cgpa: 2.5,
    description_en: 'Half-match baseline program in Peshawar focused on data structures and databases.',
    description_ur: 'پشاور میں ڈیٹا اسٹرکچرز اور ڈیٹا بیسز پر مشتمل 50 فیصد ہم آہنگ پروگرام۔',
    courses: ['CS-201', 'CS-202', 'SE-205'], // 2/4 = 50% (exact threshold) for PU demo student
  },
  {
    university: 'UOP',
    created_by: 'focal@uop.edu.pk',
    title_en: 'Management and Writing Track',
    title_ur: 'مینجمنٹ اور تحریر ٹریک',
    department: 'Management Sciences',
    semester: 4,
    description_en: 'Below-threshold example for CS students (only 1 of 4 courses matches).',
    description_ur: 'کمپیوٹر سائنس طلبہ کے لیے کم ہم آہنگی کی مثال (صرف 1 از 4 کورسز)۔',
    courses: ['CS-201', 'MG-201', 'ENG-201'], // 1/4 = 25% (excluded)
  },
  {
    university: 'UET',
    created_by: 'focal@uet.edu.pk',
    title_en: 'Lahore CS Semester 4 Exchange',
    title_ur: 'لاہور سی ایس سمسٹر 4 ایکسچینج',
    department: 'Computer Science',
    semester: 4,
    description_en: 'Same-province test program for PU students; eligible for students from other provinces.',
    description_ur: 'پنجاب کے طلبہ کے لیے ایک ہی صوبے کا ٹیسٹ پروگرام؛ دوسرے صوبوں کے طلبہ اہل ہیں۔',
    courses: ['CS-201', 'CS-202', 'CS-203', 'CS-204'], // same province for PU, valid for NED
  },
  {
    university: 'PU',
    created_by: 'focal@pu.edu.pk',
    title_en: 'PU Computing Exchange (Incoming)',
    title_ur: 'جامعہ پنجاب کمپیوٹنگ ایکسچینج',
    department: 'Information Technology',
    semester: 4,
    description_en: 'Host program welcoming students from Sindh, KP, and Balochistan to Lahore.',
    description_ur: 'سندھ، خیبر پختونخوا اور بلوچستان کے طلبہ کے لیے لاہور میں میزبان پروگرام۔',
    courses: ['CS-201', 'CS-202', 'CS-203', 'SE-205'], // valid for NED student
  },
  {
    university: 'NED',
    created_by: 'focal@ned.edu.pk',
    title_en: 'BSCS Semester 6 Exchange',
    title_ur: 'بی ایس سی ایس سمسٹر 6 ایکسچینج',
    department: 'Computer Science',
    semester: 6,
    description_en: 'Upper-division exchange track for Semester 6 students.',
    description_ur: 'سمسٹر 6 کے طلبہ کے لیے اعلیٰ درجے کا ایکسچینج ٹریک۔',
    courses: ['CS-301', 'CS-302', 'CS-303'], // wrong semester for Sem 4
  },
];

const DEMO_APPLICATION_PROFILES = [
  {
    email: 'student@pu.edu.pk',
    full_name: 'Ayesha Khan',
    cgpa: 3.2,
    student_roll_number: 'PU-2022-CS-10421',
    matric_marks: '1012/1100',
    matric_roll: 'DEMO-M-10421',
    inter_marks: '968/1100',
    inter_roll: 'DEMO-I-20884',
    domicile_province: 'Punjab',
    culture_share:
      'I would share Punjabi poetry, Lahore’s spring festival traditions, and our family’s warm hospitality with classmates from other provinces.',
    activities: [
      { category: 'Debating', description: 'Parliamentary debate speaker at the university Urdu & English society.' },
      { category: 'Literature', description: 'Co-editor of the campus literary journal featuring student short stories.' },
    ],
  },
  {
    email: 'student@ned.edu.pk',
    full_name: 'Bilal Ahmed',
    cgpa: 3.2,
    student_roll_number: 'NED-2022-CS-31209',
    matric_marks: '985/1100',
    matric_roll: 'DEMO-M-31209',
    inter_marks: '940/1100',
    inter_roll: 'DEMO-I-41955',
    domicile_province: 'Sindh',
    culture_share:
      'I would introduce Sindhi ajrak craft, Karachi’s multilingual food culture, and stories from our coastal heritage.',
    activities: [
      { category: 'Tech Societies', description: 'Organized peer coding workshops and offline web clinics for juniors.' },
      { category: 'Sports', description: 'Member of the department cricket team and weekend badminton club.' },
    ],
  },
];

const EXTRA_NED_DEMO_APPLICANTS = [
  {
    full_name: 'Hamza Tariq',
    email: 'hamza.tariq@uop.edu.pk',
    university: 'UOP',
    semester: 4,
    courses: ['CS-201', 'CS-202', 'CS-203', 'CS-204'],
    cgpa: 3.85,
    student_roll_number: 'UOP-2021-CS-50112',
    matric_marks: '1055/1100',
    matric_roll: 'DEMO-M-50112',
    inter_marks: '1020/1100',
    inter_roll: 'DEMO-I-60448',
    domicile_province: 'Khyber Pakhtunkhwa',
    culture_share:
      'I would share Pashtun hospitality (Melmastia), green cardamom kahwa evenings, and stories from historic Qissa Khwani Bazaar.',
    activities: [
      { category: 'Sports', description: 'Captain of the University of Peshawar inter-department football team.' },
    ],
  },
  {
    full_name: 'Sara Baloch',
    email: 'sara.baloch@uob.edu.pk',
    university: 'UOB',
    semester: 4,
    courses: ['CS-201', 'CS-202', 'CS-203', 'CS-204'],
    cgpa: 2.95,
    student_roll_number: 'UOB-2022-CS-70881',
    matric_marks: '962/1100',
    matric_roll: 'DEMO-M-70881',
    inter_marks: '930/1100',
    inter_roll: 'DEMO-I-80994',
    domicile_province: 'Balochistan',
    culture_share:
      'I would share Balochi embroidery patterns, traditional Dochaap folk songs, and the warmth of Quetta’s mountain communities.',
    activities: [
      { category: 'Music', description: 'Performs folk acoustic sessions at annual cultural heritage evenings.' },
      { category: 'Arts and Crafts', description: 'Designs handmade Balochi mirror-work bookmarks for campus stalls.' },
      { category: 'Volunteering', description: 'Volunteers at weekend literacy circles for neighborhood school kids.' },
      { category: 'Tech Societies', description: 'Maintains the student open-source study notes archive.' },
    ],
  },
];

function ensureStudentCocurricular(db, userId, cultureShare, activities) {
  const profile = db
    .prepare('SELECT cocurricular_submitted_at FROM application_profiles WHERE user_id = ?')
    .get(userId);
  if (!profile || profile.cocurricular_submitted_at) return;

  const insertActivity = db.prepare(
    'INSERT OR IGNORE INTO student_activities (student_id, category, description) VALUES (?, ?, ?)'
  );
  for (const act of activities) {
    insertActivity.run(userId, act.category, act.description);
  }
  db.prepare(
    "UPDATE application_profiles SET culture_share = ?, cocurricular_submitted_at = datetime('now') WHERE user_id = ?"
  ).run(cultureShare, userId);
}

function ensureExtraNedApplicants(db = getDb()) {
  const nedProg = db
    .prepare(
      `SELECT p.id FROM programs p
       JOIN universities u ON u.id = p.host_university_id
       WHERE u.short_code = 'NED' AND p.title_en = 'BSCS Semester 4 Exchange'
       LIMIT 1`
    )
    .get();
  if (!nedProg) return;

  const placeholders = generatePlaceholderBuffers();
  const findUni = db.prepare('SELECT id FROM universities WHERE short_code = ?');
  const findUser = db.prepare('SELECT id FROM users WHERE email = ?');
  const insertUser = db.prepare(
    `INSERT INTO users (full_name, email, password_hash, role, university_id, preferred_lang)
     VALUES (?, ?, ?, 'student', ?, 'en')`
  );
  const insertStudentProfile = db.prepare(
    'INSERT OR IGNORE INTO student_profiles (user_id, current_semester) VALUES (?, ?)'
  );
  const findCourse = db.prepare('SELECT id FROM courses WHERE course_code = ?');
  const insertStudentCourse = db.prepare(
    'INSERT OR IGNORE INTO student_courses (student_id, course_id, semester) VALUES (?, ?, ?)'
  );
  const insertAppProfile = db.prepare(`
    INSERT INTO application_profiles (
      user_id, full_name, cgpa, student_roll_number, matric_marks, matric_roll, inter_marks, inter_roll,
      domicile_province, photo_file, photo_mime, cnic_file, cnic_mime, domicile_file, domicile_mime,
      culture_share, cocurricular_submitted_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'image/png', ?, 'image/png', ?, 'image/png', ?, datetime('now'))
  `);
  const insertActivity = db.prepare(
    'INSERT OR IGNORE INTO student_activities (student_id, category, description) VALUES (?, ?, ?)'
  );
  const findApp = db.prepare(
    'SELECT id FROM applications WHERE student_id = ? AND program_id = ?'
  );
  const insertApp = db.prepare(
    `INSERT INTO applications (
      student_id, program_id, student_semester, matched_count, total_student_courses, match_percent, status
    ) VALUES (?, ?, ?, 4, 4, 100, 'applied')`
  );

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const demoHash = hashPassword(DEMO_PASSWORD);

  for (const applicant of EXTRA_NED_DEMO_APPLICANTS) {
    const uni = findUni.get(applicant.university);
    if (!uni) continue;

    let user = findUser.get(applicant.email);
    let userId;
    if (!user) {
      const res = insertUser.run(applicant.full_name, applicant.email, demoHash, uni.id);
      userId = Number(res.lastInsertRowid);
    } else {
      userId = user.id;
    }

    insertStudentProfile.run(userId, applicant.semester);
    for (const code of applicant.courses) {
      const c = findCourse.get(code);
      if (c) insertStudentCourse.run(userId, c.id, applicant.semester);
    }

    const existingAp = db
      .prepare('SELECT user_id, student_roll_number, photo_file, cnic_file, domicile_file FROM application_profiles WHERE user_id = ?')
      .get(userId);
    if (!existingAp) {
      const photoFile = `demo-${crypto.randomUUID()}.png`;
      const cnicFile = `demo-${crypto.randomUUID()}.png`;
      const domicileFile = `demo-${crypto.randomUUID()}.png`;
      fs.writeFileSync(path.join(UPLOAD_DIR, photoFile), placeholders.photo);
      fs.writeFileSync(path.join(UPLOAD_DIR, cnicFile), placeholders.cnic);
      fs.writeFileSync(path.join(UPLOAD_DIR, domicileFile), placeholders.domicile);

      insertAppProfile.run(
        userId,
        applicant.full_name,
        applicant.cgpa,
        applicant.student_roll_number,
        applicant.matric_marks,
        applicant.matric_roll,
        applicant.inter_marks,
        applicant.inter_roll,
        applicant.domicile_province,
        photoFile,
        cnicFile,
        domicileFile,
        applicant.culture_share
      );
      for (const act of applicant.activities) {
        insertActivity.run(userId, act.category, act.description);
      }
    } else {
      if (!existingAp.student_roll_number) {
        db.prepare('UPDATE application_profiles SET student_roll_number = ? WHERE user_id = ?')
          .run(applicant.student_roll_number, userId);
      }
      ensureStudentCocurricular(db, userId, applicant.culture_share, applicant.activities);
    }

    if (!findApp.get(userId, nedProg.id)) {
      insertApp.run(userId, nedProg.id, applicant.semester);
    }
  }
}

function ensureDemoCgpaAndProgramMinimums(db = getDb()) {
  // Backfill CGPA 3.20 for both demo students if missing
  const updateDemoCgpa = db.prepare(
    `UPDATE application_profiles
     SET cgpa = ?
     WHERE user_id = (SELECT id FROM users WHERE email = ?)
       AND cgpa IS NULL`
  );
  for (const demo of DEMO_APPLICATION_PROFILES) {
    updateDemoCgpa.run(demo.cgpa, demo.email);
  }

  // Only backfill initial seeded min_cgpa values once (when no program has min_cgpa set yet)
  const hasAnyMin = db.prepare('SELECT 1 FROM programs WHERE min_cgpa IS NOT NULL LIMIT 1').get();
  if (!hasAnyMin) {
    const updateMin = db.prepare(
      'UPDATE programs SET min_cgpa = ? WHERE title_en = ? AND min_cgpa IS NULL'
    );
    updateMin.run(3.5, 'Software and Systems Exchange');
    updateMin.run(2.5, 'BSCS Semester 4 Exchange');
    updateMin.run(2.5, 'Computing and Data Exchange');
    updateMin.run(2.5, 'PU Computing Exchange (Incoming)');
  }
}

function ensureDemoApplicationProfiles(db = getDb()) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const placeholders = generatePlaceholderBuffers();

  const findUser = db.prepare('SELECT id FROM users WHERE email = ?');
  const findProfile = db.prepare('SELECT user_id, cgpa, student_roll_number, photo_file, cnic_file, domicile_file FROM application_profiles WHERE user_id = ?');
  const insertProfile = db.prepare(`
    INSERT INTO application_profiles (
      user_id, full_name, cgpa, student_roll_number, matric_marks, matric_roll, inter_marks, inter_roll,
      domicile_province, photo_file, photo_mime, cnic_file, cnic_mime, domicile_file, domicile_mime
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'image/png', ?, 'image/png', ?, 'image/png')
  `);

  for (const demo of DEMO_APPLICATION_PROFILES) {
    const user = findUser.get(demo.email);
    if (!user) continue;

    const existing = findProfile.get(user.id);
    if (existing) {
      if (!existing.student_roll_number) {
        db.prepare('UPDATE application_profiles SET student_roll_number = ? WHERE user_id = ?').run(demo.student_roll_number, user.id);
      }
      if (existing.cgpa === null || existing.cgpa === undefined) {
        db.prepare('UPDATE application_profiles SET cgpa = ? WHERE user_id = ?').run(demo.cgpa, user.id);
      }
      ensureStudentCocurricular(db, user.id, demo.culture_share, demo.activities);
      // Ensure placeholder files still exist on disk if someone cleaned uploads
      const fileMap = [
        [existing.photo_file, placeholders.photo],
        [existing.cnic_file, placeholders.cnic],
        [existing.domicile_file, placeholders.domicile],
      ];
      for (const [name, buf] of fileMap) {
        const target = path.join(UPLOAD_DIR, path.basename(name));
        if (!fs.existsSync(target)) {
          fs.writeFileSync(target, buf);
        }
      }
      continue;
    }

    const photoFile = `demo-${crypto.randomUUID()}.png`;
    const cnicFile = `demo-${crypto.randomUUID()}.png`;
    const domicileFile = `demo-${crypto.randomUUID()}.png`;

    fs.writeFileSync(path.join(UPLOAD_DIR, photoFile), placeholders.photo);
    fs.writeFileSync(path.join(UPLOAD_DIR, cnicFile), placeholders.cnic);
    fs.writeFileSync(path.join(UPLOAD_DIR, domicileFile), placeholders.domicile);

    insertProfile.run(
      user.id,
      demo.full_name,
      demo.cgpa,
      demo.student_roll_number,
      demo.matric_marks,
      demo.matric_roll,
      demo.inter_marks,
      demo.inter_roll,
      demo.domicile_province,
      photoFile,
      cnicFile,
      domicileFile
    );
    ensureStudentCocurricular(db, user.id, demo.culture_share, demo.activities);
  }

  ensureDemoCgpaAndProgramMinimums(db);
  ensureExtraNedApplicants(db);
}

function resetTables(db) {
  db.exec(`
    DELETE FROM applications;
    DELETE FROM student_activities;
    DELETE FROM application_profiles;
    DELETE FROM program_courses;
    DELETE FROM programs;
    DELETE FROM student_courses;
    DELETE FROM student_profiles;
    DELETE FROM sessions;
    DELETE FROM users;
    DELETE FROM courses;
    DELETE FROM city_guides;
    DELETE FROM universities;
    DELETE FROM sqlite_sequence;
  `);
}

function seedDatabase({ reset = false, db = getDb() } = {}) {
  initSchema(db);

  if (reset) {
    resetTables(db);
  } else {
    const existing = db.prepare('SELECT COUNT(*) AS count FROM universities').get();
    if (existing.count > 0) {
      ensureCityGuideLinks(db);
      ensureDemoApplicationProfiles(db);
      return { seeded: false, reason: 'Database already seeded' };
    }
  }

  db.exec('BEGIN');
  try {
    const insertUniversity = db.prepare(`
      INSERT INTO universities (name, name_ur, short_code, email_domain, province, city, city_ur, overview_en, overview_ur)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertGuide = db.prepare(`
      INSERT INTO city_guides (university_id, hostels_en, hostels_ur, culture_en, culture_ur, food_en, food_ur, festivals_en, festivals_ur)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const universityIds = {};
    for (const u of UNIVERSITIES) {
      const res = insertUniversity.run(
        u.name,
        u.name_ur,
        u.short_code,
        u.email_domain,
        u.province,
        u.city,
        u.city_ur,
        u.overview_en,
        u.overview_ur
      );
      const universityId = Number(res.lastInsertRowid);
      universityIds[u.short_code] = universityId;

      insertGuide.run(
        universityId,
        u.guide.hostels_en,
        u.guide.hostels_ur,
        u.guide.culture_en,
        u.guide.culture_ur,
        u.guide.food_en,
        u.guide.food_ur,
        u.guide.festivals_en,
        u.guide.festivals_ur
      );
    }

    const insertCourse = db.prepare(`
      INSERT INTO courses (course_code, title_en, title_ur, credits, equivalent_group)
      VALUES (?, ?, ?, ?, ?)
    `);
    const courseIds = {};
    for (const c of COURSES) {
      const res = insertCourse.run(c.course_code, c.title_en, c.title_ur, c.credits, c.equivalent_group);
      courseIds[c.course_code] = Number(res.lastInsertRowid);
    }

    const insertUser = db.prepare(`
      INSERT INTO users (full_name, email, password_hash, role, university_id, preferred_lang)
      VALUES (?, ?, ?, ?, ?, 'en')
    `);
    const insertProfile = db.prepare(`
      INSERT INTO student_profiles (user_id, current_semester)
      VALUES (?, ?)
    `);
    const insertStudentCourse = db.prepare(`
      INSERT INTO student_courses (student_id, course_id, semester)
      VALUES (?, ?, ?)
    `);

    const demoHash = hashPassword(DEMO_PASSWORD);
    const userIds = {};
    for (const user of USERS) {
      const res = insertUser.run(
        user.full_name,
        user.email,
        demoHash,
        user.role,
        universityIds[user.university]
      );
      const userId = Number(res.lastInsertRowid);
      userIds[user.email] = userId;

      if (user.role === 'student') {
        insertProfile.run(userId, user.semester);
        for (const code of user.courses) {
          insertStudentCourse.run(userId, courseIds[code], user.semester);
        }
      }
    }

    const insertProgram = db.prepare(`
      INSERT INTO programs (host_university_id, title_en, title_ur, department, semester, min_cgpa, is_active, description_en, description_ur, created_by)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `);
    const insertProgramCourse = db.prepare(`
      INSERT INTO program_courses (program_id, course_id)
      VALUES (?, ?)
    `);

    for (const p of PROGRAMS) {
      const res = insertProgram.run(
        universityIds[p.university],
        p.title_en,
        p.title_ur,
        p.department,
        p.semester,
        p.min_cgpa ?? null,
        p.description_en,
        p.description_ur,
        userIds[p.created_by]
      );
      const programId = Number(res.lastInsertRowid);
      for (const code of p.courses) {
        insertProgramCourse.run(programId, courseIds[code]);
      }
    }

    db.exec('COMMIT');
    ensureCityGuideLinks(db);
    ensureDemoApplicationProfiles(db);
    return { seeded: true };
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function getCounts(db = getDb()) {
  const tables = [
    'universities',
    'city_guides',
    'users',
    'application_profiles',
    'student_activities',
    'courses',
    'student_courses',
    'programs',
    'program_courses',
    'applications',
  ];
  const counts = {};
  for (const table of tables) {
    counts[table] = db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count;
  }
  return counts;
}

if (require.main === module) {
  const reset = process.argv.includes('--reset');
  const result = seedDatabase({ reset });
  const counts = getCounts();
  console.log(result.seeded ? 'CultureBridge database seeded.' : result.reason);
  console.log('Row counts:', counts);
  closeDb();
}

module.exports = {
  seedDatabase,
  getCounts,
  DEMO_PASSWORD,
};
