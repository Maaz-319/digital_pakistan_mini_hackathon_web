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
  brand: ['Missed Step', 'چھوٹا ہوا سبق'],
  offline: ['Ready offline', 'آف لائن تیار ہے'],
  preparing: ['Saving for offline use…', 'سبق محفوظ ہو رہا ہے…'],
  onlineOnly: ['Internet needed', 'انٹرنیٹ ضروری ہے'],
  unsaved: ['Progress could not be saved', 'پیش رفت محفوظ نہیں ہو سکی'],
  reset: ['Start over', 'شروع سے کریں'],
  confirm: ['Start over? This will clear your saved lesson on this device.', 'دوبارہ شروع کریں؟ اس آلے پر محفوظ سبق کی پیش رفت مٹ جائے گی۔'],
  start: ['Start learning', 'سبق شروع کریں'],
  continue: ['Continue learning', 'سبق جاری رکھیں'],
  clear: ['Clear selection', 'رنگ ہٹائیں'],
  check: ['Check my answer', 'میرا جواب جانچیں'],
  next: ['Next', 'آگے بڑھیں'],
  retry: ['Try again', 'دوبارہ کوشش کریں'],
  another: ['Try another challenge', 'ایک اور سوال حل کریں'],
  practice: ['Let’s practise', 'آئیں مشق کریں'],
  challenge: ['Try a new shape', 'نئی شکل آزمائیں'],
  step: ['Step', 'مرحلہ'],
  welcomeTitle: ['Can you share one roti fairly?', 'کیا آپ ایک روٹی برابر بانٹ سکتے ہیں؟'],
  welcomeDesc: ['Tap a piece. Let’s discover what half really means.', 'کسی ٹکڑے کو چھوئیں۔ آئیں دیکھیں کہ آدھا کسے کہتے ہیں۔'],
  rotiTitle: ['Shade half of the roti.', 'آدھی روٹی پر رنگ بھریں۔'],
  rotiDesc: ['Choose a cut. Tap pieces to shade them. Tap again to undo.', 'روٹی کاٹنے کا طریقہ چنیں۔ رنگ بھرنے کے لیے ٹکڑے کو چھوئیں۔ رنگ ہٹانے کے لیے اسے پھر چھوئیں۔'],
  two: ['2 equal', '۲ برابر'],
  four: ['4 equal', '۴ برابر'],
  unequal: ['4 unequal', '۴ چھوٹے بڑے'],
  less: ['Less than half', 'آدھے سے کم'],
  more: ['More than half', 'آدھے سے زیادہ'],
  exact: ['Exactly half!', 'بالکل آدھا!'],
  comparison: ['Compare the shaded area with a half-circle.', 'رنگے ہوئے حصے کو آدھے دائرے سے ملائیں۔'],
  unequalCorrect: ['Different-sized pieces can add up to half. Yours fit the half-circle exactly!', 'چھوٹے بڑے ٹکڑے مل کر بھی آدھی روٹی بنا سکتے ہیں۔ آپ کے ٹکڑے بالکل آدھے دائرے کے برابر ہیں!'],
  sizeHint: ['You chose two pieces. Look at their sizes. Two out of four make half when all four are equal.', 'آپ نے دو ٹکڑے چنے۔ ان کا سائز دیکھیں۔ جب چاروں ٹکڑے برابر ہوں تو دو مل کر آدھی روٹی بناتے ہیں۔'],
  countHint: ['These pieces are equal. Can you give each person the same number?', 'یہ ٹکڑے برابر ہیں۔ کیا آپ دونوں کو ایک جتنے ٹکڑے دے سکتے ہیں؟'],
  diagnoseTitle: ['What would you like to try?', 'آپ کیا آزمانا چاہیں گے؟'],
  diagnoseDesc: ['These pieces are different sizes. We can compare shares or count equal pieces.', 'یہ ٹکڑے چھوٹے بڑے ہیں۔ ہم حصوں کا سائز دیکھ سکتے ہیں یا برابر ٹکڑے گن سکتے ہیں۔'],
  bySize: ['Compare shares', 'حصوں کا سائز دیکھیں'],
  byCount: ['Count equal pieces', 'برابر ٹکڑے گنیں'],
  sizeTitle: ['Which roti is shared fairly?', 'کون سی روٹی برابر بٹی ہے؟'],
  sizeDesc: ['You get the shaded part. A friend gets the rest. Choose the roti where you both get the same amount.', 'رنگ والا حصہ آپ کا ہے اور باقی آپ کے دوست کا۔ وہ روٹی چنیں جس میں دونوں کو برابر ملے۔'],
  wrongSize: ['One share is bigger. Look for two parts that match in size.', 'ایک حصہ بڑا ہے۔ ایسے دو حصے تلاش کریں جو سائز میں برابر ہوں۔'],
  countTitle: ['Share six equal pieces.', 'چھ برابر ٹکڑے بانٹیں۔'],
  countDesc: ['Shade half for you. Leave the same number for a friend.', 'اپنے لیے آدھی روٹی پر رنگ بھریں۔ اتنے ہی ٹکڑے دوست کے لیے چھوڑیں۔'],
  wrongCount: ['Count the shaded pieces and the plain ones. Aim for three each.', 'رنگین اور سادہ ٹکڑے الگ الگ گنیں۔ دونوں کے لیے تین تین ٹکڑے رکھیں۔'],
  stripTitle: ['Shade half of the strip.', 'پٹی کے آدھے حصے پر رنگ بھریں۔'],
  stripDesc: ['Try this one on your own. Tap the parts you want to shade.', 'یہ سوال خود حل کریں۔ جن حصوں پر رنگ بھرنا ہے انہیں چھوئیں۔'],
  stripFail: ['That wasn’t half yet. Let’s practise, then try a different strip.', 'ابھی آدھی پٹی پر رنگ نہیں بھرا۔ آئیں مشق کریں، پھر ایک نئی پٹی آزمائیں۔'],
  doneTitle: ['Well done!', 'شاباش!'],
  doneDesc: ['You explored the roti and found half of a strip.', 'آپ نے روٹی پر مشق کی اور آدھی پٹی پہچان لی۔'],
  firstYes: ['You solved the strip on your first try.', 'آپ نے پٹی کا سوال پہلی کوشش میں حل کر لیا۔'],
  firstNo: ['You solved a new strip after practice.', 'مشق کے بعد آپ نے نئی پٹی کا سوال حل کر لیا۔'],
  attempts: ['Attempts', 'کوششیں'],
  stripAttempts: ['Strip attempts', 'پٹی کے سوال کی کوششیں'],
  practised: ['Extra practice', 'اضافی مشق'],
  sizeLabel: ['Equal shares', 'برابر حصے'],
  countLabel: ['Counting equal pieces', 'برابر ٹکڑوں کی گنتی'],
  none: ['None needed', 'ضرورت نہیں پڑی']
};

export function t(lang, key) {
  return messages[key]?.[lang === 'ur' ? 1 : 0] ?? key;
}
