const express = require('express');
const { getDb } = require('../db/connection');
const { verifyPassword, hashPassword } = require('../db/password');
const {
  createSession,
  deleteSession,
  setSessionCookie,
  clearSessionCookie,
} = require('../auth/session');
const { requireApiAuth } = require('../auth/middleware');

const router = express.Router();

router.get('/universities', (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, short_code, name, name_ur, email_domain, province, city, city_ur
       FROM universities
       ORDER BY province ASC, name ASC`
    )
    .all();

  res.json({
    universities: rows.map((r) => ({
      id: r.id,
      shortCode: r.short_code,
      name: r.name,
      nameUr: r.name_ur,
      emailDomain: r.email_domain,
      province: r.province,
      city: r.city,
      cityUr: r.city_ur,
    })),
  });
});

router.post('/signup', (req, res) => {
  const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
  const universityId = Number(req.body?.universityId);
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (fullName.length < 2 || fullName.length > 100) {
    return res.status(400).json({ error: 'Full name must be between 2 and 100 characters.' });
  }
  if (!Number.isInteger(universityId) || universityId <= 0) {
    return res.status(400).json({ error: 'Please select your university.' });
  }
  if (!email || !email.includes('@') || email.length > 150) {
    return res.status(400).json({ error: 'Please enter a valid university email address.' });
  }
  if (password.length < 6 || password.length > 100) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const db = getDb();
  const university = db
    .prepare(
      `SELECT id, short_code, name, name_ur, email_domain, province, city, city_ur
       FROM universities
       WHERE id = ?`
    )
    .get(universityId);

  if (!university) {
    return res.status(400).json({ error: 'Selected university does not exist.' });
  }

  const requiredSuffix = `@${String(university.email_domain || '').trim().toLowerCase()}`;
  const atIndex = email.lastIndexOf('@');
  const localPart = email.slice(0, atIndex);
  const domainPart = email.slice(atIndex);

  if (!requiredSuffix || requiredSuffix === '@' || !localPart || domainPart !== requiredSuffix) {
    return res.status(400).json({
      error: `Email must end with ${requiredSuffix} for ${university.name}.`,
      code: 'EMAIL_DOMAIN_MISMATCH',
      requiredDomain: requiredSuffix,
    });
  }

  const existing = db.prepare('SELECT id FROM users WHERE lower(email) = ?').get(email);
  if (existing) {
    return res.status(409).json({
      error: 'An account with this email already exists.',
      code: 'EMAIL_EXISTS',
    });
  }

  const passwordHash = hashPassword(password);
  const insertRes = db
    .prepare(
      `INSERT INTO users (full_name, email, password_hash, role, university_id, preferred_lang)
       VALUES (?, ?, ?, 'student', ?, 'en')`
    )
    .run(fullName, email, passwordHash, university.id);

  const userId = Number(insertRes.lastInsertRowid);
  const { token } = createSession(userId, db);
  setSessionCookie(res, token);

  res.status(201).json({
    user: {
      id: userId,
      fullName,
      email,
      role: 'student',
      preferredLang: 'en',
      currentSemester: null,
      university: {
        id: university.id,
        shortCode: university.short_code,
        name: university.name,
        nameUr: university.name_ur,
        province: university.province,
        city: university.city,
        cityUr: university.city_ur,
      },
    },
    redirectTo: '/student',
  });
});

router.get('/demo-accounts', (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT
        u.full_name,
        u.email,
        u.role,
        un.short_code AS university_short_code,
        un.name AS university_name,
        un.name_ur AS university_name_ur,
        un.province,
        un.city,
        un.city_ur
      FROM users u
      JOIN universities un ON un.id = u.university_id
      ORDER BY u.role DESC, un.province ASC, un.short_code ASC`
    )
    .all();

  res.json({
    accounts: rows.map((r) => ({
      fullName: r.full_name,
      email: r.email,
      role: r.role,
      university: {
        shortCode: r.university_short_code,
        name: r.university_name,
        nameUr: r.university_name_ur,
        province: r.province,
        city: r.city,
        cityUr: r.city_ur,
      },
    })),
  });
});

router.post('/login', (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const db = getDb();
  const row = db
    .prepare(
      `SELECT
        u.id,
        u.full_name,
        u.email,
        u.password_hash,
        u.role,
        u.university_id,
        u.preferred_lang,
        un.name AS university_name,
        un.name_ur AS university_name_ur,
        un.short_code AS university_short_code,
        un.province AS university_province,
        un.city AS university_city,
        un.city_ur AS university_city_ur,
        sp.current_semester
      FROM users u
      JOIN universities un ON un.id = u.university_id
      LEFT JOIN student_profiles sp ON sp.user_id = u.id
      WHERE lower(u.email) = ?`
    )
    .get(email);

  if (!row || !verifyPassword(password, row.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const { token } = createSession(row.id, db);
  setSessionCookie(res, token);

  res.json({
    user: {
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      role: row.role,
      preferredLang: row.preferred_lang,
      currentSemester: row.current_semester ?? null,
      university: {
        id: row.university_id,
        shortCode: row.university_short_code,
        name: row.university_name,
        nameUr: row.university_name_ur,
        province: row.university_province,
        city: row.university_city,
        cityUr: row.university_city_ur,
      },
    },
    redirectTo: row.role === 'focal' ? '/focal' : '/student',
  });
});

router.post('/logout', (req, res) => {
  if (req.sessionToken) {
    deleteSession(req.sessionToken);
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireApiAuth, (req, res) => {
  res.json({ user: req.user });
});

router.put('/me/lang', requireApiAuth, (req, res) => {
  const lang = req.body?.lang;
  if (lang !== 'en' && lang !== 'ur') {
    return res.status(400).json({ error: 'Language must be "en" or "ur"' });
  }
  const db = getDb();
  db.prepare('UPDATE users SET preferred_lang = ? WHERE id = ?').run(lang, req.user.id);
  req.user.preferredLang = lang;
  res.json({ lang });
});

module.exports = router;
