"use strict";

const LANGUAGE_KEY = "sahi-daam-language-v1";
const urduTranslations = {
  "Sahi Daam home": "صحیح دام، صفحۂ آغاز",
  "Sahi Daam — Shop with confidence": "صحیح دام — اعتماد کے ساتھ خریداری",
  "Compare Lahore grocery prices and local sellers on Sahi Daam.": "صحیح دام پر لاہور کے راشن کے نرخوں اور مقامی دکانداروں کا موازنہ کریں۔",
  "Main navigation": "مرکزی نیویگیشن",
  "Bazaar": "بازار",
  "DC rates": "سرکاری نرخ",
  "For shops": "دکانداروں کے لیے",
  "About": "تعارف",
  "Switch to Urdu": "اردو میں کریں",
  "Switch to English": "انگریزی میں کریں",
  "LAHORE GROCERY PRICE CHECK": "لاہور · اشیائے خورونوش کی قیمتیں",
  "LAHORE · GROCERY PRICE CHECK": "لاہور · اشیائے خورونوش کی قیمتیں",
  "Find groceries at fair prices.": "مناسب قیمت پر راشن تلاش کریں۔",
  "Compare grocery prices across local sellers.": "مقامی دکانداروں کی قیمتوں کا موازنہ کریں۔",
  "Search groceries, shops, owners, or neighborhoods": "اشیائے خورونوش، دکان، مالک یا علاقے تلاش کریں",
  "Search groceries, shops, owners, or areas...": "اشیائے خورونوش، دکان، مالک یا علاقے تلاش کریں...",
  "Search": "تلاش",
  "Filters": "فلٹر",
  "Filter and prioritize": "فلٹر اور ترجیح",
  "Close filters": "فلٹر بند کریں",
  "Home delivery only": "صرف ہوم ڈیلیوری",
  "Prioritize": "ترجیح دیں",
  "Closest match": "قریب ترین",
  "Nearest shop by sample distance": "نمونہ فاصلے کے مطابق قریب ترین دکان",
  "Cheapest price": "سب سے کم قیمت",
  "Lowest price for the searched grocery": "تلاش کردہ چیز کی کم ترین قیمت",
  "Best rated": "بہترین درجہ بندی",
  "Rating first, then review count": "پہلے درجہ بندی، پھر جائزوں کی تعداد",
  "Popular": "مشہور",
  "GOOD SHOPS, FAIR DEALS": "اچھی دکانیں، مناسب دام",
  "Suggested vendors": "تجویز کردہ دکانیں",
  "A few local shops to explore.": "دیکھنے کے لیے چند مقامی دکانیں۔",
  "Back to shops": "دکانوں پر واپس جائیں",
  "DC rate board": "سرکاری نرخ نامہ",
  "Compare a market quote with the reference rate, then open the Punjab price-monitoring portal if it looks high.": "بازار کی قیمت کا حوالہ نرخ سے موازنہ کریں۔ قیمت زیادہ ہو تو پنجاب قیمت پورٹل کھولیں۔",
  "Check a market price": "بازار کی قیمت جانچیں",
  "Enter the grocery and the price quoted by the seller.": "چیز اور دکاندار کی بتائی ہوئی قیمت درج کریں۔",
  "Product name": "چیز کا نام",
  "e.g. Tomato": "مثلاً ٹماٹر",
  "Market price (Rs)": "بازار کی قیمت (روپے)",
  "Enter quoted price": "بتائی گئی قیمت درج کریں",
  "Check price": "قیمت جانچیں",
  "Report this price to Punjab": "یہ قیمت پنجاب کو رپورٹ کریں",
  "Opens the official Punjab Qeemat portal in a new tab. Sign-in is required; Sahi Daam does not prefill or submit a report.": "پنجاب قیمت کا سرکاری پورٹل نئے ٹیب میں کھلے گا۔ سائن اِن ضروری ہے؛ صحیح دام رپورٹ نہیں بھرتا یا جمع نہیں کرتا۔",
  "Common grocery reference rates": "عام اشیائے خورونوش کے حوالہ نرخ",
  "Figures are illustrative, not verified government prices.": "یہ مثال کے نرخ ہیں، سرکاری نرخوں کی تصدیق نہیں۔",
  "Check Punjab Qeemat": "پنجاب قیمت دیکھیں",
  "Our promise: be clear about the source.": "ہمارا وعدہ: ماخذ واضح رکھنا۔",
  "A real service should show the date and source of every official rate update.": "حقیقی سروس میں ہر سرکاری نرخ کی تازہ کاری کی تاریخ اور ماخذ دکھانا چاہیے۔",
  "FOR LOCAL GROCERS": "مقامی کریانہ دکانداروں کے لیے",
  "Put your shop on the map.": "اپنی دکان کو نمایاں کریں۔",
  "Create your shop profile and list prices customers can compare.": "اپنی دکان کا پروفائل بنائیں اور قیمتیں درج کریں تاکہ گاہک موازنہ کر سکیں۔",
  "Your shop profile": "آپ کی دکان کا پروفائل",
  "Saved only on this device.": "صرف اسی ڈیوائس پر محفوظ ہوگا۔",
  "Shop name": "دکان کا نام",
  "e.g. Rehmat General Store": "مثلاً رحمت جنرل اسٹور",
  "Your name": "آپ کا نام",
  "Shop owner": "دکان کا مالک",
  "Neighbourhood": "علاقہ",
  "e.g. Anarkali": "مثلاً انارکلی",
  "Contact number": "رابطہ نمبر",
  "We offer home delivery": "ہم ہوم ڈیلیوری فراہم کرتے ہیں",
  "Save shop profile": "دکان کا پروفائل محفوظ کریں",
  "Add a grocery price": "اشیائے خورونوش کی قیمت شامل کریں",
  "Compare your price with the reference rate.": "اپنی قیمت کا حوالہ نرخ سے موازنہ کریں۔",
  "Grocery": "چیز",
  "Your price": "آپ کی قیمت",
  "e.g. 120": "مثلاً 120",
  "Add price": "قیمت شامل کریں",
  "Your profile stays on this device. Secure accounts and online ordering are not connected.": "آپ کا پروفائل اسی ڈیوائس پر رہے گا۔ محفوظ اکاؤنٹس اور آن لائن آرڈرنگ دستیاب نہیں۔",
  "YOUR SAHI DAAM": "آپ کا صحیح دام",
  "Shopping with confidence starts here.": "اعتماد کے ساتھ خریداری یہاں سے شروع ہوتی ہے۔",
  "Browse shops and compare prices without creating an account.": "اکاؤنٹ بنائے بغیر دکانیں دیکھیں اور قیمتوں کا موازنہ کریں۔",
  "No sign-in needed": "سائن اِن کی ضرورت نہیں",
  "Search groceries and open shop profiles. Account registration and delivery ordering are not available yet.": "اشیائے خورونوش تلاش کریں اور دکانوں کے پروفائل دیکھیں۔ اکاؤنٹ بنانا اور ڈیلیوری آرڈر فی الحال دستیاب نہیں۔",
  "Explore the bazaar": "بازار دیکھیں",
  "© Sahi Daam · Built on the principle of honesty.": "© صحیح دام · دیانت داری کے اصول پر قائم۔",
  "Seller listings, ratings and distances are illustrative; rates are not official.": "دکانوں کی فہرست، درجہ بندی اور فاصلے مثال کے طور پر ہیں؛ نرخ سرکاری نہیں۔",
  "WELCOME TO SAHI DAAM": "صحیح دام میں خوش آمدید",
  "How would you like to continue?": "آپ کیسے آگے بڑھنا چاہیں گے؟",
  "Choose how you would like to explore Sahi Daam.": "منتخب کریں کہ آپ صحیح دام کیسے دیکھنا چاہتے ہیں۔",
  "Continue as customer": "گاہک کے طور پر جاری رکھیں",
  "Compare groceries and nearby shop prices": "اشیائے خورونوش اور قریبی دکانوں کی قیمتوں کا موازنہ کریں",
  "Continue as vendor": "دکاندار کے طور پر جاری رکھیں",
  "Set up your local shop profile": "اپنی مقامی دکان کا پروفائل بنائیں",
  "This selection does not create an account or sign you in.": "اس انتخاب سے اکاؤنٹ نہیں بنے گا اور نہ ہی سائن اِن ہوگا۔",
  "Loading grocery shops…": "کریانے کی دکانیں لوڈ ہو رہی ہیں…",
  "Fair price": "مناسب قیمت",
  "less": "کم",
  "more": "زیادہ",
  "Average": "اوسط",
  "Doubtful": "مشکوک",
  "Very honest": "بہت دیانت دار",
  "Honest": "دیانت دار",
  "Mostly honest": "زیادہ تر دیانت دار",
  "Based on a {rating} average rating from {reviews} reviews": "{reviews} جائزوں کی اوسط درجہ بندی {rating} پر مبنی",
  "No customer feedback yet": "ابھی تک گاہکوں کی رائے نہیں",
  "1st": "اول",
  "2nd": "دوم",
  "3rd": "سوم",
  "Top shops for {product}": "{product} کے لیے نمایاں دکانیں",
  "Shops matching “{query}”": "“{query}” سے ملتی دکانیں",
  "{count} local vendors to explore": "دیکھنے کے لیے {count} مقامی دکانیں",
  "{count} matching {comparisonType}": "{count} ملتی جلتی {comparisonType}",
  "{count} {comparisonType} · Comparing {product} per {unit}": "{count} {comparisonType} · {product} کی فی {unit} قیمت کا موازنہ",
  "shops": "دکانیں",
  "home-delivery shops": "ہوم ڈیلیوری والی دکانیں",
  " · Home delivery": " · ہوم ڈیلیوری",
  "No vendors match these filters. Try changing your filters.": "ان فلٹرز سے کوئی دکان نہیں ملی۔ فلٹر تبدیل کر کے دیکھیں۔",
  "No groceries or shops match “{query}”. Try a product, shop name, or neighborhood.": "“{query}” سے کوئی چیز یا دکان نہیں ملی۔ چیز، دکان یا علاقے کا نام آزمائیں۔",
  "No shops have listed {product}{delivery} yet. Try another grocery or browse all shops.": "ابھی کسی دکان نے {product}{delivery} درج نہیں کیا۔ کوئی اور چیز تلاش کریں یا تمام دکانیں دیکھیں۔",
  " with home delivery": " ہوم ڈیلیوری کے ساتھ",
  "View {shop} details": "{shop} کی تفصیل دیکھیں",
  "{rank} place": "{rank} مقام",
  "Distance unavailable": "فاصلہ دستیاب نہیں",
  "~{distance} km": "تقریباً {distance} کلومیٹر",
  "Per {unit}": "فی {unit}",
  "Home delivery": "ہوم ڈیلیوری",
  "In-store": "دکان سے خریداری",
  "LOCAL GROCERY SHOP": "مقامی کریانے کی دکان",
  "{shop} shop banner": "{shop} دکان کا بینر",
  "Representative photo for {shop}": "{shop} کی نمائندہ تصویر",
  "{area} · Shopkeeper {owner}": "{area} · دکاندار {owner}",
  "({reviews} reviews)": "({reviews} جائزے)",
  "About this shop": "اس دکان کے بارے میں",
  "Your local shop profile.": "آپ کی مقامی دکان کا پروفائل۔",
  "In-store shopping": "دکان سے خریداری",
  "Search Google Maps": "گوگل میپس پر تلاش کریں",
  "View contact number": "رابطہ نمبر دیکھیں",
  "Products & prices": "اشیاء اور قیمتیں",
  "Compared with the reference rate.": "حوالہ نرخ سے موازنہ۔",
  "Review this shop": "اس دکان کا جائزہ",
  "Give a review": "جائزہ دیں",
  "Rate your purchase, attach a receipt image, and leave feedback.": "اپنی خریداری کی درجہ بندی کریں، رسید کی تصویر لگائیں اور اپنی رائے دیں۔",
  "Rating": "درجہ بندی",
  "Choose a rating": "درجہ بندی منتخب کریں",
  "1 — Poor": "1 — کمزور",
  "2 — Fair": "2 — مناسب",
  "3 — Good": "3 — اچھی",
  "4 — Very good": "4 — بہت اچھی",
  "5 — Excellent": "5 — بہترین",
  "Receipt photo": "رسید کی تصویر",
  "Choose a JPG, PNG, or WebP receipt image (maximum 2 MB). Receipt images are not displayed publicly; purchases are not verified in this demo.": "JPG، PNG یا WebP رسید کی تصویر منتخب کریں (زیادہ سے زیادہ 2 MB)۔ رسید عوامی طور پر نہیں دکھائی جاتی؛ اس نمونے میں خریداری کی تصدیق نہیں ہوتی۔",
  "No receipt image selected": "رسید کی تصویر منتخب نہیں کی گئی",
  "Feedback": "آپ کی رائے",
  "Describe your experience…": "اپنا تجربہ بیان کریں…",
  "Submit review": "جائزہ جمع کریں",
  "Submitting review…": "جائزہ جمع ہو رہا ہے…",
  "Review saved. The shop's rating and ranking have been updated.": "جائزہ محفوظ ہو گیا۔ دکان کی درجہ بندی اور رینکنگ اپ ڈیٹ ہو گئی ہے۔",
  "Select a rating from 1 to 5.": "1 سے 5 تک درجہ بندی منتخب کریں۔",
  "Add feedback between 1 and 1000 characters.": "1 سے 1000 حروف میں اپنی رائے لکھیں۔",
  "Choose a JPG, PNG, or WebP image no larger than 2 MB.": "2 MB سے چھوٹی JPG، PNG یا WebP تصویر منتخب کریں۔",
  "Reviews are not enabled for device-only demo shops.": "صرف اسی ڈیوائس پر محفوظ نمونہ دکانوں کے لیے جائزے دستیاب نہیں۔",
  "Could not submit the review. Please try again.": "جائزہ جمع نہیں ہو سکا۔ دوبارہ کوشش کریں۔",
  "No prices listed yet.": "ابھی کوئی قیمت درج نہیں۔",
  "The grocery catalog is still loading.": "اشیائے خورونوش کی فہرست ابھی لوڈ ہو رہی ہے۔",
  "Search for a grocery, shop, or neighborhood.": "چیز، دکان یا علاقے کا نام تلاش کریں۔",
  "The grocery catalog could not load. Start the app with `python3 server.py` from the app folder.": "اشیائے خورونوش کی فہرست لوڈ نہیں ہو سکی۔ ایپ فولڈر سے `python3 server.py` چلا کر ایپ شروع کریں۔",
  "Start the local app server to load groceries and shops.": "اشیائے خورونوش اور دکانیں لوڈ کرنے کے لیے مقامی سرور شروع کریں۔",
  "No reference found for “{product}”. Choose a grocery from the suggestions.": "“{product}” کا حوالہ نرخ نہیں ملا۔ تجاویز میں سے کوئی چیز منتخب کریں۔",
  "Enter a valid market price greater than zero.": "صفر سے زیادہ درست بازار قیمت درج کریں۔",
  "High · {difference} per {unit} above the reference rate of {reference}.": "زیادہ · {unit} کے حساب سے {difference}، حوالہ نرخ {reference} سے زیادہ۔",
  "Fine · {difference} per {unit} below the reference rate of {reference}.": "مناسب · {unit} کے حساب سے {difference}، حوالہ نرخ {reference} سے کم۔",
  "Fine · matches the reference rate of {reference} per {unit}.": "مناسب · قیمت حوالہ نرخ {reference} فی {unit} کے برابر ہے۔",
  "Shop contact:": "دکان سے رابطہ:",
  "03XX-XXX-XXXX (placeholder only; not a real number)": "03XX-XXX-XXXX (صرف نمونہ، اصل نمبر نہیں)",
  "Shop profile saved on this device.": "دکان کا پروفائل اسی ڈیوائس پر محفوظ ہو گیا۔",
  "Couldn't save the profile. Check browser storage and try again.": "پروفائل محفوظ نہیں ہو سکا۔ براؤزر اسٹوریج دیکھ کر دوبارہ کوشش کریں۔",
  "Save your shop profile first.": "پہلے اپنی دکان کا پروفائل محفوظ کریں۔",
  "Enter a valid product price.": "درست قیمت درج کریں۔",
  "Price added to your shop listing.": "آپ کی دکان کی فہرست میں قیمت شامل ہو گئی۔",
  "Couldn't save that price. Check browser storage and try again.": "قیمت محفوظ نہیں ہو سکی۔ براؤزر اسٹوریج دیکھ کر دوبارہ کوشش کریں۔",
  "Could not read the demo shop profile.": "نمونہ دکان کا پروفائل پڑھا نہیں جا سکا۔",
  "Could not load the sample catalog from SQLite.": "SQLite سے نمونہ فہرست لوڈ نہیں ہو سکی۔",
  "Could not save the demo shop profile.": "نمونہ دکان کا پروفائل محفوظ نہیں ہو سکا۔",
  "Could not save the demo grocery price.": "نمونہ قیمت محفوظ نہیں ہو سکی۔",
  "A neighborhood grocery serving fresh produce and everyday essentials.": "محلے کی کریانہ دکان، جہاں تازہ سبزیاں اور روزمرہ کی ضروری اشیاء دستیاب ہیں۔",
  "A local grocery offering everyday staples and household basics.": "مقامی کریانہ دکان پر روزمرہ کا راشن اور گھریلو بنیادی اشیاء دستیاب ہیں۔",
  "A neighborhood grocery with home delivery for everyday essentials.": "محلے کی کریانہ دکان، روزمرہ کی ضروری اشیاء کی ہوم ڈیلیوری کے ساتھ۔",
  "Fresh produce and everyday groceries for the neighborhood.": "محلے کے لیے تازہ سبزیاں اور روزمرہ کا راشن۔",
  "Fresh produce and pantry essentials for everyday shopping.": "روزمرہ خریداری کے لیے تازہ سبزیاں اور باورچی خانے کی ضروری اشیاء۔",
  "A neighborhood stop for produce, staples, and household basics.": "سبزیوں، راشن اور گھریلو بنیادی اشیاء کے لیے محلے کی دکان۔",
  "Daily groceries selected for freshness and value.": "تازگی اور مناسب قیمت کے لیے منتخب روزمرہ راشن۔",
  "Everyday groceries and kitchen staples in one place.": "روزمرہ کا راشن اور باورچی خانے کی بنیادی اشیاء ایک ہی جگہ۔",
  "A family grocery shop with produce and household essentials.": "سبزیوں اور گھریلو ضروریات والی خاندانی کریانہ دکان۔",
  "A well-stocked pantry for daily cooking and grocery needs.": "روزانہ کھانا پکانے اور راشن کی ضروریات کے لیے مکمل اسٹاک۔",
  "Local produce, grains, and everyday household supplies.": "مقامی سبزیاں، اناج اور روزمرہ گھریلو سامان۔",
  "Fresh groceries and kitchen essentials with convenient delivery.": "تازہ راشن اور باورچی خانے کی اشیاء، آسان ڈیلیوری کے ساتھ۔",
  "A convenient local source for fresh and packaged groceries.": "تازہ اور پیک شدہ راشن کے لیے مقامی اور آسان دکان۔",
  "Produce, dairy, and pantry staples for neighborhood homes.": "محلے کے گھروں کے لیے سبزیاں، دودھ کی اشیاء اور راشن۔",
  "Fresh food and daily grocery essentials from a local shop.": "مقامی دکان سے تازہ خوراک اور روزمرہ راشن۔",
  "A neighborhood pantry for produce, staples, and dairy.": "سبزیوں، راشن اور دودھ کی اشیاء کے لیے محلے کی دکان۔",
  "Everyday grocery items and household cooking essentials.": "روزمرہ راشن اور گھر میں کھانا پکانے کی ضروری اشیاء۔",
  "Fresh produce and daily necessities for nearby families.": "قریبی خاندانوں کے لیے تازہ سبزیاں اور روزمرہ ضروریات۔",
  "Seasonal produce and pantry basics for everyday meals.": "روزمرہ کھانوں کے لیے موسمی سبزیاں اور راشن کی بنیادی اشیاء۔",
  "A local shop for groceries, fresh produce, and staples.": "راشن، تازہ سبزیوں اور بنیادی اشیاء کی مقامی دکان۔",
  "Convenient groceries and home delivery for daily needs.": "روزمرہ ضروریات کا راشن، آسان ہوم ڈیلیوری کے ساتھ۔",
  "Produce, pantry goods, and household grocery essentials.": "سبزیاں، باورچی خانے کا سامان اور گھریلو راشن۔",
  "Fresh groceries and daily staples for neighborhood kitchens.": "محلے کے باورچی خانوں کے لیے تازہ راشن اور روزمرہ کی اشیاء۔",
  "A local grocery selection covering produce and packaged goods.": "تازہ سبزیوں اور پیک شدہ اشیاء سمیت مقامی راشن۔",
  "Everyday essentials and fresh groceries with easy delivery.": "روزمرہ ضروریات اور تازہ راشن، آسان ڈیلیوری کے ساتھ۔",
  "Fresh produce, dairy, and pantry essentials for local homes.": "مقامی گھروں کے لیے تازہ سبزیاں، دودھ اور راشن کی ضروری اشیاء۔",
  "A neighborhood grocery with a broad range of daily staples.": "روزمرہ راشن کی وسیع اقسام والی محلے کی دکان۔",
  "Groceries and fresh produce for everyday neighborhood shopping.": "محلے کی روزمرہ خریداری کے لیے راشن اور تازہ سبزیاں۔",
  "A local source for grains, produce, and kitchen essentials.": "اناج، سبزیوں اور باورچی خانے کی ضروری اشیاء کی مقامی دکان۔",
  "Daily grocery delivery with produce and pantry essentials.": "سبزیوں اور راشن کی ضروری اشیاء کی روزانہ ڈیلیوری۔",
};

