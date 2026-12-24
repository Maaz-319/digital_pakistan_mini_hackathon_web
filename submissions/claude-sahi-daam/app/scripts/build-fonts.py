# Cuts small display fonts from the full OFL fonts. Run: .cache/py/Scripts/python scripts/build-fonts.py
import os
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
N = 'node_modules/@fontsource-variable/newsreader/files/newsreader-latin-opsz-normal.woff2'
Q = 'node_modules/@fontsource/noto-nastaliq-urdu/files/noto-nastaliq-urdu-arabic-400-normal.woff2'
os.makedirs('src/fonts', exist_ok=True)
f = TTFont(N)
print('axes', [(a.axisTag, a.minValue, a.defaultValue, a.maxValue) for a in f['fvar'].axes])
f = instancer.instantiateVariableFont(f, {'opsz': 60, 'wght': (400, 600)})
f.flavor = 'woff2'; f.save('src/fonts/newsreader-display.woff2')
# Only the short phrases that are ever set in Nastaliq. Layout rules are kept, so joining and marks are unchanged.
PHRASES = 'صحیح دام چور بازاری ایک اور لعنت ہے ترجمہ اس تھیلی کی قیمت کتنی ہونی چاہیے کیا ہم یہ نرخ دوبارہ دیکھ سکتے ہیں ؟ … ۔ ، سبزیاں پھل کریانہ کیشئر کو ادا کیا گیا اردو کیا خرید رہی ہیں کہاں سے خریدیں آپ کی ٹوکری رسیدیں'
o = subset.Options(); o.layout_features = ['*']; o.flavor = 'woff2'; o.notdef_outline = True; o.name_IDs = ['*']
g = subset.load_font(Q, o); s = subset.Subsetter(o); s.populate(text=PHRASES); s.subset(g); subset.save_font(g, 'src/fonts/nastaliq-phrases.woff2', o)
for p in os.listdir('src/fonts'): print(p, os.path.getsize('src/fonts/' + p))
