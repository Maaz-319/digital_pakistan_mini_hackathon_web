const path = require('node:path');

module.exports = {
  PORT: Number(process.env.PORT) || 3000,
  DB_PATH: process.env.DB_PATH || path.join(__dirname, '..', 'data', 'culturebridge.db'),
  UPLOAD_DIR: process.env.UPLOAD_DIR || path.join(__dirname, '..', 'data', 'uploads'),
  MAX_UPLOAD_BYTES: 500 * 1024,
  MATCH_THRESHOLD_PERCENT: 50,
  SESSION_COOKIE_NAME: 'cb_session',
  SESSION_TTL_HOURS: 24 * 7,
  PROVINCES: [
    'Punjab',
    'Sindh',
    'Khyber Pakhtunkhwa',
    'Balochistan',
    'Islamabad Capital Territory',
    'Gilgit-Baltistan',
    'Azad Jammu and Kashmir',
  ],
  ACTIVITY_CATEGORIES: [
    'Sports',
    'Debating',
    'Arts and Crafts',
    'Music',
    'Drama',
    'Literature',
    'Volunteering',
    'Tech Societies',
    'Other',
  ],
};