let currentLanguage = "en";
try {
  currentLanguage = localStorage.getItem(LANGUAGE_KEY) === "ur" ? "ur" : "en";
} catch (error) {
  console.error("Could not read the saved language preference.", error);
}

const t = (text, values = {}) => {
  const translated = currentLanguage === "ur" ? urduTranslations[text] || text : text;
  return translated.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? `{${key}}`);
};
const productName = (product) => currentLanguage === "ur" ? product.nameUr || product.name : product.name;
const unitName = (unit) => currentLanguage === "ur"
  ? ({ kg: "کلوگرام", litre: "لیٹر", dozen: "درجن" })[unit] || unit
  : unit;
const money = (amount) => `${currentLanguage === "ur" ? "روپے" : "Rs"} ${Number(amount).toLocaleString(currentLanguage === "ur" ? "ur-PK" : "en-PK")}`;

let products = [];
let shops = [];

const STORAGE_KEY = "sahi-daam-demo-vendor-v1";
const ROLE_KEY = "sahi-daam-demo-role-v1";
const SUGGESTED_SHOP_LIMIT = 6;
const MAX_RECEIPT_BYTES = 2 * 1024 * 1024;
const MAX_FEEDBACK_LENGTH = 1000;
const ALLOWED_RECEIPT_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const getProduct = (id) => products.find((product) => product.id === id);
const storedVendor = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch (error) {
    console.error("Could not read the demo shop profile.", error);
    return null;
  }
};

