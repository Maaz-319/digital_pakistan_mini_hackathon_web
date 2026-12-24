// Every index identifies a single piece. Partitions use whole degrees.
export function diagnose(angles, selected) {
  const pieces = [...new Set(selected)];
  if (pieces.some(i => !Number.isInteger(i) || i < 0 || i >= angles.length)) return 'ask';
  if (pieces.length === 0) return 'ask';
  const area = pieces.reduce((sum, index) => sum + angles[index], 0);
  if (area === 180) return 'correct';
  if (angles.every(angle => angle === angles[0])) return 'count';
  // Two of four is the right count for equal pieces. Explore size first.
  if (pieces.length * 2 === angles.length) return 'size';
  return 'ask';
}

// The copy describes visible choices, never an inferred ability or score.
const messages = {
  brand: ['Missed Step', 'چھوٹا ہوا سبق', 'رہ گیا سبق'],
  offline: ['Ready offline', 'آف لائن تیار ہے', 'آف لائن تیار اے'],
  preparing: ['Saving for offline use…', 'سبق محفوظ ہو رہا ہے…', 'سبق سنبھال رہے آں…'],
  onlineOnly: ['Internet needed', 'انٹرنیٹ ضروری ہے', 'انٹرنیٹ چاہیدا اے'],
  unsaved: ['Progress could not be saved', 'پیش رفت محفوظ نہیں ہو سکی', 'کم سنبھالیا نئیں گیا'],
  reset: ['Start over', 'شروع سے کریں', 'فیر شروع کرو'],
  confirm: ['Start over? This clears your lesson and the two-player game on this device.', 'دوبارہ شروع کریں؟ اس آلے پر محفوظ سبق اور دو کھلاڑیوں کا کھیل مٹ جائیں گے۔', 'فیر شروع کریے؟ ایس فون توں روٹی دا سبق تے دو جَنیاں دی کھیڈ مٹ جائے گی۔'],
  start: ['Start learning', 'سبق شروع کریں', 'سبق شروع کرو'],
  continue: ['Continue learning', 'سبق جاری رکھیں', 'سبق جاری رکھو'],
  clear: ['Clear selection', 'رنگ ہٹائیں', 'رنگ مٹاؤ'],
  check: ['Check my answer', 'میرا جواب جانچیں', 'میرا جواب ویکھو'],
  next: ['Next', 'آگے بڑھیں', 'اگے چلو'],
  retry: ['Try again', 'دوبارہ کوشش کریں', 'فیر کوشش کرو'],
  another: ['Try another challenge', 'ایک اور سوال حل کریں', 'ہور سوال کرو'],
  practice: ['Let’s practise', 'آئیں مشق کریں', 'آؤ مشق کریے'],
  challenge: ['Try a new shape', 'نئی شکل آزمائیں', 'نویں شکل آزماؤ'],
  step: ['Step', 'مرحلہ', 'قدم'],
  welcomeTitle: ['Can you share one roti fairly?', 'کیا آپ ایک روٹی برابر بانٹ سکتے ہیں؟', 'کی تُسی اک روٹی برابر ونڈ سکدے او؟'],
  welcomeDesc: ['Tap a piece. Let’s discover what half really means.', 'کسی ٹکڑے کو چھوئیں۔ آئیں دیکھیں کہ آدھا کسے کہتے ہیں۔', 'اک ٹکڑے نوں چھوہو۔ آؤ ویکھیے ادھا کی ہوندا اے۔'],
  rotiTitle: ['Shade half of the roti.', 'آدھی روٹی پر رنگ بھریں۔', 'ادھی روٹی تے رنگ بھرو۔'],
  rotiDesc: ['Choose a cut. Tap pieces to shade them. Tap again to undo.', 'روٹی کاٹنے کا طریقہ چنیں۔ رنگ بھرنے کے لیے ٹکڑے کو چھوئیں۔ رنگ ہٹانے کے لیے اسے پھر چھوئیں۔', 'کٹ چنو۔ رنگ بھرن لئی ٹکڑے نوں چھوہو۔ رنگ مٹاؤن لئی فیر چھوہو۔'],
  two: ['2 equal', '۲ برابر', '۲ برابر'],
  four: ['4 equal', '۴ برابر', '۴ برابر'],
  unequal: ['4 unequal', '۴ چھوٹے بڑے', '۴ نِکّے وڈّے'],
  less: ['Less than half', 'آدھے سے کم', 'ادھے توں گھٹ'],
  more: ['More than half', 'آدھے سے زیادہ', 'ادھے توں ودھ'],
  exact: ['Exactly half!', 'بالکل آدھا!', 'بالکل ادھا!'],
  comparison: ['Compare the shaded area with a half-circle.', 'رنگے ہوئے حصے کو آدھے دائرے سے ملائیں۔', 'رنگ والے حصے نوں ادھے گول نال ملا کے ویکھو۔'],
  unequalCorrect: ['Different-sized pieces can add up to half. Yours fit the half-circle exactly!', 'چھوٹے بڑے ٹکڑے مل کر بھی آدھی روٹی بنا سکتے ہیں۔ آپ کے ٹکڑے بالکل آدھے دائرے کے برابر ہیں!', 'نِکّے وڈّے ٹکڑے وی رل کے ادھا بنا سکدے نیں۔ تہاڈے ٹکڑے بالکل ادھا بن گئے!'],
  sizeHint: ['You chose two pieces. Look at their sizes. Two out of four make half when all four are equal.', 'آپ نے دو ٹکڑے چنے۔ ان کا سائز دیکھیں۔ جب چاروں ٹکڑے برابر ہوں تو دو مل کر آدھی روٹی بناتے ہیں۔', 'تُسی دو ٹکڑے چنے۔ اوہناں دا ناپ ویکھو۔ جے چاروں برابر ہون تے کوئی وی دو رل کے ادھی روٹی بناندے نیں۔'],
  countHint: ['These pieces are equal. Can you give each person the same number?', 'یہ ٹکڑے برابر ہیں۔ کیا آپ دونوں کو ایک جتنے ٹکڑے دے سکتے ہیں؟', 'ایہ ٹکڑے برابر نیں۔ کی تُسی دوواں نوں اِکّو جِنّے ٹکڑے دے سکدے او؟'],
  diagnoseTitle: ['What would you like to try?', 'آپ کیا آزمانا چاہیں گے؟', 'تُسی کی آزمانا چاہندے او؟'],
  diagnoseDesc: ['These pieces are different sizes. We can compare shares or count equal pieces.', 'یہ ٹکڑے چھوٹے بڑے ہیں۔ ہم حصوں کا سائز دیکھ سکتے ہیں یا برابر ٹکڑے گن سکتے ہیں۔', 'ایہ ٹکڑے نِکّے وڈّے نیں۔ اسیں حصے ملا کے ویکھ سکدے آں یا برابر ٹکڑے گِن سکدے آں۔'],
  bySize: ['Compare shares', 'حصوں کا سائز دیکھیں', 'حصے ملا کے ویکھو'],
  byCount: ['Count equal pieces', 'برابر ٹکڑے گنیں', 'برابر ٹکڑے گِنو'],
  sizeTitle: ['Which roti is shared fairly?', 'کون سی روٹی برابر بٹی ہے؟', 'کیہڑی روٹی برابر ونڈی اے؟'],
  sizeDesc: ['You get the shaded part. A friend gets the rest. Choose the roti where you both get the same amount.', 'رنگ والا حصہ آپ کا ہے اور باقی آپ کے دوست کا۔ وہ روٹی چنیں جس میں دونوں کو برابر ملے۔', 'رنگ والا حصہ تہاڈا اے تے باقی تہاڈے دوست دا۔ اوہ روٹی چنو جیہدے وچ دوواں نوں برابر ملے۔'],
  wrongSize: ['One share is bigger. Look for two parts that match in size.', 'ایک حصہ بڑا ہے۔ ایسے دو حصے تلاش کریں جو سائز میں برابر ہوں۔', 'اک حصہ وڈا اے۔ دو اکّو جِڈّے حصے لبھو۔'],
  countTitle: ['Share six equal pieces.', 'چھ برابر ٹکڑے بانٹیں۔', 'چھ برابر ٹکڑے ونڈو۔'],
  countDesc: ['Shade half for you. Leave the same number for a friend.', 'اپنے لیے آدھی روٹی پر رنگ بھریں۔ اتنے ہی ٹکڑے دوست کے لیے چھوڑیں۔', 'اپنے لئی ادھی روٹی تے رنگ بھرو۔ اینے ای ٹکڑے دوست لئی چھڈو۔'],
  wrongCount: ['Count the shaded pieces and the plain ones. Aim for three each.', 'رنگین اور سادہ ٹکڑے الگ الگ گنیں۔ دونوں کے لیے تین تین ٹکڑے رکھیں۔', 'رنگ والے تے سادے ٹکڑے وکھ وکھ گِنو۔ دوواں لئی تِن تِن رکھو۔'],
  stripTitle: ['Shade half of the strip.', 'پٹی کے آدھے حصے پر رنگ بھریں۔', 'ادھی پٹّی تے رنگ بھرو۔'],
  stripDesc: ['Try this one on your own. Tap the parts you want to shade.', 'یہ سوال خود حل کریں۔ جن حصوں پر رنگ بھرنا ہے انہیں چھوئیں۔', 'ایہ سوال آپ کرو۔ جیہڑے حصے رنگنے نیں اوہناں نوں چھوہو۔'],
  stripFail: ['That wasn’t half yet. Let’s practise, then try a different strip.', 'ابھی آدھی پٹی پر رنگ نہیں بھرا۔ آئیں مشق کریں، پھر ایک نئی پٹی آزمائیں۔', 'ہجے ادھی نئیں بنی۔ آؤ مشق کریے تے فیر نویں پٹّی آزمائیے۔'],
  doneTitle: ['Well done!', 'شاباش!', 'شاباش!'],
  doneDesc: ['You explored the roti and found half of a strip.', 'آپ نے روٹی پر مشق کی اور آدھی پٹی پہچان لی۔', 'تُسی روٹی تے مشق کیتی تے پٹّی دا ادھا لبھ لیا۔'],
  firstYes: ['You solved the strip on your first try.', 'آپ نے پٹی کا سوال پہلی کوشش میں حل کر لیا۔', 'تُسی پہلی واری ای پٹّی دا سوال حل کر لیا۔'],
  firstNo: ['You solved a new strip after practice.', 'مشق کے بعد آپ نے نئی پٹی کا سوال حل کر لیا۔', 'تُسی مشق توں بعد نویں پٹّی دا سوال حل کر لیا۔'],
  attempts: ['Attempts', 'کوششیں', 'کوششاں'],
  stripAttempts: ['Strip attempts', 'پٹی کے سوال کی کوششیں', 'پٹّی دیاں کوششاں'],
  practised: ['Extra practice', 'اضافی مشق', 'ہور مشق'],
  sizeLabel: ['Equal shares', 'برابر حصے', 'برابر حصے'],
  countLabel: ['Counting equal pieces', 'برابر ٹکڑوں کی گنتی', 'برابر ٹکڑے گِننے'],
  none: ['None needed', 'ضرورت نہیں پڑی', 'لوڑ نئیں پئی']
};

export function t(lang, key) {
  return messages[key]?.[lang === 'pa' ? 2 : lang === 'ur' ? 1 : 0] ?? key;
}

