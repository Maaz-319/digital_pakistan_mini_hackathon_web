-- Coordinates are approximate town centres. Loss rates are planning assumptions.
insert into public.locations (code, name_en, name_ur, name_roman, latitude, longitude) values
  ('lahore',        'Lahore',        'لاہور',        'Lahore',        31.5497, 74.3436),
  ('sheikhupura',   'Sheikhupura',   'شیخوپورہ',     'Sheikhupura',   31.7131, 73.9783),
  ('gujranwala',    'Gujranwala',    'گوجرانوالہ',    'Gujranwala',    32.1617, 74.1883),
  ('hafizabad',     'Hafizabad',     'حافظ آباد',    'Hafizabad',     32.0709, 73.6880),
  ('nankana_sahib', 'Nankana Sahib', 'ننکانہ صاحب',  'Nankana Sahib', 31.4492, 73.7125),
  ('kasur',         'Kasur',         'قصور',         'Kasur',         31.1187, 74.4503),
  ('faisalabad',    'Faisalabad',    'فیصل آباد',    'Faisalabad',    31.4504, 73.1350),
  ('okara',         'Okara',         'اوکاڑہ',       'Okara',         30.8081, 73.4458),
  ('depalpur',      'Depalpur',      'دیپالپور',     'Depalpur',      30.6708, 73.6533),
  ('sahiwal',       'Sahiwal',       'ساہیوال',      'Sahiwal',       30.6682, 73.1114),
  ('pakpattan',     'Pakpattan',     'پاکپتن',       'Pakpattan',     30.3436, 73.3866),
  ('multan',        'Multan',        'ملتان',        'Multan',        30.1575, 71.5249);

insert into public.crops (code, name_en, name_ur, name_roman,
  transit_loss_pct_per_day, storage_loss_pct_per_day, max_days_unstored, preferred_storage) values
  ('potato', 'Potato', 'آلو',   'Aaloo',  1.50, 0.20,  7, 'cold'),
  ('onion',  'Onion',  'پیاز',  'Pyaaz',  2.00, 0.50,  7, 'ventilated'),
  ('tomato', 'Tomato', 'ٹماٹر', 'Tamatar', 8.00, 2.50, 1, 'cold'),
  ('wheat',  'Wheat',  'گندم',  'Gandum', 0.05, 0.03, 30, 'ambient'),
  ('rice',   'Rice',   'چاول',  'Chawal', 0.05, 0.03, 30, 'ambient'),
  ('maize',  'Maize',  'مکئی',  'Makai',  0.10, 0.05, 20, 'ambient');

insert into public.matching_assumptions default values;