let activeProduct = null;
let homeDeliveryOnly = false;
let shopPriority = "closest";
let selectedShop = null;
const SHOP_HISTORY_KEY = "sahiDaamShopId";
let shopBackPending = false;
let vendorSearchQuery = "";
let toastTimer;
let rateDateValue = null;
let dcCheckState = null;
let contactRevealed = false;
let reviewFormOpen = false;
let reviewStatusMessage = null;
let reviewDraft = { rating: "", feedback: "" };
let reviewReceiptFile = null;
let reviewSubmitting = false;

const quickPicks = document.querySelector("#quickPicks");
const fullRateList = document.querySelector("#fullRateList");
const shopList = document.querySelector("#shopList");
const resultCaption = document.querySelector("#resultCaption");
const rankingLabel = document.querySelector("#rankingLabel");
const filterControl = document.querySelector("#filterControl");
const filterButton = document.querySelector("#filterButton");
const filterMenu = document.querySelector("#filterMenu");
const filterClose = document.querySelector("#filterClose");
const homeDeliveryFilter = document.querySelector("#homeDeliveryFilter");
const cheapestPriority = document.querySelector("#cheapestPriority");
const searchInput = document.querySelector("#productSearch");
const dcPriceForm = document.querySelector("#dcPriceForm");
const vendorForm = document.querySelector("#vendorForm");
const listingForm = document.querySelector("#listingForm");

