const { getTokenFromRequest, getUserByToken, clearSessionCookie } = require('./session');

function sanitizeUser(row) {
  if (!row) return null;
  return {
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
  };
}

function attachUser(req, res, next) {
  const token = getTokenFromRequest(req);
  if (!token) {
    req.user = null;
    req.sessionToken = null;
    return next();
  }

  const user = getUserByToken(token);
  if (!user) {
    clearSessionCookie(res);
    req.user = null;
    req.sessionToken = null;
    return next();
  }

  req.user = sanitizeUser(user);
  req.sessionToken = token;
  next();
}

function requireApiAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

function requireApiRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (req.user.role !== role) {
      return res.status(403).json({ error: `Forbidden: requires ${role} role` });
    }
    next();
  };
}

function renderForbiddenPage(res, user) {
  const isUr = user && user.preferredLang === 'ur';
  const dir = isUr ? 'rtl' : 'ltr';
  const lang = isUr ? 'ur' : 'en';
  const homePath = user && user.role === 'focal' ? '/focal/queue' : '/student/overview';
  const title = isUr ? 'رسائی کی اجازت نہیں' : 'Access Denied';
  const msg = isUr
    ? 'یہ صفحہ آپ کے اکاؤنٹ کے کردار کے لیے دستیاب نہیں ہے۔'
    : 'This page is not available for your account role.';
  const backLabel = isUr ? 'اپنے ڈیش بورڈ پر واپس جائیں' : 'Back to my dashboard';

  res.status(403).type('html').send(`<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CultureBridge — ${title}</title>
  <link rel="stylesheet" href="/css/styles.css" />
</head>
<body>
  <main class="page narrow">
    <section class="card center-card">
      <p class="eyebrow">403</p>
      <h1>${title}</h1>
      <p class="muted">${msg}</p>
      <a class="btn btn-primary" href="${homePath}">${backLabel}</a>
    </section>
  </main>
</body>
</html>`);
}

function requirePageRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      return res.redirect('/login');
    }
    if (req.user.role !== role) {
      return renderForbiddenPage(res, req.user);
    }
    next();
  };
}

module.exports = {
  sanitizeUser,
  attachUser,
  requireApiAuth,
  requireApiRole,
  requirePageRole,
};