function renderRateRows(container, items) {
  container.innerHTML = items.map((product) => `
    <div class="rate-row">
      <span class="product-row-label"><img class="product-thumbnail" src="${escapeHtml(product.image)}" alt="" loading="lazy" />${escapeHtml(productName(product))}</span>
      <strong>${money(product.dc)} <small>${escapeHtml(t("Per {unit}", { unit: unitName(product.unit) }))}</small></strong>
    </div>`).join("");
}

function renderQuickPicks() {
  quickPicks.innerHTML = products.slice(0, 4).map((product) => `
    <button class="quick-chip${product.id === activeProduct?.id ? " selected" : ""}" type="button" data-product="${product.id}">${escapeHtml(productName(product))}</button>
  `).join("");
}

function normalizeSearch(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function matchesSearch(query, ...values) {
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
  const searchableText = normalizeSearch(values.filter(Boolean).join(" "));
  return terms.length > 0 && terms.every((term) => searchableText.includes(term));
}

function findProduct(query) {
  const normalizedQuery = normalizeSearch(query);
  if (!normalizedQuery) return null;
  return products.find((product) => (
    normalizeSearch(product.name) === normalizedQuery
    || normalizeSearch(product.nameUr) === normalizedQuery
    || normalizeSearch(product.id) === normalizedQuery
  )) || products.find((product) => matchesSearch(query, product.name, product.nameUr, product.id));
}

function renderCatalogLoading() {
  resultCaption.textContent = t("Loading grocery shops…");
  rankingLabel.hidden = true;
  shopList.setAttribute("aria-busy", "true");
  shopList.innerHTML = Array.from({ length: 6 }, () => `
    <div class="shop-skeleton" aria-hidden="true">
      <div class="skeleton-banner skeleton-shimmer"></div>
      <div class="skeleton-content">
        <div class="skeleton-avatar skeleton-shimmer"></div>
        <div class="skeleton-lines">
          <span class="skeleton-shimmer"></span>
          <span class="skeleton-shimmer"></span>
        </div>
        <span class="skeleton-footer skeleton-shimmer"></span>
      </div>
    </div>`).join("");
}

function getAllShops() {
  const allShops = [...shops];
  const vendor = storedVendor();
  if (vendor?.shopName && vendor.prices && Object.keys(vendor.prices).length) {
    allShops.push({
      id: "your-demo-shop", name: vendor.shopName, owner: vendor.ownerName, area: vendor.area,
      rating: 5, reviews: 0, delivery: Boolean(vendor.delivery),
      profileImage: "assets/vendors/al-madina-profile.jpg",
      bannerImage: "assets/vendors/al-madina-banner.jpg",
      bio: "Your local shop profile.", phone: vendor.phone, prices: vendor.prices, isDemoVendor: true,
    });
  }

  return allShops;
}

function compareShopRating(a, b) {
  return Number(b.rating) - Number(a.rating) || Number(b.reviews) - Number(a.reviews);
}

function getVisibleShops() {
  const shopsToRank = getAllShops()
    .filter((shop) => !homeDeliveryOnly || shop.delivery)
    .filter((shop) => !vendorSearchQuery || matchesSearch(vendorSearchQuery, shop.name, shop.owner, shop.area))
    .filter((shop) => !activeProduct || Number.isFinite(Number(shop.prices[activeProduct.id])))
    .map((shop) => {
      const sampleDistanceKm = Number(shop.sampleDistanceKm);
      return {
        ...shop,
        distanceKm: Number.isFinite(sampleDistanceKm) && sampleDistanceKm >= 0 ? sampleDistanceKm : null,
      };
    });

  const compareDistance = (a, b) => {
    if (a.distanceKm === null) return b.distanceKm === null ? 0 : 1;
    if (b.distanceKm === null) return -1;
    return a.distanceKm - b.distanceKm;
  };
  const comparePrice = (a, b) => activeProduct
    ? Number(a.prices[activeProduct.id]) - Number(b.prices[activeProduct.id])
    : 0;

  return shopsToRank.sort((a, b) => {
    if (shopPriority === "cheapest" && activeProduct) {
      return comparePrice(a, b) || compareDistance(a, b) || compareShopRating(a, b);
    }
    if (shopPriority === "best-rated") {
      return compareShopRating(a, b) || compareDistance(a, b) || comparePrice(a, b);
    }
    return compareDistance(a, b) || compareShopRating(a, b) || comparePrice(a, b);
  });
}

function getSuggestedShops() {
  return getAllShops()
    .filter((shop) => !homeDeliveryOnly || shop.delivery)
    .map((shop) => {
      const sampleDistanceKm = Number(shop.sampleDistanceKm);
      return {
        ...shop,
        distanceKm: Number.isFinite(sampleDistanceKm) && sampleDistanceKm >= 0 ? sampleDistanceKm : null,
      };
    })
    .sort(compareShopRating)
    .slice(0, SUGGESTED_SHOP_LIMIT);
}

function verdict(price, dc) {
  const difference = Number(price) - dc;
  if (difference === 0) return { text: t("Fair price"), kind: "fair" };
  return {
    text: `${money(Math.abs(difference))} ${t(difference < 0 ? "less" : "more")}`,
    kind: difference < 0 ? "fair" : "above",
  };
}

function sellerTrustAssessment(shop) {
  const rating = Number(shop.rating);
  const reviews = Number(shop.reviews);
  let level = "average";
  let label = "Average";

  if (Number.isFinite(rating) && Number.isFinite(reviews)) {
    if (rating < 3.5 && reviews >= 10) {
      level = "doubtful";
      label = "Doubtful";
    } else if (rating >= 4.8 && reviews >= 100) {
      level = "very-honest";
      label = "Very honest";
    } else if (rating >= 4.6 && reviews >= 50) {
      level = "honest";
      label = "Honest";
    } else if (rating >= 4.3 && reviews >= 25) {
      level = "mostly-honest";
      label = "Mostly honest";
    }
  }

  const evidence = Number.isFinite(rating) && Number.isFinite(reviews) && reviews > 0
    ? t("Based on a {rating} average rating from {reviews} reviews", { rating: rating.toFixed(1), reviews })
    : t("No customer feedback yet");
  return { level, label: t(label), evidence };
}

function renderTrustTag(shop, placementClass) {
  const assessment = sellerTrustAssessment(shop);
  return `<span class="trust-tag trust-${assessment.level} ${placementClass}" title="${escapeHtml(assessment.evidence)}">${assessment.label}</span>`;
}

function renderShops() {
  shopList.setAttribute("aria-busy", "false");
  if (!activeProduct && shopPriority === "cheapest") {
    shopPriority = "closest";
    document.querySelector('input[name="shopPriority"][value="closest"]').checked = true;
  }
  cheapestPriority.disabled = !activeProduct;
  const hasSearch = Boolean(activeProduct || vendorSearchQuery);
  const visibleShops = hasSearch ? getVisibleShops() : getSuggestedShops();
  const comparisonType = t(homeDeliveryOnly ? "home-delivery shops" : "shops");
  const priorityLabels = {
    closest: "Closest match",
    cheapest: "Cheapest price",
    "best-rated": "Best rated",
  };
  document.querySelector("#shopsTitle").textContent = !hasSearch
    ? t("Suggested vendors")
    : activeProduct
      ? t("Top shops for {product}", { product: productName(activeProduct).toLowerCase() })
      : t("Shops matching “{query}”", { query: vendorSearchQuery });
  rankingLabel.hidden = !hasSearch;
  rankingLabel.textContent = `${t(priorityLabels[shopPriority])}${homeDeliveryOnly ? t(" · Home delivery") : ""}`;
  resultCaption.textContent = !hasSearch
    ? t("{count} local vendors to explore", { count: visibleShops.length })
    : vendorSearchQuery
      ? t("{count} matching {comparisonType}", { count: visibleShops.length, comparisonType })
      : t("{count} {comparisonType} · Comparing {product} per {unit}", {
        count: visibleShops.length,
        comparisonType,
        product: productName(activeProduct).toLowerCase(),
        unit: unitName(activeProduct.unit),
      });

  if (!visibleShops.length) {
    shopList.innerHTML = !hasSearch
      ? `<div class="empty-state">${t("No vendors match these filters. Try changing your filters.")}</div>`
      : vendorSearchQuery
      ? `<div class="empty-state">${t("No groceries or shops match “{query}”. Try a product, shop name, or neighborhood.", { query: escapeHtml(vendorSearchQuery) })}</div>`
      : `<div class="empty-state">${t("No shops have listed {product}{delivery} yet. Try another grocery or browse all shops.", {
        product: escapeHtml(productName(activeProduct).toLowerCase()),
        delivery: homeDeliveryOnly ? t(" with home delivery") : "",
      })}</div>`;
    return;
  }

  shopList.innerHTML = visibleShops.map((shop, index) => {
    const price = activeProduct ? Number(shop.prices[activeProduct.id]) : null;
    const comparison = activeProduct ? verdict(price, activeProduct.dc) : null;
    const trustTag = renderTrustTag(shop, "shop-trust-tag");
    const awardRank = hasSearch ? ["1st", "2nd", "3rd"][index] : null;
    const displayedRank = awardRank ? t(awardRank) : null;
    const rankAward = awardRank
      ? `<span class="rank-award rank-award-${index + 1}" role="img" aria-label="${escapeHtml(t("{rank} place", { rank: displayedRank }))}"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m8 3 4 3 4-3 3 2-2 5H7L5 5l3-2Zm4 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm-2.5 9.3L8 22l4-2 4 2-1.5-2.7"/></svg><span>${displayedRank}</span></span>`
      : "";
    const distanceText = shop.distanceKm === null
      ? t("Distance unavailable")
      : t("~{distance} km", { distance: shop.distanceKm.toFixed(1) });
    const badgeIcon = !comparison
      ? ""
      : comparison.kind === "fair"
      ? '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>'
      : '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>';
    const productCard = activeProduct ? `
      <span class="shop-card-footer">
        <span class="shop-product-card">
          <img class="shop-product-image" src="${escapeHtml(activeProduct.image)}" alt="" loading="lazy" />
          <span class="shop-product-info">
            <strong>${escapeHtml(productName(activeProduct))}</strong>
            <small>${escapeHtml(t("Per {unit}", { unit: unitName(activeProduct.unit) }))}</small>
          </span>
          <span class="shop-product-price">
            <strong>${money(price)}</strong>
            <span class="honest-badge ${comparison.kind === "above" ? "above" : ""}">${badgeIcon}${comparison.text}</span>
          </span>
        </span>
      </span>` : "";
    const ratingIcon = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/></svg>';
    return `
      <button class="shop-card" type="button" data-shop="${shop.id}" style="--card-index:${Math.min(index, 9)}" aria-label="${escapeHtml(t("View {shop} details", { shop: shop.name }))}">
        <span class="shop-card-banner"><img src="${escapeHtml(shop.bannerImage)}" alt="" loading="lazy" />${rankAward}</span>
        <span class="shop-card-content">
          <span class="shop-card-heading">
            <span class="shop-avatar"><img src="${escapeHtml(shop.profileImage)}" alt="" loading="lazy" /></span>
            <span class="shop-info">
              <span class="shop-title-line"><h3>${escapeHtml(shop.name)}</h3><span class="shop-rating">${ratingIcon}${shop.rating.toFixed(1)}<small>${escapeHtml(t("({reviews} reviews)", { reviews: shop.reviews }))}</small></span></span>
              <span class="shop-trust-line">${trustTag}</span>
              <span class="shop-meta"><span>${escapeHtml(shop.area)}</span><span class="shop-distance"><img class="meta-icon" src="assets/icons/map-pin.svg" alt="" />${escapeHtml(distanceText)}</span>${shop.delivery ? `<span class="delivery-tag"><img class="meta-icon" src="assets/icons/truck.svg" alt="" />${escapeHtml(t("Home delivery"))}</span>` : `<span class="store-tag"><img class="meta-icon" src="assets/icons/store.svg" alt="" />${escapeHtml(t("In-store"))}</span>`}</span>
            </span>
          </span>
          ${productCard}
        </span>
      </button>`;
  }).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function setProduct(product) {
  activeProduct = product;
  vendorSearchQuery = "";
  searchInput.value = productName(product);
  document.querySelector("#shopsTitle").textContent = t("Top shops for {product}", { product: productName(product).toLowerCase() });
  renderQuickPicks();
  renderShops();
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  setLocalizedMessage(toast, message);
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2800);
}

function renderReviewSection(shop) {
  if (shop.isDemoVendor) {
    return `<section class="review-section">
      <p class="review-note">${t("Reviews are not enabled for device-only demo shops.")}</p>
    </section>`;
  }

  const ratingOptions = [
    ["1", "1 — Poor"],
    ["2", "2 — Fair"],
    ["3", "3 — Good"],
    ["4", "4 — Very good"],
    ["5", "5 — Excellent"],
  ].map(([value, label]) => `
    <option value="${value}"${reviewDraft.rating === value ? " selected" : ""}>${t(label)}</option>
  `).join("");

  return `<section class="review-section" aria-labelledby="reviewSectionTitle">
    <div class="review-section-heading">
      <div>
        <h2 id="reviewSectionTitle">${t("Review this shop")}</h2>
        <p>${t("Rate your purchase, attach a receipt image, and leave feedback.")}</p>
      </div>
      <button class="button button-outline review-toggle" type="button" aria-expanded="${reviewFormOpen}" aria-controls="reviewForm" data-review-toggle>
        ${t("Give a review")}
      </button>
    </div>
    <form class="review-form" id="reviewForm" ${reviewFormOpen ? "" : "hidden"}>
      <div class="review-form-grid">
        <label class="review-field">
          <span>${t("Rating")}</span>
          <select id="reviewRating" name="rating" required>
            <option value="" disabled${reviewDraft.rating ? "" : " selected"}>${t("Choose a rating")}</option>
            ${ratingOptions}
          </select>
        </label>
        <label class="review-field">
          <span>${t("Receipt photo")}</span>
          <input id="reviewReceipt" name="receipt" type="file" accept="image/jpeg,image/png,image/webp" aria-required="true" />
          <small class="review-file-name" id="reviewFileName">${escapeHtml(reviewReceiptFile?.name || t("No receipt image selected"))}</small>
        </label>
        <label class="review-field review-feedback-field">
          <span>${t("Feedback")}</span>
          <textarea id="reviewFeedback" name="feedback" rows="4" maxlength="${MAX_FEEDBACK_LENGTH}" required placeholder="${escapeHtml(t("Describe your experience…"))}">${escapeHtml(reviewDraft.feedback)}</textarea>
        </label>
      </div>
      <p class="review-note">${t("Choose a JPG, PNG, or WebP receipt image (maximum 2 MB). Receipt images are not displayed publicly; purchases are not verified in this demo.")}</p>
      <button class="button button-dark review-submit" type="submit" ${reviewSubmitting ? "disabled" : ""}>${t(reviewSubmitting ? "Submitting review…" : "Submit review")}</button>
    </form>
    <p class="review-message${reviewStatusMessage && reviewStatusMessage !== "Review saved. The shop's rating and ranking have been updated." ? " error" : ""}" id="reviewMessage" role="status" aria-live="polite">${reviewStatusMessage ? t(reviewStatusMessage) : ""}</p>
  </section>`;
}

function renderShopProfile(shop) {
  const reviewSection = renderReviewSection(shop);
  const productsWithPrices = products.filter((product) => Number.isFinite(Number(shop.prices[product.id])));
  const trustTag = renderTrustTag(shop, "profile-trust-tag");
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${shop.name}, ${shop.area}, Lahore, Pakistan`)}`;
  const productCards = productsWithPrices.map((product) => {
    const price = Number(shop.prices[product.id]);
    const comparison = verdict(price, product.dc);
    return `<article class="profile-product">
      <img src="${escapeHtml(product.image)}" alt="${escapeHtml(productName(product))}" loading="lazy" />
      <div class="profile-product-info">
        <h3>${escapeHtml(productName(product))}</h3>
        <p>${money(price)} <span>${escapeHtml(t("Per {unit}", { unit: unitName(product.unit) }))}</span></p>
        <small class="dialog-verdict ${comparison.kind === "above" ? "above" : ""}">${escapeHtml(comparison.text)}</small>
      </div>
    </article>`;
  }).join("");
  const ratingIcon = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/></svg>';

  document.querySelector("#shopProfileDetails").innerHTML = `
    <article class="vendor-profile">
      <div class="profile-banner">
        <img src="${escapeHtml(shop.bannerImage)}" alt="${escapeHtml(t("{shop} shop banner", { shop: shop.name }))}" />
      </div>
      <div class="profile-heading">
        <img class="profile-avatar" src="${escapeHtml(shop.profileImage)}" alt="${escapeHtml(t("Representative photo for {shop}", { shop: shop.name }))}" />
        <div class="profile-heading-copy">
          <span class="section-kicker">${t("LOCAL GROCERY SHOP")}</span>
          <h1 id="shopProfileName">${escapeHtml(shop.name)}</h1>
          <p class="profile-location"><img class="profile-location-icon" src="assets/icons/map-pin.svg" alt="" />${escapeHtml(t("{area} · Shopkeeper {owner}", { area: shop.area, owner: shop.owner }))}</p>
          ${trustTag}
        </div>
        <span class="profile-rating">${ratingIcon}${shop.rating.toFixed(1)} <small>${escapeHtml(t("({reviews} reviews)", { reviews: shop.reviews }))}</small></span>
      </div>
      <div class="profile-body">
        <section class="profile-about">
          <div class="profile-about-copy">
            <div class="profile-about-description">
              <h2>${t("About this shop")}</h2>
              <p>${escapeHtml(t(shop.bio))}</p>
            </div>
            <div class="profile-delivery">
              <span class="profile-delivery-tag ${shop.delivery ? "available" : "in-store"}">
                <img src="assets/icons/${shop.delivery ? "truck" : "store"}.svg" alt="" />
                ${t(shop.delivery ? "Home delivery" : "In-store shopping")}
              </span>
            </div>
          </div>
          <div class="profile-actions">
            <div class="profile-action-buttons">
              <a class="button button-outline profile-maps" href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer">
                <img class="profile-action-icon" src="assets/icons/map-pin.svg" alt="" />
                ${t("Search Google Maps")}
                <img class="profile-external-icon" src="assets/icons/external-link.svg" alt="" />
              </a>
              <button class="button button-dark profile-contact" type="button" data-contact="${escapeHtml(shop.id)}">${t("View contact number")}</button>
            </div>
            <div class="contact-reveal" id="contactReveal" aria-live="polite"></div>
          </div>
        </section>
        <section class="profile-listings" aria-labelledby="profileProductsTitle">
          <div class="profile-listings-heading"><div><h2 id="profileProductsTitle">${t("Products & prices")}</h2><p>${t("Compared with the reference rate.")}</p></div></div>
          <div class="profile-product-grid">${productCards || `<p class="muted">${t("No prices listed yet.")}</p>`}</div>
        </section>
        ${reviewSection}
      </div>
    </article>`;
}

function openShop(shopId, restoreFromHistory = false) {
  const shop = getVisibleShops().find((item) => item.id === shopId) || shops.find((item) => item.id === shopId);
  if (!shop) return;
  if (!restoreFromHistory) {
    history.pushState({ [SHOP_HISTORY_KEY]: shop.id }, "", window.location.href);
  }
  selectedShop = shop;
  contactRevealed = false;
  reviewFormOpen = false;
  reviewStatusMessage = null;
  reviewDraft = { rating: "", feedback: "" };
  reviewReceiptFile = null;
  reviewSubmitting = false;
  renderShopProfile(shop);
  navigateTo("shop");
}

function closeShopProfile() {
  selectedShop = null;
  contactRevealed = false;
  reviewFormOpen = false;
  reviewStatusMessage = null;
  reviewDraft = { rating: "", feedback: "" };
  reviewReceiptFile = null;
  reviewSubmitting = false;
  navigateTo("bazaar");
}

function returnToBazaar() {
  if (shopBackPending) return;
  if (selectedShop && history.state?.[SHOP_HISTORY_KEY] === selectedShop.id) {
    shopBackPending = true;
    history.back();
    return;
  }
  closeShopProfile();
}

function updateReviewMessage(message) {
  reviewStatusMessage = message;
  const status = document.querySelector("#reviewMessage");
  if (status) {
    setLocalizedMessage(status, message);
    status.classList.toggle("error", message !== "Review saved. The shop's rating and ranking have been updated.");
  }
}

function clearReviewMessage() {
  reviewStatusMessage = null;
  const status = document.querySelector("#reviewMessage");
  if (!status) return;
  status.textContent = "";
  delete status.dataset.i18nMessage;
  status.classList.remove("error");
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Receipt image could not be read"));
        return;
      }
      const separator = reader.result.indexOf(",");
      if (separator < 0) {
        reject(new Error("Receipt image data is invalid"));
        return;
      }
      resolve(reader.result.slice(separator + 1));
    });
    reader.addEventListener("error", () => reject(reader.error || new Error("Receipt image could not be read")));
    reader.readAsDataURL(file);
  });
}

async function handleReviewSubmit(event) {
  event.preventDefault();
  if (reviewSubmitting) return;
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  if (!selectedShop || selectedShop.isDemoVendor) {
    updateReviewMessage("Reviews are not enabled for device-only demo shops.");
    return;
  }

  const rating = reviewDraft.rating;
  const feedback = reviewDraft.feedback.trim();
  if (!rating || !["1", "2", "3", "4", "5"].includes(rating)) {
    updateReviewMessage("Select a rating from 1 to 5.");
    return;
  }
  if (!feedback || feedback.length > MAX_FEEDBACK_LENGTH) {
    updateReviewMessage("Add feedback between 1 and 1000 characters.");
    return;
  }
  if (!reviewReceiptFile || !ALLOWED_RECEIPT_TYPES.has(reviewReceiptFile.type)) {
    updateReviewMessage("Choose a JPG, PNG, or WebP image no larger than 2 MB.");
    return;
  }
  if (reviewReceiptFile.size > MAX_RECEIPT_BYTES) {
    updateReviewMessage("Choose a JPG, PNG, or WebP image no larger than 2 MB.");
    return;
  }

  reviewSubmitting = true;
  const submitButton = form.querySelector(".review-submit");
  submitButton.disabled = true;
  submitButton.textContent = t("Submitting review…");
  try {
    const receiptData = await readFileAsBase64(reviewReceiptFile);
    const response = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        vendorId: selectedShop.id,
        rating,
        feedback,
        receipt: { mimeType: reviewReceiptFile.type, data: receiptData },
      }),
    });
    const result = await response.json();
    if (!response.ok) {
      if (result.error === "receipt_too_large" || result.error === "invalid_receipt") {
        updateReviewMessage("Choose a JPG, PNG, or WebP image no larger than 2 MB.");
      } else if (result.error === "vendor_not_found") {
        updateReviewMessage("Reviews are not enabled for device-only demo shops.");
      } else if (result.error === "invalid_rating") {
        updateReviewMessage("Select a rating from 1 to 5.");
      } else if (result.error === "invalid_feedback") {
        updateReviewMessage("Add feedback between 1 and 1000 characters.");
      } else {
        updateReviewMessage("Could not submit the review. Please try again.");
      }
      return;
    }

    const updatedShop = shops.find((shop) => shop.id === result.vendorId);
    if (!updatedShop || !Number.isFinite(result.rating) || !Number.isInteger(result.reviews)) {
      throw new Error("Review response did not contain a valid updated shop rating");
    }
    updatedShop.rating = result.rating;
    updatedShop.reviews = result.reviews;
    selectedShop = updatedShop;
    reviewFormOpen = false;
    reviewStatusMessage = "Review saved. The shop's rating and ranking have been updated.";
    reviewDraft = { rating: "", feedback: "" };
    reviewReceiptFile = null;
    reviewSubmitting = false;
    renderShopProfile(selectedShop);
    renderContactReveal();
    renderShops();
  } catch (error) {
    console.error("Could not submit the customer review.", error);
    updateReviewMessage("Could not submit the review. Please try again.");
  } finally {
    reviewSubmitting = false;
    const currentSubmitButton = document.querySelector("#reviewForm .review-submit");
    if (currentSubmitButton) {
      currentSubmitButton.disabled = false;
      currentSubmitButton.textContent = t("Submit review");
    }
  }
}

function navigateTo(page) {
  const pageIds = { bazaar: "bazaarPage", rates: "ratesPage", vendor: "vendorPage", account: "accountPage", shop: "shopPage" };
  document.querySelectorAll(".page").forEach((section) => {
    const active = section.id === pageIds[page];
    section.hidden = !active;
    section.classList.toggle("active", active);
  });
  document.querySelectorAll(".nav-button").forEach((button) => {
    const active = page !== "shop" && button.dataset.pageLink === page;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  if (page === "vendor") loadVendorForm();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function loadVendorForm() {
  const vendor = storedVendor();
  if (vendor) {
    for (const [name, value] of Object.entries(vendor)) {
      const field = vendorForm.elements.namedItem(name);
      if (field && field.type === "checkbox") field.checked = Boolean(value);
      else if (field && typeof value === "string") field.value = value;
    }
  }
  renderVendorListings(vendor);
}

function renderVendorListings(vendor = storedVendor()) {
  const container = document.querySelector("#vendorListings");
  if (!vendor?.prices || !Object.keys(vendor.prices).length) {
    container.innerHTML = "";
    return;
  }
  container.innerHTML = Object.entries(vendor.prices).map(([id, price]) => {
    const product = getProduct(id);
    return product
      ? `<div class="vendor-listing-row"><span class="product-row-label"><img class="product-thumbnail" src="${escapeHtml(product.image)}" alt="" loading="lazy" />${escapeHtml(productName(product))} <small>${escapeHtml(t("Per {unit}", { unit: unitName(product.unit) }))}</small></span><strong>${money(price)}</strong></div>`
      : "";
  }).join("");
}

function renderRateDate() {
  if (!rateDateValue) return;
  document.querySelector("#rateDate").textContent = new Intl.DateTimeFormat(currentLanguage === "ur" ? "ur-PK" : "en-PK", {
    day: "numeric", month: "long", year: "numeric",
  }).format(new Date(`${rateDateValue}T00:00:00`));
}

function renderDcCheckResult() {
  if (!dcCheckState) return;
  const result = document.querySelector("#dcCheckResult");
  const reportButton = document.querySelector("#reportVendorButton");
  result.classList.remove("high");
  result.classList.add("visible");
  if (dcCheckState.type === "missing") {
    result.textContent = t("No reference found for “{product}”. Choose a grocery from the suggestions.", { product: dcCheckState.product });
    reportButton.hidden = true;
    return;
  }
  if (dcCheckState.type === "invalid") {
    result.textContent = t("Enter a valid market price greater than zero.");
    reportButton.hidden = true;
    return;
  }

  const { type, difference, unit, reference } = dcCheckState;
  result.textContent = type === "high"
    ? t("High · {difference} per {unit} above the reference rate of {reference}.", {
      difference: money(difference), unit, reference: money(reference),
    })
    : difference < 0
      ? t("Fine · {difference} per {unit} below the reference rate of {reference}.", {
        difference: money(Math.abs(difference)), unit, reference: money(reference),
      })
      : t("Fine · matches the reference rate of {reference} per {unit}.", {
        reference: money(reference), unit,
      });
  result.classList.toggle("high", type === "high");
  reportButton.hidden = type !== "high";
}

function setLocalizedMessage(element, message) {
  element.dataset.i18nMessage = message;
  element.textContent = t(message);
}

function renderContactReveal() {
  if (!contactRevealed || !selectedShop) return;
  const reveal = document.querySelector("#contactReveal");
  if (selectedShop.isDemoVendor) {
    const number = selectedShop.phone;
    const phoneHref = number.replace(/[^\d+]/g, "");
    reveal.innerHTML = `<p>${t("Shop contact:")} <a href="tel:${escapeHtml(phoneHref)}">${escapeHtml(number)}</a></p>`;
  } else {
    reveal.innerHTML = `<p>${escapeHtml(t(selectedShop.demoPhone || "03XX-XXX-XXXX (placeholder only; not a real number)"))}</p>`;
  }
  document.querySelector("[data-contact]").hidden = true;
}

function applyLanguage() {
  document.documentElement.lang = currentLanguage;
  document.documentElement.dir = currentLanguage === "ur" ? "rtl" : "ltr";
  document.title = t("Sahi Daam — Shop with confidence");
  document.querySelector('meta[name="description"]').content = t("Compare Lahore grocery prices and local sellers on Sahi Daam.");
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
    element.placeholder = t(element.dataset.i18nPlaceholder);
  });
  document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
    element.setAttribute("aria-label", t(element.dataset.i18nAriaLabel));
  });
  document.querySelectorAll("[data-language-toggle]").forEach((button) => {
    button.textContent = currentLanguage === "ur" ? "English" : "اردو";
    button.setAttribute("aria-label", t(currentLanguage === "ur" ? "Switch to English" : "Switch to Urdu"));
  });
  document.querySelectorAll("[data-i18n-message]").forEach((element) => {
    element.textContent = t(element.dataset.i18nMessage);
  });

  if (activeProduct) searchInput.value = productName(activeProduct);
  if (products.length) {
    renderRateDate();
    renderRateRows(fullRateList, products);
    renderQuickPicks();
    renderShops();
    fillSearchSuggestions();
    const selectedProduct = document.querySelector("#vendorProduct").value;
    fillVendorProductOptions();
    document.querySelector("#vendorProduct").value = selectedProduct;
    renderVendorListings();
    if (dcCheckState) renderDcCheckResult();
    if (selectedShop) {
      renderShopProfile(selectedShop);
      renderContactReveal();
    }
  } else {
    renderCatalogLoading();
  }
}

function handleSearch(event) {
  event.preventDefault();
  if (!products.length) {
    showToast("The grocery catalog is still loading.");
    return;
  }
  const query = searchInput.value.trim();
  if (!query) {
    vendorSearchQuery = "";
    activeProduct = null;
    renderQuickPicks();
    renderShops();
    showToast("Search for a grocery, shop, or neighborhood.");
    searchInput.focus();
    return;
  }

  const normalizedQuery = normalizeSearch(query);
  const found = findProduct(query);
  const exactProductMatch = found && [
    found.name,
    found.nameUr,
    found.id,
  ].some((value) => normalizeSearch(value) === normalizedQuery);
  const hasShopMatch = getAllShops().some((shop) => matchesSearch(query, shop.name, shop.owner, shop.area));
  if (found && (exactProductMatch || !hasShopMatch)) {
    setProduct(found);
  } else {
    activeProduct = null;
    vendorSearchQuery = query;
    renderQuickPicks();
    renderShops();
  }
  document.querySelector("#shopsTitle").scrollIntoView({ behavior: "smooth", block: "center" });
}

function fillSearchSuggestions() {
  const suggestions = new Set(products.map(productName));
  shops.forEach((shop) => {
    suggestions.add(shop.name);
    suggestions.add(shop.owner);
    suggestions.add(shop.area);
  });
  document.querySelector("#catalogSuggestions").innerHTML = [...suggestions]
    .map((suggestion) => `<option value="${escapeHtml(suggestion)}"></option>`)
    .join("");
}

function fillVendorProductOptions() {
  document.querySelector("#vendorProduct").innerHTML = products.map((product) => `<option value="${product.id}">${escapeHtml(productName(product))} · ${t("DC rates")} ${money(product.dc)}/${escapeHtml(unitName(product.unit))}</option>`).join("");
  document.querySelector("#commonProductOptions").innerHTML = products
    .map((product) => `<option value="${escapeHtml(productName(product))}"></option>`).join("");
}

async function loadCatalog() {
  renderCatalogLoading();
  try {
    const response = await fetch("/api/catalog", { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Catalog request failed with status ${response.status}`);
    const catalog = await response.json();
    if (!Array.isArray(catalog.products) || !Array.isArray(catalog.vendors) || !catalog.products.length) {
      throw new Error("Catalog response is missing products or vendors");
    }

    products = catalog.products;
    shops = catalog.vendors;
    activeProduct = null;
    rateDateValue = catalog.rateDate;
    renderRateDate();
    renderRateRows(fullRateList, products);
    renderQuickPicks();
    renderShops();
    fillSearchSuggestions();
    fillVendorProductOptions();
    document.querySelector("#searchButton").disabled = false;
  } catch (error) {
    console.error("Could not load the sample catalog from SQLite.", error);
    const catalogError = document.querySelector("#catalogError");
    catalogError.hidden = false;
    setLocalizedMessage(catalogError, "The grocery catalog could not load. Start the app with `python3 server.py` from the app folder.");
    shopList.setAttribute("aria-busy", "false");
    shopList.innerHTML = `<div class="empty-state">${t("Start the local app server to load groceries and shops.")}</div>`;
  }
}

applyLanguage();
loadCatalog();
if (!sessionStorage.getItem(ROLE_KEY)) {
  document.querySelector("#roleDialog").showModal();
}

document.querySelector("#searchForm").addEventListener("submit", handleSearch);
document.querySelectorAll("[data-language-toggle]").forEach((button) => {
  button.addEventListener("click", () => {
    currentLanguage = currentLanguage === "ur" ? "en" : "ur";
    try {
      localStorage.setItem(LANGUAGE_KEY, currentLanguage);
    } catch (error) {
      console.error("Could not save the language preference.", error);
    }
    applyLanguage();
  });
});
filterButton.addEventListener("click", () => {
  filterMenu.hidden = !filterMenu.hidden;
  filterButton.setAttribute("aria-expanded", String(!filterMenu.hidden));
});
filterClose.addEventListener("click", () => {
  filterMenu.hidden = true;
  filterButton.setAttribute("aria-expanded", "false");
  filterButton.focus();
});
filterMenu.addEventListener("change", (event) => {
  if (event.target === homeDeliveryFilter) {
    homeDeliveryOnly = homeDeliveryFilter.checked;
  } else if (event.target.name === "shopPriority") {
    shopPriority = event.target.value;
  } else {
    return;
  }
  renderShops();
});
document.addEventListener("click", (event) => {
  if (!filterMenu.hidden && !filterControl.contains(event.target)) {
    filterMenu.hidden = true;
    filterButton.setAttribute("aria-expanded", "false");
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !filterMenu.hidden) {
    filterMenu.hidden = true;
    filterButton.setAttribute("aria-expanded", "false");
    filterButton.focus();
  }
});
dcPriceForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(dcPriceForm);
  const enteredName = String(formData.get("product")).trim();
  const product = findProduct(enteredName);
  const quotedPrice = Number(formData.get("price"));

  if (!product) {
    dcCheckState = { type: "missing", product: enteredName };
  } else if (!Number.isFinite(quotedPrice) || quotedPrice <= 0) {
    dcCheckState = { type: "invalid" };
  } else {
    const difference = quotedPrice - product.dc;
    dcCheckState = {
      type: difference > 0 ? "high" : "fine",
      difference,
      unit: unitName(product.unit),
      reference: product.dc,
    };
  }
  renderDcCheckResult();
});
quickPicks.addEventListener("click", (event) => {
  const button = event.target.closest("[data-product]");
  if (!button) return;
  const product = getProduct(button.dataset.product);
  if (product) {
    setProduct(product);
  }
});
shopList.addEventListener("click", (event) => {
  const card = event.target.closest("[data-shop]");
  if (card) openShop(card.dataset.shop);
});
window.addEventListener("popstate", (event) => {
  shopBackPending = false;
  const shopId = event.state?.[SHOP_HISTORY_KEY];
  if (typeof shopId === "string") {
    openShop(shopId, true);
  } else if (selectedShop) {
    closeShopProfile();
  }
});
document.addEventListener("click", (event) => {
  const pageLink = event.target.closest("[data-page-link]");
  if (pageLink) {
    event.preventDefault();
    if (pageLink.dataset.pageLink === "bazaar" && selectedShop) {
      returnToBazaar();
    } else {
      navigateTo(pageLink.dataset.pageLink);
    }
  }
  const contactButton = event.target.closest("[data-contact]");
  if (contactButton && selectedShop) {
    contactRevealed = true;
    renderContactReveal();
  }
  const reviewToggle = event.target.closest("[data-review-toggle]");
  if (reviewToggle) {
    reviewFormOpen = !reviewFormOpen;
    const form = document.querySelector("#reviewForm");
    form.hidden = !reviewFormOpen;
    reviewToggle.setAttribute("aria-expanded", String(reviewFormOpen));
    if (reviewFormOpen) form.querySelector("#reviewRating").focus();
  }
});
document.addEventListener("input", (event) => {
  if (event.target.id === "reviewFeedback") {
    reviewDraft.feedback = event.target.value;
    clearReviewMessage();
  }
});
document.addEventListener("change", (event) => {
  if (event.target.id === "reviewRating") {
    reviewDraft.rating = event.target.value;
    clearReviewMessage();
  }
  if (event.target.id === "reviewReceipt") {
    const file = event.target.files?.[0] || null;
    if (!file) {
      reviewReceiptFile = null;
      document.querySelector("#reviewFileName").textContent = t("No receipt image selected");
      clearReviewMessage();
      return;
    }
    if (!ALLOWED_RECEIPT_TYPES.has(file.type) || file.size > MAX_RECEIPT_BYTES) {
      reviewReceiptFile = null;
      event.target.value = "";
      document.querySelector("#reviewFileName").textContent = t("No receipt image selected");
      updateReviewMessage("Choose a JPG, PNG, or WebP image no larger than 2 MB.");
      return;
    }
    reviewReceiptFile = file;
    document.querySelector("#reviewFileName").textContent = file.name;
    clearReviewMessage();
  }
});
document.addEventListener("submit", (event) => {
  if (event.target.id === "reviewForm") handleReviewSubmit(event);
});
document.querySelectorAll("[data-role]").forEach((button) => {
  button.addEventListener("click", () => {
    const role = button.dataset.role;
    sessionStorage.setItem(ROLE_KEY, role);
    document.querySelector("#roleDialog").close();
    navigateTo(role === "vendor" ? "vendor" : "bazaar");
  });
});
vendorForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const previous = storedVendor() || { prices: {} };
  const formData = new FormData(vendorForm);
  const vendor = {
    shopName: String(formData.get("shopName")).trim(),
    ownerName: String(formData.get("ownerName")).trim(),
    area: String(formData.get("area")).trim(),
    phone: String(formData.get("phone")).trim(),
    delivery: formData.get("delivery") === "on",
    prices: previous.prices || {},
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vendor));
    setLocalizedMessage(document.querySelector("#vendorMessage"), "Shop profile saved on this device.");
    renderVendorListings(vendor);
    renderShops();
    showToast("Shop profile saved on this device.");
  } catch (error) {
    console.error("Could not save the demo shop profile.", error);
    setLocalizedMessage(document.querySelector("#vendorMessage"), "Couldn't save the profile. Check browser storage and try again.");
  }
});
listingForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const vendor = storedVendor();
  if (!vendor?.shopName) {
    setLocalizedMessage(document.querySelector("#listingMessage"), "Save your shop profile first.");
    return;
  }
  const formData = new FormData(listingForm);
  const productId = String(formData.get("product"));
  const price = Number(formData.get("price"));
  if (!getProduct(productId) || !Number.isFinite(price) || price <= 0) {
    setLocalizedMessage(document.querySelector("#listingMessage"), "Enter a valid product price.");
    return;
  }
  vendor.prices[productId] = price;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vendor));
    setLocalizedMessage(document.querySelector("#listingMessage"), "Price added to your shop listing.");
    listingForm.elements.namedItem("price").value = "";
    renderVendorListings(vendor);
    renderShops();
  } catch (error) {
    console.error("Could not save the demo grocery price.", error);
    setLocalizedMessage(document.querySelector("#listingMessage"), "Couldn't save that price. Check browser storage and try again.");
  }
});
